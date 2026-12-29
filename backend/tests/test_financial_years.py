"""Phase 8B.3 — Financial Year Management API tests with strict ownership isolation."""

from decimal import Decimal

import pytest

from app.models import BalanceSheet, CashFlowStatement, IncomeStatement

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


def _create_company(client, headers, name: str, industry: str = "Industrial Manufacturing"):
    res = client.post(
        "/api/companies",
        headers=headers,
        json={"name": name, "industry": industry},
    )
    assert res.status_code == 201
    return res.json()["id"]


def test_financial_years_require_authentication(api_client):
    client, _ = api_client
    base = "/api/companies/1/financial-years"
    assert client.post(base, json={"fiscal_year": "FY 2025-26"}).status_code == 401
    assert client.get(base).status_code == 401
    assert client.get(f"{base}/1").status_code == 401
    assert client.put(f"{base}/1", json={"currency": "USD"}).status_code == 401
    assert client.delete(f"{base}/1").status_code == 401


def test_create_financial_year_and_normalization(api_client):
    client, _ = api_client
    headers, _ = _auth_headers(client, "Analyst One", "fy1@finsight.demo")
    cid = _create_company(client, headers, "Aurum Precision Ltd.")

    res = client.post(
        f"/api/companies/{cid}/financial-years",
        headers=headers,
        json={
            "fiscal_year": "fy 2025–2026",
            "start_date": "2025-04-01",
            "end_date": "2026-03-31",
            "currency": "inr_cr",
        },
    )
    assert res.status_code == 201
    data = res.json()
    assert data["company_id"] == cid
    assert data["fiscal_year"] == "FY 2025-26"
    assert data["start_date"] == "2025-04-01"
    assert data["end_date"] == "2026-03-31"
    assert data["currency"] == "INR_CR"
    assert "created_at" in data

    # Optional dates omitted + single-year format + default currency
    res2 = client.post(
        f"/api/companies/{cid}/financial-years",
        headers=headers,
        json={"fiscal_year": "2024"},
    )
    assert res2.status_code == 201
    assert res2.json()["fiscal_year"] == "FY 2024"
    assert res2.json()["start_date"] is None
    assert res2.json()["end_date"] is None
    assert res2.json()["currency"] == "INR_CR"

    # Century rollover range allowed
    res3 = client.post(
        f"/api/companies/{cid}/financial-years",
        headers=headers,
        json={"fiscal_year": "FY 1999-00"},
    )
    assert res3.status_code == 201
    assert res3.json()["fiscal_year"] == "FY 1999-00"


def test_duplicate_fiscal_year_per_company_and_cross_company_allowed(api_client):
    client, _ = api_client
    headers, _ = _auth_headers(client, "Analyst Dup", "fydup@finsight.demo")
    c1 = _create_company(client, headers, "Alpha Corp")
    c2 = _create_company(client, headers, "Beta Corp")

    assert (
        client.post(
            f"/api/companies/{c1}/financial-years",
            headers=headers,
            json={"fiscal_year": "FY 2025-26"},
        ).status_code
        == 201
    )

    # Equivalent variants on same company must return 409 Conflict
    for variant in ("FY 2025-26", "FY 2025–26", "fy2025-2026", "2025-26"):
        dup = client.post(
            f"/api/companies/{c1}/financial-years",
            headers=headers,
            json={"fiscal_year": variant},
        )
        assert dup.status_code == 409, f"Expected 409 for duplicate variant {variant!r}"

    # Same fiscal year on a DIFFERENT company must succeed
    assert (
        client.post(
            f"/api/companies/{c2}/financial-years",
            headers=headers,
            json={"fiscal_year": "FY 2025-26"},
        ).status_code
        == 201
    )


@pytest.mark.parametrize(
    "payload",
    [
        {"fiscal_year": "FY 2025-26", "start_date": "2026-03-31", "end_date": "2025-04-01"},
        {"fiscal_year": "FY 2025-26", "start_date": "2025-04-01", "end_date": "2025-04-01"},
        {"fiscal_year": "FY 2025-26", "start_date": "2025-04-01"},
        {"fiscal_year": "FY 2025-26", "end_date": "2026-03-31"},
    ],
)
def test_reject_invalid_date_ranges_on_create(api_client, payload):
    client, _ = api_client
    headers, _ = _auth_headers(client, "Analyst Dates", "fydates@finsight.demo")
    cid = _create_company(client, headers, "Chronos Ltd.")

    res = client.post(f"/api/companies/{cid}/financial-years", headers=headers, json=payload)
    assert res.status_code == 422


