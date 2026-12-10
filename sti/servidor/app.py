
import os
import json
import socket
import sqlite3
import secrets
import logging
import threading
import subprocess
import ipaddress
import re
import math
from collections import defaultdict, deque
from contextlib import contextmanager
from sti.comum.configuracao import BASE_DIR, setting
from sti.servidor import organizacao, inventario, releases
from sti.servidor.autenticacao import (
    agent_authenticated,
    require_admin,
    require_role,
    register_routes as auth_register_routes,
)
from sti.servidor.comandos import (
    COMMAND_ALLOWED,
    COMMAND_TRANSITIONS,
    create_command,
    deliver_command,
    expire_commands,
    get_command,
    register_routes as comandos_register_routes,
)
from sti.servidor.scanner import (
    ping_host,
    scan_network,
    discovery_remap_preview,
    clear_discovery_devices,
    start_network_scan,
    scanner_loop,
    register_routes as scanner_register_routes,
)
from sti.servidor.identificacao import HostnameResolver
from sti.comum import conectividade

from pathlib import Path
from datetime import datetime, timedelta

from flask import (
    Flask,
    request,
    jsonify,
    render_template,
    redirect,
    session
)

from werkzeug.security import generate_password_hash, check_password_hash

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s"
)
logger = logging.getLogger("STI")


# ==========================================
# STI COMMAND CENTER - BACKEND V3
# ==========================================

DB_FILE = Path(
    setting(
        "STI_DB_FILE",
        str(BASE_DIR / "monitor.db")
    )
)

NETWORK = ipaddress.ip_network(
    setting(
        "NETWORK",
        "10.2.116.0/22"
    ),
    strict=False
)

HOSTS = [str(ip) for ip in NETWORK.hosts()]

# Proxies confiáveis à frente do servidor (apenas para rate-limit do login).
# Vazio = comportamento atual (usa request.remote_addr diretamente).
# NUNCA usar X-Forwarded-For para identificar agente (api_agent usa remote_addr).
TRUSTED_PROXIES_RAW = setting("STI_TRUSTED_PROXIES", "")
TRUSTED_PROXIES = []
for _entry in (TRUSTED_PROXIES_RAW or "").split(","):
    _entry = _entry.strip()
    if not _entry:
        continue
    try:
        TRUSTED_PROXIES.append(ipaddress.ip_network(_entry, strict=False))
    except ValueError:
        try:
            TRUSTED_PROXIES.append(ipaddress.ip_address(_entry))
        except ValueError:
            logger.warning('Proxy confiável ignorado: %s', _entry)


def is_trusted_proxy(address):
    if not TRUSTED_PROXIES:
        return False
    try:
        _ip = ipaddress.ip_address(address)
    except ValueError:
        return False
    return any(_ip in net for net in TRUSTED_PROXIES)


def login_peer(request):
    """IP real do cliente para rate-limit do login, respeitando proxies confiáveis."""
    remote = request.remote_addr or "unknown"
    if not TRUSTED_PROXIES or not is_trusted_proxy(remote):
        return remote
    forwarded = request.headers.get("X-Forwarded-For", "")
    hops = [h.strip() for h in forwarded.split(",") if h.strip()]
    real = remote
    for hop in reversed(hops):
        try:
            hop_ip = ipaddress.ip_address(hop)
        except ValueError:
            break
        if is_trusted_proxy(hop_ip):
            real = hop
        else:
            real = hop
            break
    return real


SCAN_INTERVAL = max(
    10,
    int(setting("SCAN_INTERVAL", "30"))
)

OFFLINE_THRESHOLD = max(
    30,
    int(setting("OFFLINE_THRESHOLD", "90"))
)

MAX_WORKERS = min(
    100,
    max(
        1,
        int(setting("MAX_WORKERS", "40"))
    )
)

ADMIN_PASSWORD = setting(
    "STI_ADMIN_PASSWORD", ""
)

AGENT_TOKEN = setting(
    "STI_AGENT_TOKEN", ""
)

SECRET_KEY = setting(
    "STI_SECRET_KEY", ""
)

