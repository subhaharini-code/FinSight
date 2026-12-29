"""Configuration and JWT/bcrypt security tests."""

from app.core.config import Settings
from app.core.security import (
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_postgresql_url_construction():
    cfg = Settings(
        database_url=None,
        postgres_host="db.internal",
        postgres_port=5433,
        postgres_user="finsight",
        postgres_password="p@ss word",
        postgres_db="finsight_prod",
    )
    url = cfg.resolved_database_url
    assert url.startswith("postgresql+psycopg://")
    assert "p%40ss+word" in url
    assert "db.internal:5433/finsight_prod" in url


def test_database_url_override_takes_precedence():
    cfg = Settings(database_url="postgresql+psycopg://u:p@customhost:5432/customdb")
    assert cfg.resolved_database_url == "postgresql+psycopg://u:p@customhost:5432/customdb"


def test_bcrypt_password_hash_and_verify():
    hashed = hash_password("MySecurePassword!9")
    assert hashed != "MySecurePassword!9"
    assert verify_password("MySecurePassword!9", hashed) is True
    assert verify_password("WrongPassword", hashed) is False


def test_jwt_create_and_decode():
    token = create_access_token(subject="42", extra_claims={"role": "analyst"})
    decoded = decode_access_token(token)
    assert decoded["sub"] == "42"
    assert decoded["role"] == "analyst"
    assert "exp" in decoded
