"""Shared pytest fixtures.

Uses isolated SQLite in-memory database (with PRAGMA foreign_keys=ON) for unit tests
so tests never touch, modify, or delete the live PostgreSQL finsight_db database.
"""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.database.base import Base
from app.database.connection import build_engine, get_db
from app.main import app as fastapi_app
import app.models  # noqa: F401 - register all tables


@pytest.fixture()
def sqlite_engine():
    engine = build_engine("sqlite+pysqlite:///:memory:")
    Base.metadata.create_all(bind=engine)
    yield engine
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


@pytest.fixture()
def db_session(sqlite_engine):
    TestingSession = sessionmaker(bind=sqlite_engine, autocommit=False, autoflush=False, expire_on_commit=False)
    session = TestingSession()
    try:
        yield session
    finally:
        session.rollback()
        session.close()


@pytest.fixture()
def api_client():
    """Isolated FastAPI TestClient wired to a fresh in-memory SQLite DB per test."""
    eng = create_engine(
        "sqlite+pysqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )

    @event.listens_for(eng, "connect")
    def _fk(dbapi_conn, _rec):
        cur = dbapi_conn.cursor()
        cur.execute("PRAGMA foreign_keys=ON")
        cur.close()

    Base.metadata.create_all(bind=eng)
    TestSession = sessionmaker(bind=eng, autocommit=False, autoflush=False, expire_on_commit=False)

    def _override_get_db():
        db = TestSession()
        try:
            yield db
        finally:
            db.close()

    fastapi_app.dependency_overrides[get_db] = _override_get_db
    with TestClient(fastapi_app) as client:
        yield client, TestSession
    fastapi_app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=eng)
    eng.dispose()