HOST = setting(
    "STI_HOST",
    "127.0.0.1"
)

PORT = int(
    setting(
        "STI_PORT",
        "5000"
    )
)

if NETWORK.version != 4 or NETWORK.num_addresses > 4096:
    raise ValueError("NETWORK deve ser IPv4 e conter no máximo 4096 endereços.")

COMMAND_TTL = max(60, int(setting("COMMAND_TTL", "300")))
COMMAND_RUNNING_TTL = max(COMMAND_TTL, int(setting("COMMAND_RUNNING_TTL", "3600")))
login_attempts = defaultdict(deque)
login_attempts_por_usuario = defaultdict(deque)
login_lock = threading.Lock()

app = Flask(__name__)

app.config.update(
    SECRET_KEY=SECRET_KEY or secrets.token_hex(32),
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Strict",
    SESSION_COOKIE_SECURE=(
        setting(
            "STI_HTTPS",
            "false"
        ).lower() == "true"
    ),
    PERMANENT_SESSION_LIFETIME=timedelta(hours=8),
    MAX_CONTENT_LENGTH=32768
)

devices = {}

lock = threading.RLock()
scan_lock = threading.Lock()

scan_status = {
    "scanning": False,
    "last_scan": None,
    "progress": 0,
    "total": 0,
    "remapping": False,
    "discovery_generation": 0,
    "last_remap": None,
    "error": None
}


@app.after_request
def security_headers(response):
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "same-origin"
    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; script-src 'self'; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; "
        "frame-ancestors 'none'; base-uri 'self'; form-action 'self'"
    )
    if not request.path.startswith("/static/"):
        response.headers["Cache-Control"] = "no-store"

    # HSTS apenas quando HTTPS está ativo (STI_HTTPS=true).
    if setting("STI_HTTPS", "false").lower() == "true":
        response.headers["Strict-Transport-Security"] = (
            "max-age=31536000; includeSubDomains"
        )

    return response


# ==========================================
# FUNÇÕES AUXILIARES
# ==========================================

def agora():
    return datetime.now().isoformat()


def parse_saved_time(value):
    try:
        return datetime.fromisoformat(value) if value else None
    except (ValueError, TypeError):
        return None


def valid_ip(ip):

    try:
        address = ipaddress.ip_address(ip)

        return address.version == 4 and (address.is_loopback or address in NETWORK)

    except ValueError:
        return False


def get_device_online(device):

    last_seen = device.get("last_seen")

    if not isinstance(last_seen, datetime):
        return False

    elapsed = (
        datetime.now() - last_seen
    ).total_seconds()

    return elapsed <= OFFLINE_THRESHOLD


def get_agent_online(device):
    last = device.get("last_agent_seen")
    return (device.get("agent_seen") is True and isinstance(last, datetime)
            and (datetime.now() - last).total_seconds() <= OFFLINE_THRESHOLD)


def identification_source(device):
    if device.get("agent_version") or device.get("agent_seen") or device.get("last_agent_seen"):
        return "agent"
    if device.get("name_source") in ("agent", "dns", "network"):
        return device["name_source"]
    name = device.get("name", "")
    return "network" if not name or name == device.get("ip") or re.fullmatch(r"host-\d+", name) else "saved"


def is_discovery_only(device):
    return not (device.get('device_id') or device.get('hw') or identification_source(device) == 'agent')


def apply_hostname(ip, hostname):
    with lock:
        device = devices.get(ip)
        if not device or identification_source(device) == "agent":
            return  # DNS nunca substitui o nome informado pelo agente autenticado.
        device["name"] = hostname
        device["name_source"] = "dns"
        snapshot = dict(device)
    save_device(ip, snapshot)


hostname_resolver = HostnameResolver(apply_hostname)


def schedule_hostname(ip):
    with lock:
        device = devices.get(ip)
        if not device or identification_source(device) == "agent":
            return
    hostname_resolver.schedule(ip)


