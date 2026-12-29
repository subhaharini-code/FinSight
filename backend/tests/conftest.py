"""Shared pytest fixtures.

Uses isolated SQLite in-memory database (with PRAGMA foreign_keys=ON) for unit tests
so tests remain deterministic even when PostgreSQL is not running locally.
"""

import pytest
from sqlalchemy.orm import sessionmaker

from app.database.base import Base
from app.database.connection import build_engine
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
