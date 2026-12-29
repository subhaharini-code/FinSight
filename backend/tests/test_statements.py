"""Phase 8B.4 — Three Financial Statement API tests (Decimal math, reconciliation, isolation)."""

from decimal import Decimal

import pytest

from app.models import BalanceSheet, CashFlowStatement, IncomeStatement

STRONG_PWD = "StrongPass@2026"

AURUM_INCOME = {
    "revenue": "248.6000",
    "cogs": "125.8000",
    "other_operating_income": "6.8000",
    "operating_expenses": "76.4000",
    "depreciation_amortization": "8.3000",
    "finance_costs": "6.5000",
    "tax_expense": "2.2000",
}

AURUM_BALANCE = {
    "cash_and_equivalents": "28.9000",
    "accounts_receivable": "32.7000",
    "inventory": "28.4000",
    "other_current_assets": "0.0000",
    "property_plant_equipment": "112.6000",
    "other_non_current_assets": "15.2000",
    "accounts_payable": "13.8000",
    "short_term_debt": "20.6000",
    "other_current_liabilities": "5.5000",
    "long_term_debt": "48.1000",
    "other_non_current_liabilities": "0.0000",
    "share_capital": "25.0000",
    "retained_earnings": "86.8000",
    "other_equity": "18.0000",
}

AURUM_CASH_FLOW = {
    "pbt": "38.4000",
    "depreciation_amortization": "8.3000",
    "working_capital_changes": "-2.3000",
    "taxes_paid": "2.6000",
    "capex": "17.1000",
    "net_investments": "-3.5000",
    "other_investing": "0.8000",
    "borrowings_raised": "4.0000",
    "debt_repaid": "15.5000",
    "equity_issued": "0.0000",
    "dividends": "3.5000",
    "opening_cash": "21.9000",
    "closing_cash": "28.9000",
}


def _setup_user_company_fy(client, name: str, email: str, company_name: str, fy_label: str = "FY 2025-26"):
    reg = client.post("/api/auth/register", json={"name": name, "email": email, "password": STRONG_PWD})
    assert reg.status_code == 201
    tok = client.post("/api/auth/login", json={"email": email, "password": STRONG_PWD}).json()["access_token"]
    headers = {"Authorization": f"Bearer {tok}"}
    cid = client.post("/api/companies", headers=headers, json={"name": company_name, "industry": "Manufacturing"}).json()["id"]
    fy_id = client.post(
        f"/api/companies/{cid}/financial-years",
        headers=headers,
        json={"fiscal_year": fy_label, "start_date": "2025-04-01", "end_date": "2026-03-31", "currency": "INR_CR"},
    ).json()["id"]
    return headers, cid, fy_id


def _base(cid: int, fy_id: int) -> str:
    return f"/api/companies/{cid}/financial-years/{fy_id}"


# ---------------------------------------------------------------------------
# 1. Income Statement
# ---------------------------------------------------------------------------

