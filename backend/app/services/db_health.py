"""Database connectivity health probe."""

from typing import Tuple

from sqlalchemy import text
from sqlalchemy.engine import Engine
from sqlalchemy.exc import SQLAlchemyError


def check_database_connection(engine: Engine) -> Tuple[bool, str, str]:
    """Ping database with SELECT 1 without crashing the API if PostgreSQL is offline."""
    dialect = engine.dialect.name
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True, dialect, "ok"
    except SQLAlchemyError as exc:
        return False, dialect, f"{exc.__class__.__name__}: database unreachable"
    except Exception as exc:  # pragma: no cover - defensive guard
        return False, dialect, f"{exc.__class__.__name__}"
