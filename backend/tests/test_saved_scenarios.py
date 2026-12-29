"""Phase 8B.5 — Saved Scenario API tests (validation, JSON merging, isolation)."""

from datetime import timedelta

import pytest

from app.core.security import create_access_token
from app.models.workspace import SavedScenario

STRONG_PWD = "StrongPass@2026"

OPTIMISTIC_ASSUMPTIONS = {
    "revenueGrowthPct": 12,
    "cogsShiftPct": -3,
    "opexShiftPct": -2,
    "financeCostShiftPct": -10,
    "debtChangePct": -10,
    "currentAssetsChangePct": 8,
    "currentLiabilitiesChangePct": -4,
    "capexChangePct": 10,
}


def _auth_and_company(client, name: str, email: str, company_name: str):
    reg = client.post("/api/auth/register", json={"name": name, "email": email, "password": STRONG_PWD})
    assert reg.status_code == 201
    user_id = reg.json()["id"]
    token = client.post("/api/auth/login", json={"email": email, "password": STRONG_PWD}).json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}
    cid = client.post("/api/companies", headers=headers, json={"name": company_name, "industry": "Manufacturing"}).json()["id"]
    return headers, user_id, cid


# ---------------------------------------------------------------------------
# 1. Authentication
# ---------------------------------------------------------------------------

def test_scenarios_require_valid_jwt(api_client):
    client, _ = api_client
    headers, user_id, cid = _auth_and_company(client, "Auth User", "scnauth@finsight.demo", "Auth Co")
    base = f"/api/companies/{cid}/scenarios"

    # Unauthenticated -> 401 on all 5 endpoints
    assert client.post(base, json={"name": "NoAuth", "base_fiscal_year": "FY 2025-26"}).status_code == 401
    assert client.get(base).status_code == 401
    assert client.get(f"{base}/1").status_code == 401
    assert client.put(f"{base}/1", json={"name": "X"}).status_code == 401
    assert client.delete(f"{base}/1").status_code == 401

    # Invalid JWT -> 401
    bad_headers = {"Authorization": "Bearer not.a.valid.jwt"}
    assert client.get(base, headers=bad_headers).status_code == 401

    # Expired JWT -> 401
    expired = create_access_token(subject=str(user_id), expires_delta=timedelta(minutes=-5))
    exp_headers = {"Authorization": f"Bearer {expired}"}
    assert client.get(base, headers=exp_headers).status_code == 401
    assert client.post(base, headers=exp_headers, json={"name": "Exp", "base_fiscal_year": "FY 2025-26"}).status_code == 401

    # Valid JWT works
    assert client.get(base, headers=headers).status_code == 200


# ---------------------------------------------------------------------------
# 2. Creation & Validation (incl. zero preservation, NaN/Infinity rejection)
# ---------------------------------------------------------------------------

