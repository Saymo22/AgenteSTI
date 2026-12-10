"""Gerenciamento de usuários nomeados do painel STI (somente servidor).

Subcomandos:
  criar     <usuario> [papel]           - cria um usuário (senha solicitada sem exibição)
  listar                              - lista todos os usuários e seus papéis
  desativar <usuario>                 - desativa um usuário (não permite login)
  senha     <usuario>                 - troca a senha (solicitada sem exibição)

Não altera o agente, nem o protocolo, nem nenhuma release.
"""
import argparse
import getpass
import json
import sqlite3
import sys
from pathlib import Path

from werkzeug.security import generate_password_hash, check_password_hash

DEFAULT_DB = Path(__file__).resolve().parents[1] / "monitor.db"


def _db_path():
    """Descobre o caminho do banco do servidor (STI_DB_FILE ou padrão)."""
    config = Path(__file__).resolve().parents[1] / "sti-config.json"
    if config.exists():
        try:
            dados = json.loads(config.read_text(encoding="utf-8"))
            db = dados.get("STI_DB_FILE")
            if db:
                return Path(db)
        except Exception:
            pass
    return DEFAULT_DB


def _conectar(db):
    conn = sqlite3.connect(str(db))
    conn.row_factory = sqlite3.Row
    return conn


def _garantir_tabela(db):
    """Cria a tabela panel_users se ainda não existir (banco antigo)."""
    with _conectar(db) as conn:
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
        conn.commit()


def cmd_criar(args):
    db = _db_path()
    papel = args.papel
    if papel not in ("viewer", "operator", "admin"):
        print("Papel inválido. Use: viewer, operator ou admin.")
        return 1
    senha = _solicitar_senha("Nova senha: ", confirmar=True)
    if senha is None:
        return 1
    with _conectar(db) as conn:
        try:
            conn.execute(
                "INSERT INTO panel_users "
                "(username, password_hash, role, active, created_at) "
                "VALUES (?, ?, ?, 1, ?)",
                (args.usuario, generate_password_hash(senha), papel,
                 __import__("datetime").datetime.now().isoformat()),
            )
            conn.commit()
        except sqlite3.IntegrityError:
            print(f"Usuário '{args.usuario}' já existe.")
            return 1
    print(f"Usuário '{args.usuario}' criado com papel '{papel}'.")
    return 0


def cmd_listar(args):
    db = _db_path()
    with _conectar(db) as conn:
        rows = conn.execute(
            "SELECT username, role, active, created_at, last_login "
            "FROM panel_users ORDER BY username"
        ).fetchall()
    if not rows:
        print("Nenhum usuário cadastrado.")
        return 0
    print(f"{'Usuário':<20} {'Papel':<10} {'Ativo':<6} {'Criado em'}")
    for row in rows:
        ativo = "sim" if row["active"] else "não"
        print(f"{row['username']:<20} {row['role']:<10} {ativo:<6} {row['created_at']}")
    return 0


def cmd_desativar(args):
    db = _db_path()
    with _conectar(db) as conn:
        row = conn.execute(
            "SELECT id FROM panel_users WHERE username = ?", (args.usuario,)
        ).fetchone()
        if not row:
            print(f"Usuário '{args.usuario}' não encontrado.")
            return 1
        conn.execute(
            "UPDATE panel_users SET active = 0 WHERE username = ?",
            (args.usuario,),
        )
        conn.commit()
    print(f"Usuário '{args.usuario}' desativado.")
    return 0


def cmd_senha(args):
    db = _db_path()
    with _conectar(db) as conn:
        row = conn.execute(
            "SELECT id FROM panel_users WHERE username = ?", (args.usuario,)
        ).fetchone()
        if not row:
            print(f"Usuário '{args.usuario}' não encontrado.")
            return 1
        senha_nova = _solicitar_senha("Nova senha: ", confirmar=True)
        if senha_nova is None:
            return 1
        conn.execute(
            "UPDATE panel_users SET password_hash = ? WHERE username = ?",
            (generate_password_hash(senha_nova), args.usuario),
        )
        conn.commit()
    print(f"Senha do usuário '{args.usuario}' alterada.")
    return 0


def _solicitar_senha(prompt, confirmar=False):
    senha = getpass.getpass(prompt)
    if confirmar and senha != getpass.getpass("Confirme a senha: "):
        print("As senhas não coincidem.")
        return None
    if not senha:
        print("A senha não pode ficar vazia.")
        return None
    return senha


def _montar_parser():
    parser = argparse.ArgumentParser(
        description="Gerencia usuários nomeados do painel STI (servidor)."
    )
    sub = parser.add_subparsers(dest="comando", required=True)

    p_criar = sub.add_parser("criar", help="Cria um usuário.")
    p_criar.add_argument("usuario")
    p_criar.add_argument("papel", nargs="?", default="viewer",
                         help="viewer|operator|admin (padrão: viewer)")
    p_criar.set_defaults(func=cmd_criar)

    sub.add_parser("listar", help="Lista usuários e papéis.").set_defaults(
        func=cmd_listar)

    p_desativar = sub.add_parser("desativar", help="Desativa um usuário.")
    p_desativar.add_argument("usuario")
    p_desativar.set_defaults(func=cmd_desativar)

    p_senha = sub.add_parser("senha", help="Troca a senha de um usuário.")
    p_senha.add_argument("usuario")
    p_senha.set_defaults(func=cmd_senha)

    return parser


def main(argv=None):
    parser = _montar_parser()
    args = parser.parse_args(argv)
    _garantir_tabela(_db_path())
    return args.func(args)


if __name__ == "__main__":
    sys.exit(main())
