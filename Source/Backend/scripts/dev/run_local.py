"""
scripts/dev/run_local.py - Run the backend on a local SQLite file, without Supabase.

For UI testing when the Supabase project is paused or unavailable. The first run
creates Source/Backend/local_dev.sqlite3 with the sample data and accounts listed in
supabase/README.md. The .env file is not changed and its DATABASE_URL is never used.

    venv\\Scripts\\python.exe scripts\\dev\\run_local.py            # http://localhost:8000
    venv\\Scripts\\python.exe scripts\\dev\\run_local.py --seed-only

To start over, stop the server and delete local_dev.sqlite3.
SQLite is not PostgreSQL: check database changes against Supabase before release.
"""

import datetime
import os
import sys
import uuid
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[2]
DB_FILE = BACKEND_ROOT / "local_dev.sqlite3"

# Must be set before any project import: these win over the values in .env.
os.environ["DATABASE_URL"] = f"sqlite:///{DB_FILE.as_posix()}"
os.environ["ENVIRONMENT"] = "development"
sys.path.insert(0, str(BACKEND_ROOT))
sys.path.insert(0, str(BACKEND_ROOT / "scripts"))

from sqlalchemy.dialects.sqlite.base import DATE, TIME  # noqa: E402
from sqlalchemy.sql.sqltypes import Uuid  # noqa: E402


def accept_strings(sql_type, parse) -> None:
    """PostgreSQL casts text parameters to uuid/date/time; make SQLite do the same."""
    original = sql_type.bind_processor

    def bind_processor(self, dialect):
        process = original(self, dialect)
        if process is None:
            return None

        def convert(value):
            if isinstance(value, str):
                try:
                    value = parse(value)
                except ValueError:
                    pass
            return process(value)

        return convert

    sql_type.bind_processor = bind_processor


accept_strings(Uuid, uuid.UUID)
accept_strings(DATE, datetime.date.fromisoformat)
accept_strings(TIME, datetime.time.fromisoformat)

from sqlmodel import Session, select  # noqa: E402

import models as m  # noqa: E402
import setup_supabase as setup  # noqa: E402
from database import create_db_and_tables, engine  # noqa: E402


def prepare_database() -> None:
    if engine.dialect.name != "sqlite":
        sys.exit("Refusing to run: the database is not the local SQLite file.")
    create_db_and_tables()
    with Session(engine) as db:
        admin = f"admin@{setup.SEED_EMAIL_DOMAIN}"
        if db.exec(select(m.Users).where(m.Users.email == admin)).first():
            print(f"Using existing {DB_FILE.name}")
            return
        setup.seed(db, with_dataset=True)
    print(f"Created {DB_FILE.name} with sample data")


if __name__ == "__main__":
    prepare_database()
    if "--seed-only" not in sys.argv:
        import uvicorn

        uvicorn.run("main:app", host="127.0.0.1", port=8000)
