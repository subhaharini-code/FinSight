"""Phase 8B.2 — Company Management API tests with strict multi-user ownership isolation."""

STRONG_PWD = "StrongPass@2026"


def _auth_headers(client, name: str, email: str):
    reg = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": STRONG_PWD},
    )
    assert reg.status_code == 201
    login = client.post(
        "/api/auth/login",
        json={"email": email, "password": STRONG_PWD},
    )
    assert login.status_code == 200
    token = login.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}, reg.json()["id"]


def test_companies_require_authentication(api_client):
    client, _ = api_client
    assert client.get("/api/companies").status_code == 401
    assert client.post("/api/companies", json={"name": "NoAuth Co", "industry": "IT"}).status_code == 401
    assert client.get("/api/companies/1").status_code == 401
    assert client.put("/api/companies/1", json={"name": "X"}).status_code == 401
    assert client.delete("/api/companies/1").status_code == 401


def test_company_crud_lifecycle(api_client):
    client, _ = api_client
    headers, user_id = _auth_headers(client, "User A", "a@finsight.demo")

    # Create
    create_res = client.post(
        "/api/companies",
        headers=headers,
        json={
            "name": "Aurum Precision Industries Ltd.",
            "industry": "Industrial Manufacturing",
            "description": "Precision CNC tooling.",
            "location": "Pune, Maharashtra",
            "incorporation_year": 1998,
            "website": "aurumprecision.demo",
            "ticker": "aurum",
        },
    )
    assert create_res.status_code == 201
    company = create_res.json()
    assert company["owner_user_id"] == user_id
    assert company["ticker"] == "AURUM"
    assert company["website"] == "https://aurumprecision.demo"
    cid = company["id"]

    # Duplicate name for same user -> 409
    dup_res = client.post(
        "/api/companies",
        headers=headers,
        json={"name": "aurum precision industries ltd.", "industry": "Manufacturing"},
    )
    assert dup_res.status_code == 409

    # Reject client-supplied owner_user_id (extra="forbid")
    spoof_res = client.post(
        "/api/companies",
        headers=headers,
        json={"name": "Spoof Co", "industry": "IT", "owner_user_id": 999},
    )
    assert spoof_res.status_code == 422

    # List & filter
    list_res = client.get("/api/companies", headers=headers)
    assert list_res.status_code == 200
    assert len(list_res.json()) == 1
    assert len(client.get("/api/companies?search=aurum", headers=headers).json()) == 1
    assert len(client.get("/api/companies?industry=Pharma", headers=headers).json()) == 0

    # Retrieve
    get_res = client.get(f"/api/companies/{cid}", headers=headers)
    assert get_res.status_code == 200
    assert get_res.json()["id"] == cid

    # Update
    upd_res = client.put(
        f"/api/companies/{cid}",
        headers=headers,
        json={"location": "Mumbai, Maharashtra", "industry": "Precision Engineering"},
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["location"] == "Mumbai, Maharashtra"
    assert upd_res.json()["name"] == "Aurum Precision Industries Ltd."

    # Delete
    del_res = client.delete(f"/api/companies/{cid}", headers=headers)
    assert del_res.status_code == 204
    assert client.get(f"/api/companies/{cid}", headers=headers).status_code == 404


def test_multi_user_ownership_isolation(api_client):
    client, _ = api_client
    headers_a, user_a_id = _auth_headers(client, "User A", "owner-a@finsight.demo")
    headers_b, user_b_id = _auth_headers(client, "User B", "owner-b@finsight.demo")

    # User B creates a company
    b_res = client.post(
        "/api/companies",
        headers=headers_b,
        json={"name": "Beta Confidential Corp", "industry": "Healthcare Devices"},
    )
    assert b_res.status_code == 201
    b_company_id = b_res.json()["id"]
    assert b_res.json()["owner_user_id"] == user_b_id

    # User A cannot see it in list
    a_list = client.get("/api/companies", headers=headers_a)
    assert a_list.status_code == 200
    assert a_list.json() == []

    # User A cannot GET, PUT, or DELETE User B's company (404 avoids ID enumeration)
    assert client.get(f"/api/companies/{b_company_id}", headers=headers_a).status_code == 404
    assert (
        client.put(
            f"/api/companies/{b_company_id}",
            headers=headers_a,
            json={"name": "Hijacked Name"},
        ).status_code
        == 404
    )
    assert client.delete(f"/api/companies/{b_company_id}", headers=headers_a).status_code == 404

    # User B's company remains completely intact
    still_there = client.get(f"/api/companies/{b_company_id}", headers=headers_b)
    assert still_there.status_code == 200
    assert still_there.json()["name"] == "Beta Confidential Corp"
    assert still_there.json()["owner_user_id"] == user_b_id
    assert user_a_id != user_b_id
