"""Scanner de rede e ping (extraído de sti/servidor/app.py).

Mesmo comportamento, mesmo JSON, mesmos códigos HTTP e mensagens de erro.
As dependências mutáveis do servidor são lidas sempre via sti.servidor.app no
momento da chamada, para que monkeypatches feitos nos testes continuem
funcionando. A importação é tardia (dentro da função) para evitar ciclo com
sti.servidor.app.
"""
import platform
import re
import subprocess
import time
import uuid
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime

from flask import jsonify, request

from sti.servidor.autenticacao import require_admin, require_role


def _app():
    """Lê sti.servidor.app no momento da chamada (respeita monkeypatch nos testes)."""
    from sti.servidor import app as _app_mod
    return _app_mod


# ==========================================
# PING
# ==========================================

def ping_host(ip):

    windows = (
        platform.system().lower()
        == "windows"
    )

    command = [
        "ping",
        "-n" if windows else "-c",
        "1",
        "-w" if windows else "-W",
        "800" if windows else "1",
        ip
    ]

    try:

        result = subprocess.run(
            command,
            capture_output=True,
            text=True,
            errors="replace",
            timeout=3
        )

        if result.returncode != 0 or not re.search(r"ttl[=\s]", result.stdout, re.IGNORECASE):

            return False, 0

        match = re.search(
            r"(?:tempo|time)\s*[=<]\s*([\d.,]+)\s*ms",
            result.stdout,
            re.IGNORECASE
        )

        if not match:
            match = re.search(
                r"(\d+[.,]?\d*)\s*ms",
                result.stdout,
                re.IGNORECASE
            )

        latency = (
            float(
                match.group(1).replace(",", ".")
            )
            if match
            else None
        )

        return True, latency

    except Exception:

        return False, 0


# ==========================================
# SCANNER DE REDE
# ==========================================

def scan_network():

    if not _app().scan_lock.acquire(
        blocking=False
    ):

        return False

    return scan_network_locked()


def discovery_remap_preview():
    with _app().lock, _app().db_connect() as conn:
        targets = {ip: device for ip, device in _app().devices.items() if _app().is_discovery_only(device)}
        represented_ids = {device.get('device_id') for device in _app().devices.values()}
        archived = sum(row[0] not in represented_ids for row in conn.execute('SELECT device_id FROM machine_inventory'))
        online = sum(_app().get_device_online(device) for device in targets.values())
        return {
            'removed': len(targets),
            'online_removed': online,
            'offline_removed': len(targets) - online,
            'kept': len(_app().devices) - len(targets) + archived,
            'network': str(_app().NETWORK),
        }


def clear_discovery_devices():
    with _app().lock:
        targets = [ip for ip, device in _app().devices.items() if _app().is_discovery_only(device)]
        with _app().db_connect() as conn:
            conn.execute('BEGIN IMMEDIATE')
            for ip in targets:
                conn.execute("DELETE FROM device_state WHERE ip=? AND COALESCE(device_id,'')=''", (ip,))
                _app().inventario.expire_identity_commands(conn, ip)
            conn.execute('''INSERT INTO audit_events (timestamp, category, status, description)
                VALUES (?, 'scanner', 'remapeado', ?)''',
                (_app().agora(), f'Remapeamento da rede {_app().NETWORK}: {len(targets)} registros sem agente removidos. Nova varredura iniciada.'))
        for ip in targets:
            _app().devices.pop(ip, None)
        _app().hostname_resolver.forget(targets)
        _app().scan_status['discovery_generation'] += 1
        return len(targets)