@pytest.mark.parametrize(
    "payload",
    [
        {"fiscal_year": ""},
        {"fiscal_year": "abc-xyz"},
        {"fiscal_year": "FY 2025-28"},
        {"fiscal_year": "FY 2025-23"},
        {"fiscal_year": "FY 1800-01"},
        {"fiscal_year": "FY 2025-26", "currency": "123$"},
        {"fiscal_year": "FY 2025-26", "company_id": 999},
        {"fiscal_year": "FY 2025-26", "owner_user_id": 999},
        {"currency": "INR_CR"},  # missing required fiscal_year
    ],
)
def test_reject_invalid_inputs_on_create(api_client, payload):
    client, _ = api_client
    headers, _ = _auth_headers(client, "Analyst Input", "fyinvalid@finsight.demo")
    cid = _create_company(client, headers, "Validator Ltd.")

    res = client.post(f"/api/companies/{cid}/financial-years", headers=headers, json=payload)
    assert res.status_code == 422


def test_list_get_and_cross_company_isolation(api_client):
    client, _ = api_client
    headers, _ = _auth_headers(client, "Analyst Read", "fyread@finsight.demo")
    c1 = _create_company(client, headers, "First Co")
    c2 = _create_company(client, headers, "Second Co")

    assert client.get(f"/api/companies/{c1}/financial-years", headers=headers).json() == []
    assert client.get("/api/companies/9999/financial-years", headers=headers).status_code == 404

    fy_25 = client.post(
        f"/api/companies/{c1}/financial-years",
        headers=headers,
        json={"fiscal_year": "FY 2025-26"},
    ).json()
    client.post(
        f"/api/companies/{c1}/financial-years",
        headers=headers,
        json={"fiscal_year": "FY 2023-24"},
    )
    client.post(
        f"/api/companies/{c1}/financial-years",
        headers=headers,
        json={"fiscal_year": "FY 2024-25"},
    )

    listed = client.get(f"/api/companies/{c1}/financial-years", headers=headers)
    assert listed.status_code == 200
    assert [row["fiscal_year"] for row in listed.json()] == [
        "FY 2023-24",
        "FY 2024-25",
        "FY 2025-26",
    ]

    # Retrieve single
    single = client.get(f"/api/companies/{c1}/financial-years/{fy_25['id']}", headers=headers)
    assert single.status_code == 200
    assert single.json()["id"] == fy_25["id"]

    # Nonexistent FY -> 404
    assert client.get(f"/api/companies/{c1}/financial-years/9999", headers=headers).status_code == 404

    # Valid FY ID requested via a DIFFERENT company ID -> 404
    assert (
        client.get(f"/api/companies/{c2}/financial-years/{fy_25['id']}", headers=headers).status_code
        == 404
    )


def test_update_financial_year_and_validation(api_client):
    client, _ = api_client
    headers, _ = _auth_headers(client, "Analyst Upd", "fyupd@finsight.demo")
    cid = _create_company(client, headers, "Mercury Ltd.")

    fy1 = client.post(
        f"/api/companies/{cid}/financial-years",
        headers=headers,
        json={
            "fiscal_year": "FY 2024-25",
            "start_date": "2024-04-01",
            "end_date": "2025-03-31",
            "currency": "INR_CR",
        },
    ).json()
    client.post(
        f"/api/companies/{cid}/financial-years",
        headers=headers,
        json={"fiscal_year": "FY 2025-26"},
    )

    # Valid update
    upd = client.put(
        f"/api/companies/{cid}/financial-years/{fy1['id']}",
        headers=headers,
        json={"currency": "usd_m", "end_date": "2025-03-30"},
    )
    assert upd.status_code == 200
    assert upd.json()["currency"] == "USD_M"
    assert upd.json()["start_date"] == "2024-04-01"
    assert upd.json()["end_date"] == "2025-03-30"

    # Merged date invalid (new end_date <= existing start_date) -> 422
    assert (
        client.put(
            f"/api/companies/{cid}/financial-years/{fy1['id']}",
            headers=headers,
            json={"end_date": "2024-03-31"},
        ).status_code
        == 422
    )

    # Partial nulling of date pair -> 422
    assert (
        client.put(
            f"/api/companies/{cid}/financial-years/{fy1['id']}",
            headers=headers,
            json={"start_date": None},
        ).status_code
        == 422
    )

    # Explicit nulling of BOTH dates -> allowed
    cleared = client.put(
        f"/api/companies/{cid}/financial-years/{fy1['id']}",
        headers=headers,
        json={"start_date": None, "end_date": None},
    )
    assert cleared.status_code == 200
    assert cleared.json()["start_date"] is None
    assert cleared.json()["end_date"] is None

    # Rename to duplicate existing FY -> 409
    assert (
        client.put(
            f"/api/companies/{cid}/financial-years/{fy1['id']}",
            headers=headers,
            json={"fiscal_year": "FY 2025-26"},
        ).status_code
        == 409
    )

    # Cannot null non-nullable columns
    assert (
        client.put(
            f"/api/companies/{cid}/financial-years/{fy1['id']}",
            headers=headers,
            json={"fiscal_year": None},
        ).status_code
        == 422
    )
    assert (
        client.put(
            f"/api/companies/{cid}/financial-years/{fy1['id']}",
            headers=headers,
            json={"currency": None},
        ).status_code
        == 422
    )

    # Extra forbidden field -> 422
    assert (
        client.put(
            f"/api/companies/{cid}/financial-years/{fy1['id']}",
            headers=headers,
            json={"company_id": 999},
        ).status_code
        == 422
    )


