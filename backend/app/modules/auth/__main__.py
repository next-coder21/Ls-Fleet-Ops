import argparse
from getpass import getpass
from urllib.parse import urlsplit

from app.core.config import get_settings

from .database import database, initialize
from .security import hasher

DEMO_EMAIL = "superadmin@example.test"


def seed_local_admin(password):
    settings = get_settings()
    if not settings.auth_local_demo or urlsplit(settings.database_url).hostname not in (
        "localhost", "127.0.0.1", "::1",
    ):
        raise SystemExit("Local seeding requires AUTH_LOCAL_DEMO=true and a loopback database.")
    password_hash = hasher.hash(password)
    with database() as connection:
        org = connection.execute(
            """
            INSERT INTO organizations (slug, name, timezone, units)
            VALUES ('fleetops-demo', 'Fleet Ops Demo', 'Asia/Kolkata', 'metric')
            ON CONFLICT (slug) DO NOTHING RETURNING id
            """
        ).fetchone()
        if not org:
            org = connection.execute("SELECT id FROM organizations WHERE slug = 'fleetops-demo'").fetchone()
        user = connection.execute(
            """
            INSERT INTO users (email, email_normalized, display_name, password_hash, local_demo)
            VALUES (%s, %s, 'Superadmin', %s, true)
            ON CONFLICT (email_normalized) DO NOTHING RETURNING id
            """,
            (DEMO_EMAIL, DEMO_EMAIL, password_hash),
        ).fetchone()
        if not user:
            print("The local administrator email already exists. Its access and password were preserved.")
            return
        membership = connection.execute(
            "INSERT INTO memberships (organization_id, user_id) VALUES (%s, %s) RETURNING id",
            (org["id"], user["id"]),
        ).fetchone()
        connection.execute(
            "INSERT INTO membership_roles (organization_id, membership_id, role_code) VALUES (%s, %s, 'ADMIN')",
            (org["id"], membership["id"]),
        )
    print(f"Created local Admin {DEMO_EMAIL}.")


def main():
    parser = argparse.ArgumentParser(description="Manage FleetOps authentication storage.")
    parser.add_argument("command", choices=("init-db", "seed-local-admin"))
    args = parser.parse_args()
    if args.command == "init-db":
        initialize()
        print("Authentication tables are ready.")
        return

    password = getpass("Local Admin password: ")
    if not password or password != getpass("Confirm password: "):
        raise SystemExit("Enter a password and confirm it.")
    seed_local_admin(password)


if __name__ == "__main__":
    main()
