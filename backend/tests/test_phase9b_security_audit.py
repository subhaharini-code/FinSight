"""Phase 9B — Security, Auth Hardening, SQLi, Validation & Cascade Isolation Tests."""

import base64
import json
from datetime import datetime, timedelta, timezone

import jwt
import pytest
from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.core.security import create_access_token, decode_access_token

STRONG_PWD = "StrongPass@2026"


def _register_and_login(client, name: str, email: str):
    r = client.post("/api/auth/register", json={"name": name, "email": email, "password": STRONG_PWD})
    assert r.status_code == 201
    uid = r.json()["id"]
    login = client.post("/api/auth/login", json={"email": email, "password": STRONG_PWD})
    assert login.status_code == 200
    token = login.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}, uid, token


# ---------------------------------------------------------------------------
# 1. Production Configuration Fail-Fast Guard
# ---------------------------------------------------------------------------

def test_production_rejects_insecure_defaults():
    # _env_file=None isolates this unit test from local backend/.env
    # Default JWT secret in production -> must fail
    with pytest.raises(ValidationError):
        Settings(_env_file=None, environment="production", debug=False, cors_origins="https://app.finsight.example")

    # Short JWT secret -> must fail
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            environment="production",
            debug=False,
            jwt_secret_key="too-short-secret",
            cors_origins="https://app.finsight.example",
        )

    # Placeholder secret -> must fail
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            environment="production",
            debug=False,
            jwt_secret_key="replace_with_a_very_long_placeholder_secret_12345",
            cors_origins="https://app.finsight.example",
        )

    # Debug=True in production -> must fail
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            environment="production",
            debug=True,
            jwt_secret_key="a" * 64,
            cors_origins="https://app.finsight.example",
        )

    # Wildcard CORS in production -> must fail
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            environment="production",
            debug=False,
            jwt_secret_key="a" * 64,
            cors_origins="*",
        )

    # Properly hardened production settings -> allowed
    valid = Settings(
        _env_file=None,
        environment="production",
        debug=False,
        jwt_secret_key="9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
        cors_origins="https://app.finsight.example",
    )
    assert valid.environment == "production" and valid.debug is False


# ---------------------------------------------------------------------------
# 2. JWT Claims & Algorithm Hardening
# ---------------------------------------------------------------------------