def validate_telemetry(data):
    for field in ("name", "user", "os", "agent_version"):
        if field in data and (not isinstance(data[field], str) or len(data[field]) > 120):
            raise ValueError(f"Campo {field} inválido (texto de até 120 caracteres).")
    hw = {}
    for field in ("cpu", "ram_total", "ram_free", "disk_total", "disk_free", "uptime"):
        value = data.get(field)
        if value is not None:
            if isinstance(value, bool) or not isinstance(value, (int, float)):
                raise ValueError(f"Campo {field} deve ser numérico.")
            if value < 0 or value > 1e12 or not math.isfinite(value) or (field == "cpu" and value > 100):
                raise ValueError(f"Campo {field} fora da faixa permitida.")
        hw[field] = value
    for kind in ("ram", "disk"):
        total, free = hw[f"{kind}_total"], hw[f"{kind}_free"]
        if total is not None and free is not None and free > total:
            raise ValueError(f"Espaço livre de {kind} maior que o total.")
    printers = data.get("printers", [])
    if not isinstance(printers, list) or len(printers) > 30 or any(
        not isinstance(item, str) or len(item) > 250 for item in printers
    ):
        raise ValueError("Lista de impressoras inválida.")
    hw["printers"] = printers
    hw['internet'] = conectividade.validate_report(data.get('internet'))
    mode = data.get('agent_mode', 'unknown')
    if mode not in ('unknown', 'user', 'service'):
        raise ValueError('Modo de execução do agente inválido.')
    hw['agent_mode'] = mode
    capabilities = data.get("capabilities", ["msg"])
    if not isinstance(capabilities, list) or any(
        not isinstance(item, str) or item not in COMMAND_ALLOWED for item in capabilities
    ):
        raise ValueError("Capacidades do agente inválidas.")
    return hw, sorted(set(capabilities))


# ==========================================
# BANCO DE DADOS
# ==========================================

@contextmanager
def db_connect():

    conn = sqlite3.connect(
        str(DB_FILE),
        timeout=15
    )

    conn.execute(
        "PRAGMA busy_timeout=15000"
    )

    conn.execute(
        "PRAGMA journal_mode=WAL"
    )

    try:
        with conn:
            yield conn
    finally:
        conn.close()


def init_db():

    DB_FILE.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    with db_connect() as conn:

        conn.execute("""
            CREATE TABLE IF NOT EXISTS snapshots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT,
                total INTEGER,
                online INTEGER
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT,
                ip TEXT,
                name TEXT,
                status TEXT
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS device_state (
                ip TEXT PRIMARY KEY,
                name TEXT,
                user TEXT,
                os TEXT,
                hw TEXT,
                last_seen TEXT
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS audit_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                timestamp TEXT NOT NULL,
                category TEXT NOT NULL,
                ip TEXT,
                name TEXT,
                status TEXT NOT NULL,
                description TEXT NOT NULL
            )
        """)

        # Nova tabela de comandos remotos
        conn.execute("""
            CREATE TABLE IF NOT EXISTS command_jobs (
                id TEXT PRIMARY KEY,
                ip TEXT NOT NULL,
                command TEXT NOT NULL,
                message TEXT NOT NULL DEFAULT '',
                status TEXT NOT NULL,
                requested_by TEXT NOT NULL,
                requested_at TEXT NOT NULL,
                delivered_at TEXT,
                updated_at TEXT NOT NULL,
                result TEXT NOT NULL DEFAULT ''
            )
        """)

        conn.execute("""
            CREATE INDEX IF NOT EXISTS
            idx_command_jobs_ip_status
            ON command_jobs(ip, status)
        """)

        # Migração aditiva: preserva bancos e inventários existentes.
        columns = {row[1] for row in conn.execute("PRAGMA table_info(device_state)")}
        for column in ("last_agent_seen", "agent_version", "capabilities", "name_source"):
            if column not in columns:
                conn.execute(f"ALTER TABLE device_state ADD COLUMN {column} TEXT")
        audit_columns = {row[1] for row in conn.execute("PRAGMA table_info(audit_events)")}
        if "user" not in audit_columns:
            conn.execute("ALTER TABLE audit_events ADD COLUMN user TEXT")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_events(timestamp)")
        conn.execute("CREATE INDEX IF NOT EXISTS idx_audit_ip ON audit_events(ip)")
        organizacao.init_schema(conn)
        inventario.init_schema(conn)
        releases.init_schema(conn)

        # Usuários nomeados e papéis (migração aditiva; não altera tabelas existentes).
        conn.execute("""
            CREATE TABLE IF NOT EXISTS panel_users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                username TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'viewer',
                active INTEGER NOT NULL DEFAULT 1,
                created_at TEXT NOT NULL,
                last_login TEXT
            )
        """)
        conn.execute("CREATE INDEX IF NOT EXISTS idx_panel_users_username ON panel_users(username)")

    logger.info(
        "Banco de dados inicializado."
    )