def test_delete_financial_year_and_cascade(api_client):
    client, SessionLocal = api_client
    headers, _ = _auth_headers(client, "Analyst Del", "fydel@finsight.demo")
    cid = _create_company(client, headers, "Cascade Tech Ltd.")

    fy = client.post(
        f"/api/companies/{cid}/financial-years",
        headers=headers,
        json={"fiscal_year": "FY 2025-26"},
    ).json()
    fy_id = fy["id"]

    # Attach linked statements directly to confirm cascade delete preserves existing behavior
    db = SessionLocal()
    db.add(IncomeStatement(financial_year_id=fy_id, revenue=Decimal("100.0000")))
    db.add(BalanceSheet(financial_year_id=fy_id, cash_and_equivalents=Decimal("25.0000")))
    db.add(CashFlowStatement(financial_year_id=fy_id, opening_cash=Decimal("10.0000")))
    db.commit()
    db.close()

    assert client.delete(f"/api/companies/{cid}/financial-years/9999", headers=headers).status_code == 404
    assert client.delete(f"/api/companies/{cid}/financial-years/{fy_id}", headers=headers).status_code == 204
    assert client.get(f"/api/companies/{cid}/financial-years/{fy_id}", headers=headers).status_code == 404

    db = SessionLocal()
    assert db.query(IncomeStatement).filter_by(financial_year_id=fy_id).count() == 0
    assert db.query(BalanceSheet).filter_by(financial_year_id=fy_id).count() == 0
    assert db.query(CashFlowStatement).filter_by(financial_year_id=fy_id).count() == 0
    db.close()


def test_multi_user_financial_year_ownership_isolation(api_client):
    client, _ = api_client
    headers_a, _ = _auth_headers(client, "User A", "fya@finsight.demo")
    headers_b, _ = _auth_headers(client, "User B", "fyb@finsight.demo")

    b_company_id = _create_company(client, headers_b, "User B Private Corp")
    b_fy = client.post(
        f"/api/companies/{b_company_id}/financial-years",
        headers=headers_b,
        json={
            "fiscal_year": "FY 2025-26",
            "start_date": "2025-04-01",
            "end_date": "2026-03-31",
        },
    )
    assert b_fy.status_code == 201
    b_fy_id = b_fy.json()["id"]

    # User A cannot create, list, get, update, or delete on User B's company/financial year
    assert (
        client.post(
            f"/api/companies/{b_company_id}/financial-years",
            headers=headers_a,
            json={"fiscal_year": "FY 2024-25"},
        ).status_code
        == 404
    )
    assert (
        client.get(f"/api/companies/{b_company_id}/financial-years", headers=headers_a).status_code
        == 404
    )
    assert (
        client.get(
            f"/api/companies/{b_company_id}/financial-years/{b_fy_id}", headers=headers_a
        ).status_code
        == 404
    )
    assert (
        client.put(
            f"/api/companies/{b_company_id}/financial-years/{b_fy_id}",
            headers=headers_a,
            json={"currency": "EUR"},
        ).status_code
        == 404
    )
    assert (
        client.delete(
            f"/api/companies/{b_company_id}/financial-years/{b_fy_id}", headers=headers_a
        ).status_code
        == 404
    )

    # Confirm User B's record is completely untouched
    still_there = client.get(
        f"/api/companies/{b_company_id}/financial-years/{b_fy_id}", headers=headers_b
    )
    assert still_there.status_code == 200
    assert still_there.json()["currency"] == "INR_CR"
    assert still_there.json()["fiscal_year"] == "FY 2025-26"