def test_income_statement_crud_reconciliation_and_upsert_idempotency(api_client):
    client, SessionLocal = api_client
    headers, cid, fy_id = _setup_user_company_fy(client, "Inc User", "inc@finsight.demo", "Aurum Precision")
    url = f"{_base(cid, fy_id)}/income-statement"

    # Not found before creation
    assert client.get(url, headers=headers).status_code == 404
    assert client.delete(url, headers=headers).status_code == 404

    # Create (PUT upsert)
    res = client.put(url, headers=headers, json=AURUM_INCOME)
    assert res.status_code == 200
    data = res.json()
    assert data["computed"]["gross_profit"] == "122.8000"
    assert data["computed"]["ebitda"] == "53.2000"
    assert data["computed"]["ebit"] == "44.9000"
    assert data["computed"]["pbt"] == "38.4000"
    assert data["computed"]["pat"] == "36.2000"
    assert data["margins"]["net_margin_pct"] == "14.56"
    assert data["validation"]["status"] == "valid"
    assert data["validation"]["is_complete"] is True
    row_id = data["id"]

    # Retrieve
    got = client.get(url, headers=headers)
    assert got.status_code == 200
    assert got.json()["id"] == row_id

    # Update via PUT keeps same single row (no duplicate) & preserves untouched fields
    upd = client.put(url, headers=headers, json={"tax_expense": "-1.5000"})  # negative = tax credit
    assert upd.status_code == 200
    assert upd.json()["id"] == row_id
    assert upd.json()["revenue"] == "248.6000"
    assert upd.json()["computed"]["pat"] == "39.9000"  # 38.4 - (-1.5)

    db = SessionLocal()
    assert db.query(IncomeStatement).filter_by(financial_year_id=fy_id).count() == 1
    db.close()

    # Exact decimal precision (no binary float drift: 0.1001 + 0.2002 == 0.3003)
    prec = client.put(
        url,
        headers=headers,
        json={"revenue": "100.3003", "cogs": "50.1001", "other_operating_income": "0.2002", "operating_expenses": "0.0000"},
    )
    assert prec.status_code == 200
    assert prec.json()["computed"]["gross_profit"] == "50.2002"
    assert prec.json()["computed"]["ebitda"] == "50.4004"

    # Negative gross profit warning
    warn = client.put(url, headers=headers, json={"revenue": "10.0000", "cogs": "15.0000"})
    assert warn.status_code == 200
    assert warn.json()["computed"]["gross_profit"] == "-5.0000"
    assert warn.json()["validation"]["status"] == "warning"

    # Delete
    assert client.delete(url, headers=headers).status_code == 204
    assert client.get(url, headers=headers).status_code == 404


def test_income_statement_null_vs_zero_and_invalid_inputs(api_client):
    client, _ = api_client
    headers, cid, fy_id = _setup_user_company_fy(client, "Null User", "incnull@finsight.demo", "Null Co")
    url = f"{_base(cid, fy_id)}/income-statement"

    # Mix actual ZERO and missing (omitted/NULL)
    res = client.put(
        url,
        headers=headers,
        json={"revenue": "100.0000", "cogs": "0.0000", "other_operating_income": None},
    )
    assert res.status_code == 200
    body = res.json()
    assert Decimal(body["cogs"]) == Decimal("0.0000")
    assert body["other_operating_income"] is None
    assert body["computed"]["gross_profit"] == "100.0000"
    assert body["computed"]["ebitda"] is None  # NOT coerced to 0!
    assert body["validation"]["status"] == "warning"
    assert "Other Operating Income" in body["validation"]["missing_fields"]

    # Explicit null clears existing field back to NULL
    cleared = client.put(url, headers=headers, json={"cogs": None})
    assert cleared.status_code == 200
    assert cleared.json()["cogs"] is None
    assert cleared.json()["computed"]["gross_profit"] is None

    # Invalid numeric / negative / bool / precision / extra fields -> 422
    for bad in (
        {"revenue": "not-a-number"},
        {"revenue": "-10.00"},
        {"cogs": "-1.00"},
        {"finance_costs": "-5.00"},
        {"revenue": True},
        {"revenue": "10.12345"},  # > 4 decimal places
        {"financial_year_id": 999},  # extra forbidden
    ):
        assert client.put(url, headers=headers, json=bad).status_code == 422, f"Expected 422 for {bad}"


# ---------------------------------------------------------------------------
# 2. Balance Sheet
# ---------------------------------------------------------------------------

