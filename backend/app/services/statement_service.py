"""Transactional service layer for Three Financial Statements (Phase 8B.4).

Ownership chain enforced on every operation via `get_financial_year_for_user`:
  Authenticated User -> Company -> Financial Year -> Financial Statement

Returns 404 (not 403) when any link in the chain is missing or belongs to another user/company.
"""

from decimal import Decimal
from typing import Dict, Optional, Type, TypeVar

from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.statements import BalanceSheet, CashFlowStatement, IncomeStatement
from app.schemas.statements import (
    BalanceSheetResponse,
    BalanceSheetUpsertRequest,
    CashFlowStatementResponse,
    CashFlowStatementUpsertRequest,
    IncomeStatementResponse,
    IncomeStatementUpsertRequest,
)
from app.services.financial_year_service import get_financial_year_for_user
from app.services.statement_calculator import (
    compute_balance_sheet,
    compute_cash_flow_statement,
    compute_income_statement,
)

StatementModelT = TypeVar("StatementModelT", IncomeStatement, BalanceSheet, CashFlowStatement)

INCOME_FIELDS = (
    "revenue",
    "cogs",
    "other_operating_income",
    "operating_expenses",
    "depreciation_amortization",
    "finance_costs",
    "tax_expense",
)

BALANCE_FIELDS = (
    "cash_and_equivalents",
    "accounts_receivable",
    "inventory",
    "other_current_assets",
    "property_plant_equipment",
    "other_non_current_assets",
    "accounts_payable",
    "short_term_debt",
    "other_current_liabilities",
    "long_term_debt",
    "other_non_current_liabilities",
    "share_capital",
    "retained_earnings",
    "other_equity",
)

CASH_FLOW_FIELDS = (
    "pbt",
    "depreciation_amortization",
    "working_capital_changes",
    "taxes_paid",
    "capex",
    "net_investments",
    "other_investing",
    "borrowings_raised",
    "debt_repaid",
    "equity_issued",
    "dividends",
    "opening_cash",
    "closing_cash",
)


def _extract_values(obj, fields: tuple) -> Dict[str, Optional[Decimal]]:
    return {field: getattr(obj, field) for field in fields}


def _upsert_statement(
    db: Session,
    model_cls: Type[StatementModelT],
    financial_year_id: int,
    fields: tuple,
    payload,
) -> StatementModelT:
    """Create statement row if absent, otherwise update provided fields inside one transaction."""
    row = db.query(model_cls).filter(model_cls.financial_year_id == financial_year_id).first()
    updates = payload.model_dump(exclude_unset=True)

    if row is None:
        init_kwargs = {field: updates.get(field, None) for field in fields}
        row = model_cls(financial_year_id=financial_year_id, **init_kwargs)
        db.add(row)
    else:
        for field, value in updates.items():
            setattr(row, field, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A {model_cls.__tablename__} record already exists for this financial year.",
        )
    db.refresh(row)
    return row


def _get_statement_or_404(
    db: Session,
    model_cls: Type[StatementModelT],
    financial_year_id: int,
    label: str,
) -> StatementModelT:
    row = db.query(model_cls).filter(model_cls.financial_year_id == financial_year_id).first()
    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"{label} not found for this financial year.",
        )
    return row


def _delete_statement_or_404(
    db: Session,
    model_cls: Type[StatementModelT],
    financial_year_id: int,
    label: str,
) -> None:
    row = _get_statement_or_404(db, model_cls, financial_year_id, label)
    db.delete(row)
    db.commit()


# ---------------------------------------------------------------------------
# Response serializers (pure Decimal calculations attached, never mutating DB)
# ---------------------------------------------------------------------------

def _serialize_income(row: IncomeStatement) -> IncomeStatementResponse:
    values = _extract_values(row, INCOME_FIELDS)
    calc = compute_income_statement(values)
    return IncomeStatementResponse(
        id=row.id,
        financial_year_id=row.financial_year_id,
        **values,
        computed=calc["computed"],
        margins=calc["margins"],
        validation=calc["validation"],
    )


def _serialize_balance(row: BalanceSheet) -> BalanceSheetResponse:
    values = _extract_values(row, BALANCE_FIELDS)
    calc = compute_balance_sheet(values)
    return BalanceSheetResponse(
        id=row.id,
        financial_year_id=row.financial_year_id,
        **values,
        computed=calc["computed"],
        validation=calc["validation"],
    )


