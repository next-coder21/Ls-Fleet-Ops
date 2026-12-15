from pathlib import Path

from app.modules.auth.database import database


def main():
    with database() as connection:
        connection.execute(Path(__file__).with_name("schema.sql").read_text(encoding="utf-8"))
    print("Dashboard data tables are ready.")


if __name__ == "__main__":
    main()