def test_balance_sheet_balanced_imbalanced_and_null_vs_zero(api_client):
    client, SessionLocal = api_client
    headers, cid, fy_id = _setup_user_company_fy(client, "BS User", "bs@finsight.demo", "Balance Co")
    url = f"{_base(cid, fy_id)}/balance-sheet"

    # Balanced Aurum FY 2025-26
    res = client.put(url, headers=headers, json=AURUM_BALANCE)
    assert res.status_code == 200
    data = res.json()
    assert data["computed"]["total_current_assets"] == "90.0000"
    assert data["computed"]["total_non_current_assets"] == "127.8000"
    assert data["computed"]["total_assets"] == "217.8000"
    assert data["computed"]["total_current_liabilities"] == "39.9000"
    assert data["computed"]["total_non_current_liabilities"] == "48.1000"
    assert data["computed"]["total_liabilities"] == "88.0000"
    assert data["computed"]["total_equity"] == "129.8000"
    assert data["computed"]["total_liabilities_and_equity"] == "217.8000"
    assert data["computed"]["total_debt"] == "68.7000"
    assert data["computed"]["balance_difference"] == "0.0000"
    assert data["computed"]["is_balanced"] is True
    assert data["validation"]["status"] == "valid"
    assert Decimal(data["other_current_assets"]) == Decimal("0.0000")

    # Imbalance must be flagged WITHOUT modifying user-entered cash
    unbal = client.put(url, headers=headers, json={"cash_and_equivalents": "38.9000"})
    assert unbal.status_code == 200
    ub = unbal.json()
    assert ub["cash_and_equivalents"] == "38.9000"  # untouched!
    assert ub["computed"]["balance_difference"] == "10.0000"
    assert ub["computed"]["is_balanced"] is False
    assert ub["validation"]["status"] == "error"
    assert ub["validation"]["is_complete"] is False

    # Negative retained earnings / other equity allowed; negative assets/share capital rejected
    assert client.put(url, headers=headers, json={"retained_earnings": "-12.5000", "other_equity": "-2.0000"}).status_code == 200
    assert client.put(url, headers=headers, json={"cash_and_equivalents": "-1.0000"}).status_code == 422
    assert client.put(url, headers=headers, json={"share_capital": "-5.0000"}).status_code == 422

    # Missing line prevents false balanced verdict
    partial = client.put(url, headers=headers, json={"inventory": None})
    assert partial.status_code == 200
    assert partial.json()["inventory"] is None
    assert partial.json()["computed"]["total_assets"] is None
    assert partial.json()["computed"]["is_balanced"] is None

    db = SessionLocal()
    assert db.query(BalanceSheet).filter_by(financial_year_id=fy_id).count() == 1
    db.close()

    assert client.delete(url, headers=headers).status_code == 204
    assert client.get(url, headers=headers).status_code == 404


# ---------------------------------------------------------------------------
# 3. Cash Flow Statement
# ---------------------------------------------------------------------------

def test_cash_flow_reconciliation_and_cross_statement_checks(api_client):
    client, SessionLocal = api_client
    headers, cid, fy_id = _setup_user_company_fy(client, "CF User", "cf@finsight.demo", "CashFlow Co")
    base = _base(cid, fy_id)

    # Seed matching Income Statement + Balance Sheet first
    assert client.put(f"{base}/income-statement", headers=headers, json=AURUM_INCOME).status_code == 200
    assert client.put(f"{base}/balance-sheet", headers=headers, json=AURUM_BALANCE).status_code == 200

    res = client.put(f"{base}/cash-flow-statement", headers=headers, json=AURUM_CASH_FLOW)
    assert res.status_code == 200
    data = res.json()
    comp = data["computed"]
    assert comp["operating_cash_flow"] == "41.8000"
    assert comp["investing_cash_flow"] == "-19.8000"
    assert comp["financing_cash_flow"] == "-15.0000"
    assert comp["net_change_in_cash"] == "7.0000"
    assert comp["calculated_closing_cash"] == "28.9000"
    assert comp["closing_cash_difference"] == "0.0000"
    assert comp["is_closing_cash_reconciled"] is True
    assert comp["balance_sheet_cash"] == "28.9000"
    assert comp["cash_vs_balance_sheet_diff"] == "0.0000"
    assert comp["is_cash_consistent_with_balance_sheet"] is True
    assert comp["income_statement_pbt"] == "38.4000"
    assert comp["pbt_vs_income_statement_diff"] == "0.0000"
    assert comp["tax_timing_difference"] == "-0.4000"  # accrual 2.2 - cash 2.6
    assert data["validation"]["status"] == "valid"

    # Entered closing cash mismatch detected without modifying entered value
    mismatch = client.put(f"{base}/cash-flow-statement", headers=headers, json={"closing_cash": "31.0000"})
    assert mismatch.status_code == 200
    assert mismatch.json()["closing_cash"] == "31.0000"
    assert mismatch.json()["computed"]["closing_cash_difference"] == "2.1000"
    assert mismatch.json()["computed"]["is_closing_cash_reconciled"] is False
    assert mismatch.json()["validation"]["status"] == "error"

    # Balance Sheet cash inconsistency detected
    assert client.put(f"{base}/balance-sheet", headers=headers, json={"cash_and_equivalents": "40.0000"}).status_code == 200
    bs_mismatch = client.get(f"{base}/cash-flow-statement", headers=headers)
    assert bs_mismatch.status_code == 200
    assert bs_mismatch.json()["computed"]["is_cash_consistent_with_balance_sheet"] is False
    assert bs_mismatch.json()["computed"]["cash_vs_balance_sheet_diff"] == "-11.1000"
    assert bs_mismatch.json()["validation"]["status"] == "error"

    # PBT mismatch warning (distinct from hard error)
    client.put(f"{base}/balance-sheet", headers=headers, json={"cash_and_equivalents": "28.9000"})
    pbt_warn = client.put(
        f"{base}/cash-flow-statement",
        headers=headers,
        json={"closing_cash": "28.9000", "pbt": "35.0000"},
    )
    assert pbt_warn.status_code == 200
    assert pbt_warn.json()["computed"]["pbt_vs_income_statement_diff"] == "-3.4000"
    assert any("PBT" in w for w in pbt_warn.json()["validation"]["warnings"])

    # Disallowed negative outflows -> 422
    for bad in (
        {"taxes_paid": "-1.00"},
        {"capex": "-5.00"},
        {"debt_repaid": "-2.00"},
        {"dividends": "-1.00"},
        {"opening_cash": "-1.00"},
        {"closing_cash": "-1.00"},
    ):
        assert client.put(f"{base}/cash-flow-statement", headers=headers, json=bad).status_code == 422

    db = SessionLocal()
    assert db.query(CashFlowStatement).filter_by(financial_year_id=fy_id).count() == 1
    db.close()

    assert client.delete(f"{base}/cash-flow-statement", headers=headers).status_code == 204
    assert client.get(f"{base}/cash-flow-statement", headers=headers).status_code == 404


