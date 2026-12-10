"""Comandos e diário de execução (extraído de sti/servidor/app.py).

Mesmo comportamento, mesmo JSON, mesmos códigos HTTP e mensagens de erro.
As dependências mutáveis do servidor (db_connect, audit, lock, devices,
get_agent_online, valid_ip, COMMAND_TTL, COMMAND_RUNNING_TTL) são lidas
sempre via sti.servidor.app no momento da chamada, para que monkeypatches
feitos nos testes continuem funcionando. A importação é tardia (dentro da
função) para evitar ciclo com sti.servidor.app.
"""
import uuid
from datetime import datetime, timedelta
from functools import wraps

from flask import jsonify, request, session

from sti.servidor.autenticacao import (
    require_admin,
    require_role,
    agent_authenticated,
    _session_user_role,
    _current_username,
)


COMMAND_ALLOWED = {
    "restart",
    "shutdown",
    "msg"
}

COMMAND_TRANSITIONS = {
    "delivered": {
        "accepted",
        "rejected",
        "failed"
    },

    "accepted": {
        "completed",
        "rejected",
        "failed",
        "initiated"
    }
}


def _app():
    """Lê sti.servidor.app no momento da chamada (respeita monkeypatch nos testes)."""
    from sti.servidor import app as _app_mod
    return _app_mod


def expire_commands(conn):

    now = datetime.now()
    rows = conn.execute("""
        SELECT id, ip, command, status, device_id FROM command_jobs
        WHERE (status IN ('queued', 'delivered') AND requested_at < ?)
           OR (status = 'accepted' AND updated_at < ?)
    """, ((now - timedelta(seconds=_app().COMMAND_TTL)).isoformat(),
          (now - timedelta(seconds=_app().COMMAND_RUNNING_TTL)).isoformat())).fetchall()
    for job_id, ip, command, status, device_id in rows:
        result = "Prazo excedido; execução não confirmada. Confira a máquina antes de reenviar."
        conn.execute("UPDATE command_jobs SET status='expired', result=?, updated_at=? WHERE id=?",
                     (result, now.isoformat(), job_id))
        conn.execute("""INSERT INTO audit_events
            (timestamp, category, ip, status, description, device_id) VALUES (?, 'comando', ?, 'expired', ?, ?)""",
            (now.isoformat(), ip, f"{command}: {result} ID: {job_id}", device_id))