def test_jwt_locks_standard_claims_and_enforces_access_type(api_client):
    client, _ = api_client
    _, uid, _ = _register_and_login(client, "JWT User", "jwt9b@finsight.demo")
    settings = get_settings()

    # extra_claims MUST NOT overwrite sub or type
    token = create_access_token(subject=str(uid), extra_claims={"sub": "99999", "type": "refresh", "role": "analyst"})
    decoded = decode_access_token(token)
    assert decoded["sub"] == str(uid)
    assert decoded["type"] == "access"
    assert decoded["role"] == "analyst"

    # Reject token with wrong type ("refresh")
    refresh_like = jwt.encode(
        {
            "sub": str(uid),
            "type": "refresh",
            "exp": datetime.now(timezone.utc) + timedelta(minutes=10),
        },
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {refresh_like}"}).status_code == 401

    # Reject token missing "type" claim
    missing_type = jwt.encode(
        {"sub": str(uid), "exp": datetime.now(timezone.utc) + timedelta(minutes=10)},
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {missing_type}"}).status_code == 401

    # Reject token missing "exp" claim
    missing_exp = jwt.encode(
        {"sub": str(uid), "type": "access"},
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {missing_exp}"}).status_code == 401

    # Reject token signed with wrong secret
    wrong_sig = jwt.encode(
        {
            "sub": str(uid),
            "type": "access",
            "exp": datetime.now(timezone.utc) + timedelta(minutes=10),
        },
        "completely-wrong-signing-key-value-1234567890",
        algorithm="HS256",
    )
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {wrong_sig}"}).status_code == 401

    # Reject alg=none unsigned token
    b64 = lambda obj: base64.urlsafe_b64encode(json.dumps(obj).encode()).rstrip(b"=").decode()
    unsigned = f"{b64({'alg': 'none', 'typ': 'JWT'})}.{b64({'sub': str(uid), 'type': 'access', 'exp': 4102444800})}."
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {unsigned}"}).status_code == 401

    # Reject non-numeric sub claim
    bad_sub = create_access_token(subject="not-an-integer")
    assert client.get("/api/auth/me", headers={"Authorization": f"Bearer {bad_sub}"}).status_code == 401


# ---------------------------------------------------------------------------
# 3. SQL Injection Resistance, Malformed JSON & Error Leakage
# ---------------------------------------------------------------------------

def test_sql_injection_strings_and_malformed_requests_return_safe_responses(api_client):
    client, _ = api_client
    headers, _, _ = _register_and_login(client, "SQLi User", "sqli9b@finsight.demo")

    # Malicious SQLi payloads are stored literally or matched safely via parameterized queries
    sqli_name = "Acme'; DROP TABLE companies; --"
    created = client.post("/api/companies", headers=headers, json={"name": sqli_name, "industry": "IT"})
    assert created.status_code == 201
    assert created.json()["name"] == sqli_name

    # OR 1=1 search returns zero unrelated rows (not all companies)
    tautology = client.get("/api/companies", headers=headers, params={"search": "' OR '1'='1"})
    assert tautology.status_code == 200
    assert tautology.json() == []

    # Table still exists and holds our row
    all_rows = client.get("/api/companies", headers=headers)
    assert all_rows.status_code == 200 and len(all_rows.json()) == 1

    # Malformed JSON -> clean 422 (no 500, no Traceback)
    bad_json = client.post(
        "/api/companies",
        headers={**headers, "Content-Type": "application/json"},
        content="{not valid json",
    )
    assert bad_json.status_code == 422
    assert "Traceback" not in bad_json.text

    # Non-integer path ID -> clean 422
    bad_id = client.get("/api/companies/not-a-number", headers=headers)
    assert bad_id.status_code == 422
    assert "Traceback" not in bad_id.text


# ---------------------------------------------------------------------------
# 4. Cross-User Delete Cascade Isolation
# ---------------------------------------------------------------------------

def test_deleting_user_a_company_never_affects_user_b(api_client):
    client, _ = api_client
    headers_a, _, _ = _register_and_login(client, "Alice", "alice9b@finsight.demo")
    headers_b, _, _ = _register_and_login(client, "Bob", "bob9b@finsight.demo")

    ca = client.post("/api/companies", headers=headers_a, json={"name": "Alice Co", "industry": "IT"}).json()["id"]
    cb = client.post("/api/companies", headers=headers_b, json={"name": "Bob Co", "industry": "Pharma"}).json()["id"]

    fya = client.post(f"/api/companies/{ca}/financial-years", headers=headers_a, json={"fiscal_year": "FY 2025-26"}).json()["id"]
    fyb = client.post(f"/api/companies/{cb}/financial-years", headers=headers_b, json={"fiscal_year": "FY 2025-26"}).json()["id"]

    client.put(f"/api/companies/{ca}/financial-years/{fya}/income-statement", headers=headers_a, json={"revenue": "100.0000"})
    client.put(f"/api/companies/{cb}/financial-years/{fyb}/income-statement", headers=headers_b, json={"revenue": "250.0000"})

    client.post(f"/api/companies/{ca}/scenarios", headers=headers_a, json={"name": "A Scn", "base_fiscal_year": "FY 2025-26"})
    client.post(f"/api/companies/{cb}/scenarios", headers=headers_b, json={"name": "B Scn", "base_fiscal_year": "FY 2025-26"})

    # Delete Alice's company
    assert client.delete(f"/api/companies/{ca}", headers=headers_a).status_code == 204

    # Bob's company, FY, statement, and scenario remain 100% intact
    assert client.get(f"/api/companies/{cb}", headers=headers_b).status_code == 200
    assert client.get(f"/api/companies/{cb}/financial-years/{fyb}", headers=headers_b).status_code == 200
    assert client.get(f"/api/companies/{cb}/financial-years/{fyb}/income-statement", headers=headers_b).json()["revenue"] == "250.0000"
    assert len(client.get(f"/api/companies/{cb}/scenarios", headers=headers_b).json()) == 1