def test_create_scenario_and_preserve_zero_values(api_client):
    client, _ = api_client
    headers, user_id, cid = _auth_and_company(client, "Creator", "scncreate@finsight.demo", "Aurum Precision")
    base = f"/api/companies/{cid}/scenarios"

    res = client.post(
        base,
        headers=headers,
        json={
            "name": "Optimistic FY26 Expansion",
            "base_fiscal_year": "fy 2025–2026",
            "assumptions_json": OPTIMISTIC_ASSUMPTIONS,
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["owner_user_id"] == user_id
    assert data["company_id"] == cid
    assert data["base_fiscal_year"] == "FY 2025-26"
    assert data["name"] == "Optimistic FY26 Expansion"
    assert data["assumptions_json"]["revenueGrowthPct"] == 12.0
    assert data["assumptions_json"]["cogsShiftPct"] == -3.0

    # Zero values explicitly preserved alongside omitted defaults
    zero_res = client.post(
        base,
        headers=headers,
        json={
            "name": "Base Flat Case",
            "base_fiscal_year": "FY 2025-26",
            "assumptions_json": {
                "revenueGrowthPct": 0,
                "debtChangePct": 0.0,
            },
        },
    )
    assert zero_res.status_code == 201
    assump = zero_res.json()["assumptions_json"]
    assert len(assump) == 8
    assert assump["revenueGrowthPct"] == 0.0
    assert assump["debtChangePct"] == 0.0
    assert all(v == 0.0 for v in assump.values())


@pytest.mark.parametrize(
    "payload",
    [
        {"name": "", "base_fiscal_year": "FY 2025-26"},
        {"name": "x" * 141, "base_fiscal_year": "FY 2025-26"},
        {"name": "Bad FY", "base_fiscal_year": "INVALID"},
        {"name": "Spoof Owner", "base_fiscal_year": "FY 2025-26", "owner_user_id": 999},
        {"name": "Spoof Co", "base_fiscal_year": "FY 2025-26", "company_id": 999},
        {"name": "Unknown Key", "base_fiscal_year": "FY 2025-26", "assumptions_json": {"mysteryPct": 10}},
        {"name": "Null Value", "base_fiscal_year": "FY 2025-26", "assumptions_json": {"revenueGrowthPct": None}},
        {"name": "Bool Value", "base_fiscal_year": "FY 2025-26", "assumptions_json": {"revenueGrowthPct": True}},
        {"name": "Text Value", "base_fiscal_year": "FY 2025-26", "assumptions_json": {"revenueGrowthPct": "abc"}},
        {"name": "Too Low", "base_fiscal_year": "FY 2025-26", "assumptions_json": {"revenueGrowthPct": -101}},
        {"name": "Too High", "base_fiscal_year": "FY 2025-26", "assumptions_json": {"capexChangePct": 501}},
        {"name": "Str NaN", "base_fiscal_year": "FY 2025-26", "assumptions_json": {"revenueGrowthPct": "NaN"}},
        {"name": "Str Inf", "base_fiscal_year": "FY 2025-26", "assumptions_json": {"revenueGrowthPct": "Infinity"}},
        {"name": "Str -Inf", "base_fiscal_year": "FY 2025-26", "assumptions_json": {"revenueGrowthPct": "-Infinity"}},
    ],
)
def test_create_scenario_rejects_invalid_payloads(api_client, payload):
    client, _ = api_client
    headers, _, cid = _auth_and_company(client, "Validator", "scnval@finsight.demo", "Val Co")
    res = client.post(f"/api/companies/{cid}/scenarios", headers=headers, json=payload)
    assert res.status_code == 422


@pytest.mark.parametrize("token", ["NaN", "Infinity", "-Infinity"])
def test_create_scenario_rejects_raw_json_nan_and_infinity(api_client, token):
    client, _ = api_client
    headers, _, cid = _auth_and_company(client, "Nan User", "scnnan@finsight.demo", "Nan Co")
    raw = (
        '{"name": "Bad Float", "base_fiscal_year": "FY 2025-26", '
        f'"assumptions_json": {{"revenueGrowthPct": {token}}}}}'
    )
    res = client.post(
        f"/api/companies/{cid}/scenarios",
        headers={**headers, "Content-Type": "application/json"},
        content=raw,
    )
    assert res.status_code == 422


# ---------------------------------------------------------------------------
# 3. Retrieval, Pagination, Cross-Company Isolation
# ---------------------------------------------------------------------------

def test_list_get_pagination_and_cross_company_isolation(api_client):
    client, _ = api_client
    headers, _, c1 = _auth_and_company(client, "Reader", "scnread@finsight.demo", "Company One")
    c2 = client.post("/api/companies", headers=headers, json={"name": "Company Two", "industry": "IT"}).json()["id"]

    # Empty collection
    empty = client.get(f"/api/companies/{c1}/scenarios", headers=headers)
    assert empty.status_code == 200
    assert empty.json() == []

    # Create 3 scenarios across 2 fiscal years
    s1 = client.post(
        f"/api/companies/{c1}/scenarios",
        headers=headers,
        json={"name": "Scenario 1", "base_fiscal_year": "FY 2024-25", "assumptions_json": {"revenueGrowthPct": 5}},
    ).json()
    client.post(
        f"/api/companies/{c1}/scenarios",
        headers=headers,
        json={"name": "Scenario 2", "base_fiscal_year": "FY 2025-26", "assumptions_json": {"revenueGrowthPct": 10}},
    )
    client.post(
        f"/api/companies/{c1}/scenarios",
        headers=headers,
        json={"name": "Scenario 3", "base_fiscal_year": "FY 2025-26", "assumptions_json": {"revenueGrowthPct": 15}},
    )

    # Full list & pagination
    all_rows = client.get(f"/api/companies/{c1}/scenarios", headers=headers).json()
    assert len(all_rows) == 3
    page = client.get(f"/api/companies/{c1}/scenarios?limit=2&offset=1", headers=headers).json()
    assert len(page) == 2

    # Filter by base_fiscal_year (supports en-dash variant)
    filtered = client.get(f"/api/companies/{c1}/scenarios?base_fiscal_year=FY%202025%E2%80%9326", headers=headers)
    assert filtered.status_code == 200
    assert len(filtered.json()) == 2

    # Retrieve single
    assert client.get(f"/api/companies/{c1}/scenarios/{s1['id']}", headers=headers).json()["name"] == "Scenario 1"

    # Nonexistent -> 404
    assert client.get(f"/api/companies/{c1}/scenarios/9999", headers=headers).status_code == 404

    # Accessing valid scenario ID through DIFFERENT owned company -> 404
    assert client.get(f"/api/companies/{c2}/scenarios/{s1['id']}", headers=headers).status_code == 404
    assert client.put(f"/api/companies/{c2}/scenarios/{s1['id']}", headers=headers, json={"name": "Wrong"}).status_code == 404
    assert client.delete(f"/api/companies/{c2}/scenarios/{s1['id']}", headers=headers).status_code == 404


# ---------------------------------------------------------------------------
# 4. Partial Update Semantics & Deletion
# ---------------------------------------------------------------------------

def test_partial_update_and_delete(api_client):
    client, SessionLocal = api_client
    headers, _, cid = _auth_and_company(client, "Updater", "scnupd@finsight.demo", "Upd Co")
    base = f"/api/companies/{cid}/scenarios"

    created = client.post(
        base,
        headers=headers,
        json={
            "name": "Initial Case",
            "base_fiscal_year": "FY 2025-26",
            "assumptions_json": OPTIMISTIC_ASSUMPTIONS,
        },
    ).json()
    sid = created["id"]

    # Rename only -> preserves FY and ALL 8 assumptions
    renamed = client.put(f"{base}/{sid}", headers=headers, json={"name": "Renamed Case"})
    assert renamed.status_code == 200
    assert renamed.json()["name"] == "Renamed Case"
    assert renamed.json()["base_fiscal_year"] == "FY 2025-26"
    assert renamed.json()["assumptions_json"]["revenueGrowthPct"] == 12.0
    assert renamed.json()["assumptions_json"]["cogsShiftPct"] == -3.0

    # Partial assumption update -> merges cleanly without wiping untouched keys
    patched = client.put(
        f"{base}/{sid}",
        headers=headers,
        json={"assumptions_json": {"revenueGrowthPct": 0, "debtChangePct": -20}},
    )
    assert patched.status_code == 200
    merged = patched.json()["assumptions_json"]
    assert merged["revenueGrowthPct"] == 0.0  # explicit zero preserved!
    assert merged["debtChangePct"] == -20.0
    assert merged["cogsShiftPct"] == -3.0  # untouched key preserved!
    assert merged["capexChangePct"] == 10.0  # untouched key preserved!

    # Reject ownership spoofing, null required fields, invalid assumptions
    assert client.put(f"{base}/{sid}", headers=headers, json={"owner_user_id": 999}).status_code == 422
    assert client.put(f"{base}/{sid}", headers=headers, json={"company_id": 999}).status_code == 422
    assert client.put(f"{base}/{sid}", headers=headers, json={"name": None}).status_code == 422
    assert client.put(f"{base}/{sid}", headers=headers, json={"base_fiscal_year": None}).status_code == 422
    assert client.put(f"{base}/{sid}", headers=headers, json={"assumptions_json": None}).status_code == 422
    assert client.put(f"{base}/{sid}", headers=headers, json={"assumptions_json": {"revenueGrowthPct": 999}}).status_code == 422

    # Delete & confirm gone
    assert client.delete(f"{base}/9999", headers=headers).status_code == 404
    assert client.delete(f"{base}/{sid}", headers=headers).status_code == 204
    assert client.get(f"{base}/{sid}", headers=headers).status_code == 404

    db = SessionLocal()
    assert db.query(SavedScenario).filter_by(id=sid).count() == 0
    db.close()


# ---------------------------------------------------------------------------
# 5. Multi-User Ownership Isolation
# ---------------------------------------------------------------------------

def test_multi_user_saved_scenario_isolation(api_client):
    client, _ = api_client
    headers_a, _, _ = _auth_and_company(client, "User A", "scna@finsight.demo", "Company A")
    headers_b, _, cid_b = _auth_and_company(client, "User B", "scnb@finsight.demo", "Company B")

    b_base = f"/api/companies/{cid_b}/scenarios"
    b_scn = client.post(
        b_base,
        headers=headers_b,
        json={"name": "Private B Scenario", "base_fiscal_year": "FY 2025-26", "assumptions_json": {"revenueGrowthPct": 9}},
    ).json()
    sid_b = b_scn["id"]

    # User A cannot create, list, get, update, or delete User B's scenarios
    assert client.post(b_base, headers=headers_a, json={"name": "Hijack", "base_fiscal_year": "FY 2025-26"}).status_code == 404
    assert client.get(b_base, headers=headers_a).status_code == 404
    assert client.get(f"{b_base}/{sid_b}", headers=headers_a).status_code == 404
    assert client.put(f"{b_base}/{sid_b}", headers=headers_a, json={"name": "Hijacked"}).status_code == 404
    assert client.delete(f"{b_base}/{sid_b}", headers=headers_a).status_code == 404

    # User B's record remains completely intact
    check = client.get(f"{b_base}/{sid_b}", headers=headers_b)
    assert check.status_code == 200
    assert check.json()["name"] == "Private B Scenario"
    assert check.json()["assumptions_json"]["revenueGrowthPct"] == 9.0