def scan_network_locked(remap=False):
    try:

        if remap:
            removed = clear_discovery_devices()
            with _app().lock:
                _app().scan_status['last_remap'].update(removed=removed, status='scanning')

        hosts = list(_app().HOSTS)

        with _app().lock:

            _app().scan_status.update(
                scanning=True,
                progress=0,
                total=len(hosts),
                error=None
            )

        found = {}

        with ThreadPoolExecutor(
            max_workers=_app().MAX_WORKERS
        ) as executor:

            futures = {
                executor.submit(
                    _app().ping_host,
                    ip
                ): ip
                for ip in hosts
            }

            for index, future in enumerate(
                as_completed(futures),
                1
            ):

                ip = futures[future]

                online, latency = future.result()

                if online:
                    found[ip] = latency

                with _app().lock:
                    _app().scan_status["progress"] = index

        now = datetime.now()

        changes = []
        to_save = []

        with _app().lock:

            for ip, device in _app().devices.items():

                if ip in found:

                    was_online = device.get("online", False)

                    if not was_online:
                        changes.append((
                            ip,
                            device["name"],
                            "online", device.get('device_id')
                        ))

                    device["online"] = True
                    device["latency"] = found[ip]
                    device["last_ping_seen"] = now
                    device["last_seen"] = max(now, device["last_seen"])

                    to_save.append((
                        ip,
                        dict(device)
                    ))

                else:

                    elapsed = (
                        now - device["last_seen"]
                    ).total_seconds()

                    if (
                        elapsed > _app().OFFLINE_THRESHOLD
                        and device.get("online", True)
                    ):

                        device["online"] = False

                        changes.append((
                            ip,
                            device["name"],
                            "offline", device.get('device_id')
                        ))

            for ip, latency in found.items():

                if ip not in _app().devices:

                    name = (
                        ip
                    )

                    device = {
                        "ip": ip,
                        "name": name,
                        "name_source": "network",
                        "user": "Não informado",
                        "os": "Desconhecido",
                        "hw": {},
                        "latency": latency,
                        "last_ping_seen": now,
                        "online": True,
                        "last_seen": now,
                        "agent_seen": False
                    }

                    _app().devices[ip] = device

                    to_save.append((
                        ip,
                        dict(device)
                    ))

            _app().scan_status.update(
                scanning=False,
                progress=len(hosts),
                last_scan=now.isoformat()
            )

        for ip, device in to_save:
            _app().save_device(ip, device)

        for ip in found:
            _app().schedule_hostname(ip)

        for ip, name, status, device_id in changes:
            _app().register_change(
                ip,
                name,
                status, device_id
            )

        _app().save_snapshot()

        if remap:
            with _app().lock:
                _app().scan_status['last_remap'].update(status='completed', completed_at=_app().agora())

        return True

    except Exception:

        with _app().lock:
            _app().scan_status['error'] = 'Não foi possível concluir a varredura. Tente escanear a rede novamente.'
            if remap:
                _app().scan_status['last_remap']['status'] = 'error'

        _app().logger.exception(
            "Erro durante o scanner."
        )

        _app().audit(
            "scanner",
            "erro",
            "Falha no escaneamento"
        )

        return False

    finally:

        with _app().lock:
            _app().scan_status["scanning"] = False
            _app().scan_status['remapping'] = False

        _app().scan_lock.release()


def start_network_scan(remap=False):
    if not _app().scan_lock.acquire(blocking=False):
        return False
    with _app().lock:
        _app().scan_status.update(scanning=True, remapping=remap, progress=0, total=len(_app().HOSTS), error=None)
        if remap:
            _app().scan_status['last_remap'] = {'id': str(uuid.uuid4()), 'status': 'queued', 'removed': 0, 'started_at': _app().agora()}
    try:
        _app().threading.Thread(target=scan_network_locked, kwargs={'remap': remap}, daemon=True, name='STI-network-scan').start()
    except Exception:
        with _app().lock:
            _app().scan_status.update(scanning=False, remapping=False)
            if remap:
                _app().scan_status['last_remap']['status'] = 'error'
        _app().scan_lock.release()
        raise
    return True


def scanner_loop():

    while True:

        scan_network()

        time.sleep(_app().SCAN_INTERVAL)


# ==========================================
# ROTAS
# ==========================================

def register_routes(app):

    @app.route(
        "/api/scan",
        methods=["POST"]
    )
    @require_role("operator")
    def api_scan():

        try:
            started = start_network_scan()
        except (RuntimeError, OSError):
            _app().logger.exception('Não foi possível iniciar o scanner.')
            return jsonify(ok=False, error='Não foi possível iniciar a varredura. Tente novamente.'), 503

        if not started:

            return jsonify({
                "ok": False,
                "error": "Scan já em andamento"
            }), 409

        _app().audit(
            "scanner",
            "solicitado",
            "Escaneamento manual solicitado"
        )

        return jsonify({
            "ok": True,
            "status": "iniciado"
        }), 202


    @app.route('/api/remap', methods=['GET', 'POST'])
    @require_role("admin")
    def api_remap():

        if request.method == 'GET':
            return jsonify(ok=True, **discovery_remap_preview())

        data = request.get_json(silent=True)
        if not isinstance(data, dict) or data.get('confirm') is not True:
            return jsonify(ok=False, error='Confirme a limpeza dos registros sem agente.'), 400
        try:
            started = start_network_scan(remap=True)
        except (RuntimeError, OSError):
            _app().logger.exception('Não foi possível iniciar o remapeamento.')
            return jsonify(ok=False, error='Não foi possível iniciar o remapeamento. Tente novamente.'), 503
        if not started:
            return jsonify(ok=False, error='Aguarde a varredura atual terminar antes de remapear.'), 409
        with _app().lock:
            return jsonify(ok=True, remap_id=_app().scan_status['last_remap']['id'], scan=dict(_app().scan_status)), 202
