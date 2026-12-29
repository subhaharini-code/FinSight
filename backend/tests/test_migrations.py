"""Alembic migration discovery, upgrade, and downgrade tests (SQLite)."""

import os
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, inspect

from app.database.base import Base
import app.models  # noqa: F401

BACKEND_ROOT = Path(__file__).resolve().parent.parent


def _alembic_cfg(db_url: str) -> Config:
    cfg = Config(str(BACKEND_ROOT / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_ROOT / "alembic"))
    cfg.set_main_option("sqlalchemy.url", db_url)
    return cfg


def test_alembic_upgrade_and_downgrade_sqlite(tmp_path):
    db_file = tmp_path / "alembic_test.sqlite"
    url = f"sqlite+pysqlite:///{db_file.as_posix()}"
    cfg = _alembic_cfg(url)

    command.upgrade(cfg, "head")

    engine = create_engine(url)
    tables = set(inspect(engine).get_table_names())
    expected = set(Base.metadata.tables.keys())
    assert expected.issubset(tables), f"Missing tables: {expected - tables}"

    command.downgrade(cfg, "base")
    tables_after = set(inspect(engine).get_table_names())
    assert not expected.intersection(tables_after)
    engine.dispose()


@pytest.mark.postgres
def test_alembic_upgrade_head_postgresql():
    pg_url = os.getenv("TEST_POSTGRES_URL")
    if not pg_url:
        pytest.skip("TEST_POSTGRES_URL not configured — live PostgreSQL integration test skipped.")
    cfg = _alembic_cfg(pg_url)
    command.upgrade(cfg, "head")
    engine = create_engine(pg_url)
    tables = set(inspect(engine).get_table_names())
    assert set(Base.metadata.tables.keys()).issubset(tables)
    engine.dispose()