# ---------------------------------------------------------------------------
# 4. Security, Unauthenticated, Mismatched IDs & Multi-User Isolation
# ---------------------------------------------------------------------------

def test_statements_security_and_ownership_isolation(api_client):
    client, _ = api_client
    headers_a, cid_a, _ = _setup_user_company_fy(client, "User A", "stmta@finsight.demo", "Company A")
    headers_b, cid_b, fy_b = _setup_user_company_fy(client, "User B", "stmtb@finsight.demo", "Company B")

    b_base = _base(cid_b, fy_b)
    client.put(f"{b_base}/income-statement", headers=headers_b, json=AURUM_INCOME)
    client.put(f"{b_base}/balance-sheet", headers=headers_b, json=AURUM_BALANCE)
    client.put(f"{b_base}/cash-flow-statement", headers=headers_b, json=AURUM_CASH_FLOW)

    mismatched_base = _base(cid_a, fy_b)  # User A's company + User B's FY

    for slug, sample in (
        ("income-statement", {"revenue": "1.0000"}),
        ("balance-sheet", {"cash_and_equivalents": "1.0000"}),
        ("cash-flow-statement", {"opening_cash": "1.0000"}),
    ):
        # Unauthenticated -> 401
        assert client.put(f"{b_base}/{slug}", json=sample).status_code == 401
        assert client.get(f"{b_base}/{slug}").status_code == 401
        assert client.delete(f"{b_base}/{slug}").status_code == 401

        # Cross-user -> 404 (prevents ID enumeration)
        assert client.put(f"{b_base}/{slug}", headers=headers_a, json=sample).status_code == 404
        assert client.get(f"{b_base}/{slug}", headers=headers_a).status_code == 404
        assert client.delete(f"{b_base}/{slug}", headers=headers_a).status_code == 404

        # Mismatched company/FY -> 404
        assert client.put(f"{mismatched_base}/{slug}", headers=headers_a, json=sample).status_code == 404
        assert client.get(f"{mismatched_base}/{slug}", headers=headers_a).status_code == 404
        assert client.delete(f"{mismatched_base}/{slug}", headers=headers_a).status_code == 404

    # Verify User B's statements remain intact
    assert client.get(f"{b_base}/income-statement", headers=headers_b).json()["revenue"] == "248.6000"
    assert client.get(f"{b_base}/balance-sheet", headers=headers_b).json()["computed"]["is_balanced"] is True
    assert client.get(f"{b_base}/cash-flow-statement", headers=headers_b).json()["computed"]["operating_cash_flow"] == "41.8000"