def _serialize_cash_flow(db: Session, row: CashFlowStatement) -> CashFlowStatementResponse:
    values = _extract_values(row, CASH_FLOW_FIELDS)
    inc_row = (
        db.query(IncomeStatement)
        .filter(IncomeStatement.financial_year_id == row.financial_year_id)
        .first()
    )
    bs_row = (
        db.query(BalanceSheet)
        .filter(BalanceSheet.financial_year_id == row.financial_year_id)
        .first()
    )
    inc_values = _extract_values(inc_row, INCOME_FIELDS) if inc_row is not None else None
    bs_cash = bs_row.cash_and_equivalents if bs_row is not None else None
    calc = compute_cash_flow_statement(values, income_values=inc_values, balance_cash=bs_cash)
    return CashFlowStatementResponse(
        id=row.id,
        financial_year_id=row.financial_year_id,
        **values,
        computed=calc["computed"],
        validation=calc["validation"],
    )


# ---------------------------------------------------------------------------
# 1. Income Statement
# ---------------------------------------------------------------------------

def upsert_income_statement(
    db: Session,
    company_id: int,
    financial_year_id: int,
    owner_user_id: int,
    payload: IncomeStatementUpsertRequest,
) -> IncomeStatementResponse:
    fy = get_financial_year_for_user(db, company_id, financial_year_id, owner_user_id)
    row = _upsert_statement(db, IncomeStatement, fy.id, INCOME_FIELDS, payload)
    return _serialize_income(row)


def get_income_statement(
    db: Session,
    company_id: int,
    financial_year_id: int,
    owner_user_id: int,
) -> IncomeStatementResponse:
    fy = get_financial_year_for_user(db, company_id, financial_year_id, owner_user_id)
    row = _get_statement_or_404(db, IncomeStatement, fy.id, "Income statement")
    return _serialize_income(row)


def delete_income_statement(
    db: Session,
    company_id: int,
    financial_year_id: int,
    owner_user_id: int,
) -> None:
    fy = get_financial_year_for_user(db, company_id, financial_year_id, owner_user_id)
    _delete_statement_or_404(db, IncomeStatement, fy.id, "Income statement")


# ---------------------------------------------------------------------------
# 2. Balance Sheet
# ---------------------------------------------------------------------------

def upsert_balance_sheet(
    db: Session,
    company_id: int,
    financial_year_id: int,
    owner_user_id: int,
    payload: BalanceSheetUpsertRequest,
) -> BalanceSheetResponse:
    fy = get_financial_year_for_user(db, company_id, financial_year_id, owner_user_id)
    row = _upsert_statement(db, BalanceSheet, fy.id, BALANCE_FIELDS, payload)
    return _serialize_balance(row)


def get_balance_sheet(
    db: Session,
    company_id: int,
    financial_year_id: int,
    owner_user_id: int,
) -> BalanceSheetResponse:
    fy = get_financial_year_for_user(db, company_id, financial_year_id, owner_user_id)
    row = _get_statement_or_404(db, BalanceSheet, fy.id, "Balance sheet")
    return _serialize_balance(row)


def delete_balance_sheet(
    db: Session,
    company_id: int,
    financial_year_id: int,
    owner_user_id: int,
) -> None:
    fy = get_financial_year_for_user(db, company_id, financial_year_id, owner_user_id)
    _delete_statement_or_404(db, BalanceSheet, fy.id, "Balance sheet")


# ---------------------------------------------------------------------------
# 3. Cash Flow Statement
# ---------------------------------------------------------------------------

def upsert_cash_flow_statement(
    db: Session,
    company_id: int,
    financial_year_id: int,
    owner_user_id: int,
    payload: CashFlowStatementUpsertRequest,
) -> CashFlowStatementResponse:
    fy = get_financial_year_for_user(db, company_id, financial_year_id, owner_user_id)
    row = _upsert_statement(db, CashFlowStatement, fy.id, CASH_FLOW_FIELDS, payload)
    return _serialize_cash_flow(db, row)


def get_cash_flow_statement(
    db: Session,
    company_id: int,
    financial_year_id: int,
    owner_user_id: int,
) -> CashFlowStatementResponse:
    fy = get_financial_year_for_user(db, company_id, financial_year_id, owner_user_id)
    row = _get_statement_or_404(db, CashFlowStatement, fy.id, "Cash flow statement")
    return _serialize_cash_flow(db, row)


def delete_cash_flow_statement(
    db: Session,
    company_id: int,
    financial_year_id: int,
    owner_user_id: int,
) -> None:
    fy = get_financial_year_for_user(db, company_id, financial_year_id, owner_user_id)
    _delete_statement_or_404(db, CashFlowStatement, fy.id, "Cash flow statement")