# ==========================================
# AUDITORIA
# ==========================================

_INFER_DEVICE = object()


def audit(
    category,
    status,
    description,
    ip=None,
    name=None,
    device_id=_INFER_DEVICE,
    user=None,
):

    try:

        with lock:
            if device_id is _INFER_DEVICE:
                device_id = devices.get(ip, {}).get("device_id")

        if user is None:
            from sti.servidor.autenticacao import _current_username

            user = _current_username()

        with db_connect() as conn:

            conn.execute("""
                INSERT INTO audit_events (
                    timestamp,
                    category,
                    ip,
                    name,
                    status,
                    description, device_id, user
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (
                agora(),
                category,
                ip,
                name,
                status,
                description, device_id, user
            ))

    except Exception:
        logger.exception(
            "Erro ao registrar auditoria."
        )


# ==========================================
# DISPOSITIVOS - BANCO
# ==========================================

def write_device(conn, ip, device):
    if is_discovery_only(device) and ip not in devices:
        return False  # Uma resolução DNS pendente não recria registros removidos pelo remapeamento.
    device_id = device.get("device_id")
    binding = conn.execute("SELECT device_id FROM machine_inventory WHERE current_ip=?", (ip,)).fetchone()
    if device_id:
        if not binding or binding[0] != device_id:
            return False  # Snapshot de scanner anterior a uma mudança de IP.
    elif binding:
        return False
    result = conn.execute("""INSERT INTO device_state
        (ip,name,user,os,hw,last_seen,last_agent_seen,agent_version,capabilities,name_source,device_id)
        VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(ip) DO UPDATE SET
        name=excluded.name,user=excluded.user,os=excluded.os,hw=excluded.hw,last_seen=excluded.last_seen,
        last_agent_seen=excluded.last_agent_seen,agent_version=excluded.agent_version,
        capabilities=excluded.capabilities,name_source=excluded.name_source,device_id=excluded.device_id
        WHERE excluded.last_seen >= device_state.last_seen""",
        (ip,device.get('name',''),device.get('user',''),device.get('os','Desconhecido'),json.dumps(device.get('hw',{})),
         device['last_seen'].isoformat(),device['last_agent_seen'].isoformat() if device.get('last_agent_seen') else None,
         device.get('agent_version',''),json.dumps(device.get('capabilities',[])),identification_source(device),device_id))
    if not result.rowcount:
        return False
    if device_id:
        conn.execute("UPDATE machine_inventory SET snapshot=? WHERE device_id=? AND current_ip=?",
            (json.dumps(device, default=lambda value: value.isoformat()),device_id,ip))
    return True


def save_device(ip, device):
    try:
        with lock, db_connect() as conn:
            write_device(conn, ip, device)
    except Exception:
        logger.exception("Erro ao salvar dispositivo %s", ip)


def load_devices():

    with db_connect() as conn:

        rows = conn.execute("""
            SELECT
                ip,
                name,
                user,
                os,
                hw,
                last_seen, last_agent_seen, agent_version, capabilities, name_source, device_id
            FROM device_state
        """).fetchall()

    with lock:

        for row in rows:

            ip, name, user, os_name, hw_json, last_seen, agent_last, agent_version, capabilities, name_source, device_id = row

            try:

                last = datetime.fromisoformat(
                    last_seen
                )

                hw = json.loads(hw_json or "{}")
                if not isinstance(hw, dict) or not valid_ip(ip):
                    continue

            except (ValueError, TypeError):
                continue

            devices[ip] = {
                "ip": ip,
                "name": name or ip,
                "name_source": name_source,
                "device_id": device_id,
                "user": user or "",
                "os": os_name or "Desconhecido",
                "hw": hw,
                "latency": None,
                "last_seen": last,
                "online": (
                    (
                        datetime.now() - last
                    ).total_seconds()
                    <= OFFLINE_THRESHOLD
                ),
                "agent_seen": False,
                "last_agent_seen": parse_saved_time(agent_last),
                "agent_version": agent_version or "",
                "capabilities": []
            }

    logger.info(
        "%s dispositivos carregados.",
        len(devices)
    )


# ==========================================
# HISTÓRICO DE STATUS
# ==========================================

def register_change(ip, name, status, device_id=None):

    logger.info(
        "Dispositivo %s: %s",
        ip,
        status
    )

    with db_connect() as conn:

        conn.execute("""
            INSERT INTO events (
                timestamp,
                ip,
                name,
                status
            )
            VALUES (?, ?, ?, ?)
        """, (
            agora(),
            ip,
            name,
            status
        ))

    audit(
        "dispositivo",
        status,
        f"{name} mudou para {status}",
        ip,
        name,
        device_id=device_id
    )


def save_snapshot():

    with lock:

        total = len(devices)

        online = sum(
            1
            for device in devices.values()
            if get_device_online(device)
        )
        active_ids = {device.get('device_id') for device in devices.values()}
        with db_connect() as conn:
            total += sum(row[0] not in active_ids for row in conn.execute('SELECT device_id FROM machine_inventory'))

    with db_connect() as conn:

        conn.execute("""
            INSERT INTO snapshots (
                timestamp,
                total,
                online
            )
            VALUES (?, ?, ?)
        """, (
            agora(),
            total,
            online
        ))


# ==========================================
# PAINEL PRINCIPAL
# ==========================================

@app.route("/")
def index():

    if not session.get("admin"):

        return redirect("/login")

    return render_template(
        "index.html",
        network=str(NETWORK),
        scan_interval=SCAN_INTERVAL
    )


# ==========================================
# API DE DISPOSITIVOS
# ==========================================

@app.route("/api/devices")
@require_role("viewer")
def api_devices():
    now = datetime.now()
    with lock:
        organizations = organizacao.load_organizations(db_connect)
        with db_connect() as conn:
            registered = inventario.inventory_rows(conn)
            conflicts = conn.execute("SELECT agent_id,ip,description,last_seen FROM identity_conflicts WHERE last_seen>=? ORDER BY last_seen DESC LIMIT 50",((now-timedelta(days=1)).isoformat(),)).fetchall()
        profiles = {row['device_id']:row for row in registered}
        by_hardware = defaultdict(list)
        by_serial = defaultdict(list)
        for row in registered:
            row['saved'] = json.loads(row['snapshot'])
            if row['hardware_key']:
                by_hardware[row['hardware_key']].append(row)
            if row['serial_number']:
                by_serial[row['serial_number']].append(row)
        candidates = list(devices.values())
        active_ids = {d.get('device_id') for d in candidates}
        for row in registered:
            if row['device_id'] not in active_ids:
                saved = dict(row['saved'])
                if not saved:
                    continue
                saved.update(device_id=row['device_id'], ip=row['last_ip'],address_active=False,
                    last_seen=parse_saved_time(saved.get('last_seen')),
                    last_agent_seen=parse_saved_time(saved.get('last_agent_seen')),
                    agent_seen=False,latency=None)
                candidates.append(saved)
        items = []
        for device in candidates:
            elapsed = max(0, (now-device['last_seen']).total_seconds())
            device_id = device.get('device_id')
            profile = profiles.get(device_id, {})
            active = device.get('address_active', True) and (not device_id or profile.get('current_ip') == device['ip'])
            online = active and elapsed <= OFFLINE_THRESHOLD
            last_ping = device.get('last_ping_seen')
            if not isinstance(last_ping,datetime):
                last_ping = parse_saved_time(last_ping)
            possible = {r['device_id']:r for r in [*by_hardware.get(profile.get('hardware_key'),[]), *by_serial.get(profile.get('serial_number'),[])]}
            items.append({
                'ip':device['ip'],'device_id':device_id,'address_active':bool(active),
                'name':device['name'],'user':device['user'],'os':device['os'],'hw':device.get('hw',{}),
                'organization':organizations.get(device_id or device['ip'],organizacao.empty_organization()),
                'agent_online':bool(active and get_agent_online(device)),
                'internet':conectividade.public_status(device.get('hw',{}).get('internet'), bool(active and get_agent_online(device))),
                'agent_version':device.get('agent_version',''),'capabilities':device.get('capabilities',[]),
                'agent_mode':device.get('hw',{}).get('agent_mode','unknown'),
                'last_agent_seen':device['last_agent_seen'].isoformat() if device.get('last_agent_seen') else None,
                'identification_source':identification_source(device),
                'latency':device.get('latency') if online and last_ping and (now-last_ping).total_seconds() <= OFFLINE_THRESHOLD else None,
                'last_ping_seen':last_ping.isoformat() if last_ping else None,'seconds_ago':int(elapsed),'online':bool(online),
                'agent_id':profile.get('agent_id',''),'serial_number':profile.get('serial_number',''),
                'mac_addresses':profile.get('mac_addresses',[]),'manufacturer':profile.get('manufacturer',''),'model':profile.get('model',''),
                'recovery_candidates':[{'device_id':r['device_id'],'name':r['saved'].get('name',r['last_ip']),
                    'ip':r['last_ip'],'organization':organizations.get(r['device_id'],organizacao.empty_organization())} for r in possible.values() if device_id and r['device_id']!=device_id and inventario.recovery_match(profile,r) and
                    (now-datetime.fromisoformat(r['last_agent_seen'])).total_seconds()>OFFLINE_THRESHOLD]
            })
        status = dict(scan_status)
    items.sort(key=lambda d:(not d['online'],ipaddress.ip_address(d['ip']),d.get('device_id') or ''))
    online = sum(d['online'] for d in items)
    return jsonify(devices=items,summary={'total':len(items),'online':online,'offline':len(items)-online},scan=status,
        identity_conflicts=[dict(zip(('agent_id','ip','description','last_seen'),row)) for row in conflicts])


# ==========================================
# API DO AGENTE
# ==========================================

@app.route(
    "/api/agent",
    methods=["POST"]
)
def api_agent():
    if not agent_authenticated():
        return jsonify(ok=False, error="Token inválido"), 401
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify(ok=False, error="JSON inválido"), 400
    ip = request.remote_addr
    if not valid_ip(ip):
        return jsonify(ok=False, error="IP não autorizado"), 403
    try:
        hw, capabilities = validate_telemetry(data)
        profile = inventario.validate_identity(data)
        update_report = releases.validate_update_status(data)
    except (ValueError, AttributeError) as error:
        return jsonify(ok=False, error=str(error)), 400
    now = datetime.now()
    with lock:
        address_device = devices.get(ip, {})
        registration = None
        with db_connect() as conn:
            conn.execute("BEGIN IMMEDIATE")
            if profile:
                registration = inventario.enroll(conn, ip, profile, OFFLINE_THRESHOLD)
                if registration.get('error'):
                    return jsonify(ok=False, code='identity_conflict', error=registration['error']), 409
                previous_ip = registration['previous_ip']
                old = devices.get(previous_ip, {}) if previous_ip else {}
                if old.get('device_id') != registration['device_id']:
                    old = registration['previous']
                    for field in ('last_seen', 'last_agent_seen'):
                        old[field] = parse_saved_time(old.get(field))
                if registration['adopt_legacy']:
                    old = address_device
            else:
                if conn.execute("SELECT 1 FROM machine_inventory WHERE current_ip=?", (ip,)).fetchone():
                    return jsonify(ok=False, code='identity_required', error="Este equipamento já usa identidade permanente. Atualize o agente."), 409
                old = address_device
            last = old.get('last_seen')
            was_offline = isinstance(last, datetime) and (now-last).total_seconds() > OFFLINE_THRESHOLD
            device = {
                'ip':ip, 'device_id':registration['device_id'] if registration else None,
                'name':str(data.get('name') or old.get('name') or ip)[:120], 'name_source':'agent',
                'user':str(data['user'] if 'user' in data else old.get('user',''))[:120],
                'os':data.get('os') or old.get('os') or 'Desconhecido',
                'agent_version':data.get('agent_version','legado'), 'capabilities':capabilities,
                'last_agent_seen':now,'hw':hw,'latency':address_device.get('latency'),
                'last_ping_seen':address_device.get('last_ping_seen'),
                'last_seen':now,'online':True,'agent_seen':True,
            }
            write_device(conn, ip, device)
            releases.record_heartbeat(conn, device.get('device_id'), device['agent_version'], update_report)
            update = releases.update_offer(conn, device.get('device_id'), device['agent_version'], update_report[0], data.get('update_protocol', 1))
        if registration and registration['previous_ip'] != ip:
            previous_ip = registration['previous_ip']
            if devices.get(previous_ip, {}).get('device_id') == device['device_id']:
                devices.pop(previous_ip, None)
        devices[ip] = device
        if was_offline:
            register_change(ip, device['name'], 'online', device.get('device_id'))
        job = deliver_command(ip, device.get('device_id'))
    return jsonify(ok=True, device_id=device.get('device_id'), update=update,
        command_id=job['id'] if job else None, command=job['command'] if job else None,
        message=job['message'] if job else None)



# ==========================================
# API DE ENVIO DE COMANDOS
# ==========================================

# ==========================================
# ESCANEAR REDE MANUALMENTE
# ==========================================



# ==========================================
# HISTÓRICO DE DISPONIBILIDADE
# ==========================================

@app.route("/api/history")
@require_role("viewer")
def api_history():

    with db_connect() as conn:

        rows = conn.execute("""
            SELECT
                timestamp,
                online,
                total
            FROM snapshots
            ORDER BY id DESC
            LIMIT 300
        """).fetchall()

    return jsonify({
        "snapshots": rows[::-1]
    })


# ==========================================
# HISTÓRICO DE EVENTOS
# ==========================================

@app.route("/api/events")
@require_role("viewer")
def api_events():

    try:

        limit = min(
            500,
            max(
                1,
                int(
                    request.args.get(
                        "limit",
                        "100"
                    )
                )
            )
        )

    except ValueError:

        return jsonify({
            "ok": False,
            "error": "Limite inválido"
        }), 400

    ip = request.args.get(
        "ip",
        ""
    ).strip()

    category = request.args.get(
        "category",
        ""
    ).strip()

    query = """
        SELECT
            timestamp,
            category,
            ip,
            name,
            status,
            description, device_id
        FROM audit_events
        WHERE 1=1
    """

    params = []

    device_id = request.args.get('device_id','').strip()
    if device_id:
        try:
            device_id = inventario.uuid_text(device_id)
        except ValueError:
            return jsonify(ok=False,error='Identificador inválido'),400
        query += ' AND device_id = ?'
        params.append(device_id)

    if ip:

        if not valid_ip(ip):

            return jsonify({
                "ok": False,
                "error": "IP inválido"
            }), 400

        query += " AND ip = ?"
        params.append(ip)

    if category:

        query += " AND category = ?"
        params.append(category)

    query += """
        ORDER BY id DESC
        LIMIT ?
    """

    params.append(limit)

    with db_connect() as conn:

        rows = conn.execute(
            query,
            params
        ).fetchall()

    columns = [
        "timestamp",
        "category",
        "ip",
        "name",
        "status",
        "description", "device_id"
    ]

    events = [
        dict(zip(columns, row))
        for row in rows
    ]

    return jsonify({
        "events": events
    })



# ==========================================
# STI - MÓDULO DE RELATÓRIOS
# ==========================================

from sti.servidor.relatorios import registrar_relatorios

registrar_relatorios(
    app,
    require_admin,
    db_connect
)

organizacao.register_routes(app, require_admin, db_connect, devices, lock, valid_ip)
inventario.register_routes(app, require_admin, db_connect, devices, lock, OFFLINE_THRESHOLD)
releases.register_routes(app, require_admin, db_connect, lambda: DB_FILE, agent_authenticated, valid_ip)

scanner_register_routes(app)

comandos_register_routes(app)

auth_register_routes(
    app,
    login_lock,
    login_attempts,
    login_attempts_por_usuario,
    audit,
    login_peer,
)


# ==========================================
# INICIALIZAÇÃO
# ==========================================

startup_lock = threading.Lock()
initialized = False
scanner_started = False


def create_app(start_scanner=True):
    """Inicialização explícita para execução direta ou WSGI, em um só processo."""
    global initialized, scanner_started

    if not all((
        ADMIN_PASSWORD,
        AGENT_TOKEN,
        SECRET_KEY
    )):

        raise SystemExit(
            "Configure STI_ADMIN_PASSWORD, "
            "STI_AGENT_TOKEN e STI_SECRET_KEY."
        )

    with startup_lock:
        if not initialized:
            init_db()
            load_devices()
            initialized = True
        if start_scanner and not scanner_started:
            threading.Thread(target=scanner_loop, daemon=True, name="STI-Scanner").start()
            scanner_started = True
    return app


def main():
    create_app()

    logger.info(
        "STI Command Center V3.5.6 iniciado."
    )

    logger.info(
        "Rede monitorada: %s",
        NETWORK
    )

    # Segunda porta de escuta opcional (ex.: 127.0.0.1:5001 só para o nginx).
    # Vazio = somente a porta principal (comportamento atual).
    secondary_port_raw = setting("STI_SECONDARY_PORT", "")
    secondary_port = None
    if secondary_port_raw:
        try:
            secondary_port = int(secondary_port_raw)
        except ValueError:
            logger.warning('Porta secundária ignorada (inválida): %s', secondary_port_raw)

    # trusted_proxy do waitress: só aceita X-Forwarded-For de IPs configurados.
    # Conexões diretas dos agentes pela LAN continuam usando o IP real (remote_addr).
    trusted_proxy = None
    if TRUSTED_PROXIES:
        trusted_proxy = ",".join(str(p) for p in TRUSTED_PROXIES)

    # Waitress rejeita trusted_proxy_headers quando trusted_proxy não foi
    # configurado. Sem proxy confiável, omita todo o grupo de opções.
    waitress_proxy_options = {}
    if trusted_proxy:
        waitress_proxy_options = {
            "trusted_proxy": trusted_proxy,
            "trusted_proxy_headers": {"x-forwarded-for", "x-forwarded-proto"},
            "clear_untrusted_proxy_headers": True,
        }

    from waitress import serve

    # O listener secundário precisa iniciar antes do principal, pois serve()
    # bloqueia. Ele fica restrito ao loopback e é usado somente pelo nginx.
    if secondary_port is not None:
        if not 1 <= secondary_port <= 65535 or secondary_port == PORT:
            raise ValueError(
                "STI_SECONDARY_PORT deve ser uma porta válida e diferente de STI_PORT."
            )

        def _serve_secondary():
            try:
                serve(
                    app,
                    host="127.0.0.1",
                    port=secondary_port,
                    threads=4,
                    **waitress_proxy_options,
                )
            except Exception:
                logger.exception("Falha ao iniciar a porta secundária do nginx.")

        threading.Thread(
            target=_serve_secondary,
            daemon=True,
            name="STI-waitress-secondary",
        ).start()
        logger.info(
            "Porta secundária (nginx): 127.0.0.1:%d",
            secondary_port,
        )

    # O listener legado segue atendendo na porta principal.
    serve(
        app,
        host=HOST,
        port=PORT,
        threads=8,
        **waitress_proxy_options,
    )


if __name__ == "__main__":
    main()
