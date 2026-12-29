"""Phase 8B.1 — Authentication API tests (register, login, /me, JWT security)."""

from datetime import timedelta

from app.core.security import create_access_token, verify_password
from app.models.user import User

STRONG_PWD = "StrongPass@2026"


def test_register_success_and_password_is_hashed(api_client):
    client, SessionLocal = api_client
    res = client.post(
        "/api/auth/register",
        json={"name": "Ananya Deshmukh", "email": "Ananya@FinSight.demo", "password": STRONG_PWD},
    )
    assert res.status_code == 201
    body = res.json()
    assert body["email"] == "ananya@finsight.demo"
    assert "password" not in body
    assert "hashed_password" not in body

    with SessionLocal() as db:
        row = db.query(User).filter(User.email == "ananya@finsight.demo").first()
        assert row is not None
        assert row.hashed_password != STRONG_PWD
        assert verify_password(STRONG_PWD, row.hashed_password) is True


def test_register_duplicate_email_rejected(api_client):
    client, _ = api_client
    payload = {"name": "User One", "email": "dup@finsight.demo", "password": STRONG_PWD}
    assert client.post("/api/auth/register", json=payload).status_code == 201
    dup = client.post("/api/auth/register", json={"name": "User Two", "email": "DUP@finsight.demo", "password": STRONG_PWD})
    assert dup.status_code == 409


def test_register_weak_password_rejected(api_client):
    client, _ = api_client
    res = client.post(
        "/api/auth/register",
        json={"name": "Weak", "email": "weak@finsight.demo", "password": "password"},
    )
    assert res.status_code == 422


def test_login_success_and_me_endpoint(api_client):
    client, _ = api_client
    client.post(
        "/api/auth/register",
        json={"name": "Rohan Kulkarni", "email": "rohan@finsight.demo", "password": STRONG_PWD},
    )
    login_res = client.post(
        "/api/auth/login",
        json={"email": "rohan@finsight.demo", "password": STRONG_PWD},
    )
    assert login_res.status_code == 200
    data = login_res.json()
    assert data["token_type"] == "bearer"
    assert data["expires_in"] > 0
    assert data["user"]["email"] == "rohan@finsight.demo"
    assert "hashed_password" not in data["user"]

    me_res = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {data['access_token']}"},
    )
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "rohan@finsight.demo"


def test_login_wrong_password_rejected(api_client):
    client, _ = api_client
    client.post(
        "/api/auth/register",
        json={"name": "Meera Iyer", "email": "meera@finsight.demo", "password": STRONG_PWD},
    )
    res = client.post(
        "/api/auth/login",
        json={"email": "meera@finsight.demo", "password": "WrongPassword@1"},
    )
    assert res.status_code == 401


def test_me_unauthenticated_rejected(api_client):
    client, _ = api_client
    assert client.get("/api/auth/me").status_code == 401


def test_me_invalid_jwt_rejected(api_client):
    client, _ = api_client
    res = client.get("/api/auth/me", headers={"Authorization": "Bearer not.a.valid.jwt"})
    assert res.status_code == 401


def test_me_expired_jwt_rejected(api_client):
    client, _ = api_client
    reg = client.post(
        "/api/auth/register",
        json={"name": "Expired User", "email": "exp@finsight.demo", "password": STRONG_PWD},
    )
    user_id = reg.json()["id"]
    expired_token = create_access_token(
        subject=str(user_id),
        expires_delta=timedelta(seconds=-10),
    )
    res = client.get("/api/auth/me", headers={"Authorization": f"Bearer {expired_token}"})
    assert res.status_code == 401
    assert "expired" in res.json()["detail"].lower()