def create_command(
    ip,
    command,
    message="",
    device_id=None
):

    job_id = str(uuid.uuid4())

    timestamp = _app().agora()

    with _app().db_connect() as conn:

        conn.execute("BEGIN IMMEDIATE")
        expire_commands(conn)

        existing = conn.execute("""
            SELECT id
            FROM command_jobs
            WHERE ip = ?
              AND status IN (
                  'queued',
                  'delivered',
                  'accepted'
              )
            LIMIT 1
        """, (ip,)).fetchone()

        if existing:
            return None

        conn.execute("""
            INSERT INTO command_jobs (
                id,
                ip,
                command,
                message,
                status,
                requested_by,
                requested_at,
                updated_at, device_id
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (
            job_id,
            ip,
            command,
            message,
            "queued",
            _current_username() or "admin",
            timestamp,
            timestamp, device_id
        ))

    _app().audit(
        "comando",
        "pendente",
        f"Comando {command} solicitado. ID: {job_id}",
        ip
    )

    return job_id


def deliver_command(ip, device_id=None):

    timestamp = _app().agora()

    with _app().db_connect() as conn:

        conn.execute("BEGIN IMMEDIATE")
        expire_commands(conn)

        row = conn.execute("""
            SELECT id, command, message, status
            FROM command_jobs
            WHERE ip = ?
              AND COALESCE(device_id,'') = COALESCE(?,'')
              AND status IN ('queued', 'delivered')
            ORDER BY requested_at ASC
            LIMIT 1
        """, (ip, device_id)).fetchone()

        if not row:
            return None

        job_id, command, message, previous_status = row

        conn.execute("""
            UPDATE command_jobs
            SET status = 'delivered',
                delivered_at = ?,
                updated_at = ?
            WHERE id = ?
        """, (
            timestamp,
            timestamp,
            job_id
        ))

    if previous_status == "queued":
        _app().audit("comando", "entregue", f"Comando {command} entregue. ID: {job_id}", ip)

    return {
        "id": job_id,
        "command": command,
        "message": message
    }


def get_command(job_id):

    with _app().db_connect() as conn:
        expire_commands(conn)
        row = conn.execute("""
            SELECT
                id,
                ip,
                command,
                status,
                requested_by,
                requested_at,
                delivered_at,
                updated_at,
                result
            FROM command_jobs
            WHERE id = ?
        """, (
            job_id,
        )).fetchone()

    if not row:
        return None

    columns = [
        "id",
        "ip",
        "command",
        "status",
        "requested_by",
        "requested_at",
        "delivered_at",
        "updated_at",
        "result"
    ]

    return dict(
        zip(columns, row)
    )


# ==========================================
# ROTAS
# ==========================================

def register_routes(app):

    @app.route(
        "/api/command/<ip>",
        methods=["POST"]
    )
    @require_role("operator")
    def api_command(ip):

        if not _app().valid_ip(ip):

            return jsonify({
                "ok": False,
                "error": "IP inválido"
            }), 400

        data = request.get_json(
            silent=True
        )

        if not isinstance(data, dict):

            return jsonify({
                "ok": False,
                "error": "JSON inválido"
            }), 400

        command = str(
            data.get("command", "")
        ).strip()

        if command not in COMMAND_ALLOWED:

            return jsonify({
                "ok": False,
                "error": "Comando não permitido"
            }), 400

        # Comandos de energia exigem papel admin (falha segura).
        if command in ("restart", "shutdown") and _session_user_role() != "admin":

            return jsonify({
                "ok": False,
                "error": "Permissão negada"
            }), 403

        message = str(
            data.get("message") or ""
        ).strip()
        if len(message) > 500:
            return jsonify(ok=False, error="Mensagem limitada a 500 caracteres"), 400

        if command == "msg" and not message:

            return jsonify({
                "ok": False,
                "error": "Mensagem obrigatória"
            }), 400

        with _app().lock:

            device = _app().devices.get(ip)

            if not device:

                return jsonify({
                    "ok": False,
                    "error": "Dispositivo não encontrado"
                }), 404

            if not device.get("agent_seen"):

                return jsonify({
                    "ok": False,
                    "error": "Agente não autenticado"
                }), 409

            if not _app().get_agent_online(device):

                return jsonify({
                    "ok": False,
                    "error": "Agente indisponível"
                }), 409

            if command not in device.get("capabilities", ["msg"]):
                return jsonify(ok=False, error="Comando não habilitado neste agente"), 409

            if device.get('device_id') and data.get('device_id') != device['device_id']:
                return jsonify(ok=False, error="Identidade alterada. Atualize o painel antes de enviar a ação."), 409

            job_id = create_command(ip, command, message, device.get('device_id'))

        if job_id is None:

            return jsonify({
                "ok": False,
                "error": "Já existe comando em andamento"
            }), 409

        return jsonify({
            "ok": True,
            "command_id": job_id,
            "status": "queued",
            "executed": False
        }), 202


    @app.route(
        "/api/agent/command-status",
        methods=["POST"]
    )
    def api_command_status():

        if not agent_authenticated():

            return jsonify({
                "ok": False,
                "error": "Token inválido"
            }), 401

        ip = request.remote_addr

        if not _app().valid_ip(ip):

            return jsonify({
                "ok": False,
                "error": "IP não autorizado"
            }), 403

        data = request.get_json(
            silent=True
        )

        if not isinstance(data, dict):

            return jsonify({
                "ok": False,
                "error": "JSON inválido"
            }), 400

        job_id = str(
            data.get("id", "")
        ).strip()

        status = str(
            data.get("status", "")
        ).strip()

        result = str(
            data.get("result", "")
        )[:500]

        allowed_statuses = {
            "accepted",
            "rejected",
            "completed",
            "failed",
            "initiated"
        }

        if (
            not job_id
            or status not in allowed_statuses
        ):

            return jsonify({
                "ok": False,
                "error": "Dados inválidos"
            }), 400

        timestamp = _app().agora()

        with _app().db_connect() as conn:

            conn.execute("BEGIN IMMEDIATE")
            expire_commands(conn)

            row = conn.execute("""
                SELECT status, command, device_id
                FROM command_jobs
                WHERE id = ?
                  AND ip = ?
            """, (
                job_id,
                ip
            )).fetchone()

            if not row:

                return jsonify({
                    "ok": False,
                    "error": "Comando não encontrado"
                }), 404

            previous, command, job_device_id = row
            if job_device_id:
                binding = conn.execute("SELECT agent_id,instance_id,hardware_key FROM machine_inventory WHERE device_id=? AND current_ip=?", (job_device_id, ip)).fetchone()
                if (not binding or data.get('agent_id') != binding[0] or data.get('instance_id') != binding[1]
                        or (binding[2] and data.get('hardware_key') != binding[2])):
                    return jsonify(ok=False, error="A identidade não corresponde ao destinatário do comando"), 409

            # Confirmação repetida
            if previous == status:

                return jsonify({
                    "ok": True,
                    "status": status
                })

            allowed_next = COMMAND_TRANSITIONS.get(
                previous,
                set()
            )

            if status not in allowed_next:

                return jsonify({
                    "ok": False,
                    "error": "Transição inválida"
                }), 409

            conn.execute("""
                UPDATE command_jobs
                SET status = ?,
                    result = ?,
                    updated_at = ?
                WHERE id = ?
                  AND ip = ?
            """, (
                status,
                result,
                timestamp,
                job_id,
                ip
            ))

        _app().audit(
            "comando",
            status,
            f"{command}: {result or status}. ID: {job_id}",
            ip
        )

        return jsonify({
            "ok": True,
            "status": status
        })


    @app.route(
        "/api/commands/<job_id>",
        methods=["GET"]
    )
    @require_role("viewer")
    def api_get_command(job_id):

        command = get_command(
            job_id
        )

        if command is None:

            return jsonify({
                "ok": False,
                "error": "Comando não encontrado"
            }), 404

        return jsonify({
            "ok": True,
            "job": command
        })
