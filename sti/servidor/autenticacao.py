"""Autenticação administrativa e de agentes (extraído de sti/servidor/app.py).

Mesmo comportamento, mesmo JSON, mesmos códigos HTTP e mensagens de erro.
As dependências mutáveis do servidor (ADMIN_PASSWORD, AGENT_TOKEN) são lidas
sempre via sti.servidor.app no momento da chamada, para que monkeypatches
feitos nos testes continuem funcionando. A importação é tardia (dentro da
função) para evitar ciclo com sti.servidor.app.
"""
import hmac
import time
from functools import wraps

from werkzeug.security import check_password_hash

from flask import (
    jsonify,
    redirect,
    render_template,
    request,
    session,
)


def require_admin(func):

    @wraps(func)
    def wrapper(*args, **kwargs):

        if session.get("admin") is not True:

            return jsonify({
                "ok": False,
                "error": "Autenticação necessária"
            }), 401

        if request.method not in ("GET", "HEAD"):

            origin = request.headers.get(
                "Origin"
            )

            if origin and (
                origin.rstrip("/")
                != request.host_url.rstrip("/")
            ):

                return jsonify({
                    "ok": False,
                    "error": "Origem não autorizada"
                }), 403

            if request.headers.get(
                "Sec-Fetch-Site"
            ) == "cross-site":

                return jsonify({
                    "ok": False,
                    "error": "Requisição bloqueada"
                }), 403

        return func(*args, **kwargs)

    return wrapper


def agent_authenticated():

    from sti.servidor import app as _app

    token = request.headers.get(
        "X-Agent-Token",
        ""
    )

    return (
        bool(_app.AGENT_TOKEN)
        and hmac.compare_digest(
            token.encode("utf-8"),
            _app.AGENT_TOKEN.encode("utf-8")
        )
    )


_ROLE_ORDER = {
    "viewer": 0,
    "operator": 1,
    "admin": 2,
}


def _session_user_role():
    """Retorna o papel do usuário logado na sessão.

    Modo legado (session["admin"] = True sem usuário) é tratado como admin.
    """
    try:
        role = session.get("role")
    except RuntimeError:
        return None
    if role in _ROLE_ORDER:
        return role
    if session.get("admin") is True:
        return "admin"
    return None


def _current_username():
    """Retorna o nome de usuário da sessão, ou None fora de contexto de request."""
    try:
        return session.get("user")
    except RuntimeError:
        return None


def require_role(min_role):

    def decorator(func):

        @wraps(func)
        def wrapper(*args, **kwargs):

            user_role = _session_user_role()
            if user_role is None:

                return jsonify({
                    "ok": False,
                    "error": "Autenticação necessária"
                }), 401

            if _ROLE_ORDER.get(user_role, 0) < _ROLE_ORDER.get(min_role, 0):

                return jsonify({
                    "ok": False,
                    "error": "Permissão negada"
                }), 403

            if request.method not in ("GET", "HEAD"):

                origin = request.headers.get(
                    "Origin"
                )

                if origin and (
                    origin.rstrip("/")
                    != request.host_url.rstrip("/")
                ):

                    return jsonify({
                        "ok": False,
                        "error": "Origem não autorizada"
                    }), 403

                if request.headers.get(
                    "Sec-Fetch-Site"
                ) == "cross-site":

                    return jsonify({
                        "ok": False,
                        "error": "Requisição bloqueada"
                    }), 403

            return func(*args, **kwargs)

        return wrapper

    return decorator


# ==========================================
# LOGIN ADMINISTRATIVO
# ==========================================

def _rate_limit_ok(peer, now, login_lock, login_attempts):
    """Retorna True se o peer ainda pode tentar logar, False se estiver bloqueado."""
    with login_lock:
        for address in list(login_attempts):
            while login_attempts[address] and login_attempts[address][0] <= now - 300:
                login_attempts[address].popleft()
            if not login_attempts[address]:
                del login_attempts[address]
        if len(login_attempts[peer]) >= 5:
            return False
        login_attempts[peer].append(now)
        return True


def register_routes(
    app,
    login_lock,
    login_attempts,
    login_attempts_por_usuario,
    audit,
    login_peer,
):

    @app.route("/login", methods=["GET", "POST"])
    def login():

        from sti.servidor import app as _app

        if request.method == "POST":
            peer = login_peer(request)
            username = request.form.get(
                "username",
                ""
            ).strip()
            password = request.form.get(
                "password",
                ""
            )
            now = time.monotonic()

            # Rate limit por IP (comportamento atual, mantido).
            if not _rate_limit_ok(peer, now, login_lock, login_attempts):
                return "Muitas tentativas. Aguarde 5 minutos.", 429, {
                    "Retry-After": "300"
                }

            # Rate limit por usuário/5 min (nova camada, não afrouxa a existente).
            if username and not _rate_limit_ok(
                f"usuario:{username}", now, login_lock, login_attempts_por_usuario
            ):
                return "Muitas tentativas. Aguarde 5 minutos.", 429, {
                    "Retry-After": "300"
                }

            autenticado = False
            papel = None

            if username:
                # Modo usuário + senha: verifica na tabela panel_users.
                try:
                    with _app.db_connect() as conn:
                        row = conn.execute(
                            "SELECT password_hash, role, active FROM panel_users "
                            "WHERE username = ?",
                            (username,)
                        ).fetchone()
                except Exception:
                    row = None

                if row and row[2] and check_password_hash(row[0], password):
                    autenticado = True
                    papel = row[1]
                else:
                    audit(
                        "seguranca",
                        "login_falhou",
                        f"Login falhou para o usuário '{username}'",
                        ip=peer
                    )
                    return "Usuário ou senha inválidos.", 401
            else:
                # Modo legado: somente senha (STI_ADMIN_PASSWORD), entra como admin.
                if _app.ADMIN_PASSWORD and hmac.compare_digest(
                    password.encode("utf-8"),
                    _app.ADMIN_PASSWORD.encode("utf-8")
                ):
                    autenticado = True
                    papel = "admin"
                else:
                    audit(
                        "seguranca",
                        "login_falhou",
                        "Senha administrativa inválida",
                        ip=peer
                    )
                    return "Senha inválida", 401

            with login_lock:
                login_attempts.pop(peer, None)
            if username:
                with login_lock:
                    login_attempts_por_usuario.pop(f"usuario:{username}", None)
            session.clear()

            session["admin"] = True
            session["user"] = username
            session["role"] = papel or "admin"
            session.permanent = True

            audit(
                "seguranca",
                "login",
                f"Login realizado por '{username or 'admin (legado)'}'"
            )

            return redirect("/")

        return render_template("login.html")

    @app.route("/logout", methods=["POST"])
    @require_role("viewer")
    def logout():

        session.clear()

        return jsonify({
            "ok": True
        })

    @app.route("/api/usuario", methods=["GET"])
    @require_role("viewer")
    def api_usuario():

        return jsonify({
            "ok": True,
            "user": session.get("user"),
            "role": session.get("role") or "admin",
            "admin": session.get("admin") is True,
        })
