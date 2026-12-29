"""FastAPI app startup, root, docs, and health endpoint tests."""

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_root_endpoint():
    res = client.get("/")
    assert res.status_code == 200
    body = res.json()
    assert body["name"] == "FinSight API"
    assert body["docs_url"] == "/docs"
    assert body["health_url"] == "/api/health"


def test_swagger_docs_available():
    res = client.get("/docs")
    assert res.status_code == 200
    assert "Swagger UI" in res.text


def test_health_endpoint_structure():
    res = client.get("/api/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] in {"ok", "degraded"}
    assert "database_connected" in body
    assert "database_dialect" in body
    assert "timestamp" in body


def test_cors_allows_vite_origin():
    res = client.options(
        "/api/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert res.status_code == 200
    assert res.headers.get("access-control-allow-origin") == "http://localhost:5173"
