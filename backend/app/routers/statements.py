"""Three Financial Statements API router (Phase 8B.4) — strictly per-user isolated.

Nine REST endpoints (PUT upsert, GET retrieve, DELETE remove) for:
  - Income Statement
  - Balance Sheet
  - Cash Flow Statement (Indirect Method)
"""

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.connection import get_db
from app.models.user import User
from app.schemas.statements import (
    BalanceSheetResponse,
    BalanceSheetUpsertRequest,
    CashFlowStatementResponse,
    CashFlowStatementUpsertRequest,
    IncomeStatementResponse,
    IncomeStatementUpsertRequest,
)
from app.services import statement_service

router = APIRouter(
    prefix="/api/companies/{company_id}/financial-years/{financial_year_id}",
    tags=["Financial Statements"],
    responses={
        401: {"description": "Missing, invalid, or expired JWT Bearer token."},
        404: {"description": "Company, financial year, or statement not found."},
    },
)


# ---------------------------------------------------------------------------
# 1. Income Statement
# ---------------------------------------------------------------------------

@router.put(
    "/income-statement",
    response_model=IncomeStatementResponse,
    status_code=status.HTTP_200_OK,
    summary="Create or update Income Statement for a financial year",
    responses={
        409: {"description": "Conflicting income statement record."},
        422: {"description": "Invalid decimal monetary value, disallowed negative, or extra field."},
    },
)
def upsert_income_statement(
    company_id: int,
    financial_year_id: int,
    payload: IncomeStatementUpsertRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> IncomeStatementResponse:
    """Upsert the Income Statement. Omitted fields remain unchanged on update (or NULL on create); explicit null clears a field to NULL. Never coerces missing values to zero."""
    return statement_service.upsert_income_statement(
        db, company_id, financial_year_id, current_user.id, payload
    )


@router.get(
    "/income-statement",
    response_model=IncomeStatementResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve Income Statement with computed subtotals and margins",
)
def get_income_statement(
    company_id: int,
    financial_year_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> IncomeStatementResponse:
    """Return stored Income Statement lines plus exact Decimal subtotals (GP, EBITDA, EBIT, PBT, PAT), margins, and validation summary."""
    return statement_service.get_income_statement(
        db, company_id, financial_year_id, current_user.id
    )


@router.delete(
    "/income-statement",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Income Statement for a financial year",
)
def delete_income_statement(
    company_id: int,
    financial_year_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    """Remove the Income Statement belonging to the specified owned company and financial year."""
    statement_service.delete_income_statement(
        db, company_id, financial_year_id, current_user.id
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# 2. Balance Sheet
# ---------------------------------------------------------------------------

@router.put(
    "/balance-sheet",
    response_model=BalanceSheetResponse,
    status_code=status.HTTP_200_OK,
    summary="Create or update Balance Sheet for a financial year",
    responses={
        409: {"description": "Conflicting balance sheet record."},
        422: {"description": "Invalid decimal monetary value, disallowed negative, or extra field."},
    },
)
def upsert_balance_sheet(
    company_id: int,
    financial_year_id: int,
    payload: BalanceSheetUpsertRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BalanceSheetResponse:
    """Upsert the Balance Sheet without auto-balancing user inputs. Reports any Assets vs Liabilities + Equity imbalance in `computed` and `validation`."""
    return statement_service.upsert_balance_sheet(
        db, company_id, financial_year_id, current_user.id, payload
    )


@router.get(
    "/balance-sheet",
    response_model=BalanceSheetResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve Balance Sheet with subtotals and Assets = L + E validation",
)
def get_balance_sheet(
    company_id: int,
    financial_year_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> BalanceSheetResponse:
    """Return stored Balance Sheet lines plus exact subtotals, total debt, balance difference, and balance status."""
    return statement_service.get_balance_sheet(
        db, company_id, financial_year_id, current_user.id
    )


@router.delete(
    "/balance-sheet",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Balance Sheet for a financial year",
)
def delete_balance_sheet(
    company_id: int,
    financial_year_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    """Remove the Balance Sheet belonging to the specified owned company and financial year."""
    statement_service.delete_balance_sheet(
        db, company_id, financial_year_id, current_user.id
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# ---------------------------------------------------------------------------
# 3. Cash Flow Statement
# ---------------------------------------------------------------------------

@router.put(
    "/cash-flow-statement",
    response_model=CashFlowStatementResponse,
    status_code=status.HTTP_200_OK,
    summary="Create or update Cash Flow Statement for a financial year",
    responses={
        409: {"description": "Conflicting cash flow statement record."},
        422: {"description": "Invalid decimal monetary value, disallowed negative, or extra field."},
    },
)
def upsert_cash_flow_statement(
    company_id: int,
    financial_year_id: int,
    payload: CashFlowStatementUpsertRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CashFlowStatementResponse:
    """Upsert the Indirect Method Cash Flow Statement without inserting artificial balancing values. Validates net cash change, closing cash, Balance Sheet cash consistency, and Income Statement PBT link."""
    return statement_service.upsert_cash_flow_statement(
        db, company_id, financial_year_id, current_user.id, payload
    )


@router.get(
    "/cash-flow-statement",
    response_model=CashFlowStatementResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve Cash Flow Statement with reconciliations",
)
def get_cash_flow_statement(
    company_id: int,
    financial_year_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CashFlowStatementResponse:
    """Return stored Cash Flow Statement lines plus OCF, ICF, FCF, net cash change, closing cash reconciliation, and cross-statement checks."""
    return statement_service.get_cash_flow_statement(
        db, company_id, financial_year_id, current_user.id
    )


@router.delete(
    "/cash-flow-statement",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete Cash Flow Statement for a financial year",
)
def delete_cash_flow_statement(
    company_id: int,
    financial_year_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    """Remove the Cash Flow Statement belonging to the specified owned company and financial year."""
    statement_service.delete_cash_flow_statement(
        db, company_id, financial_year_id, current_user.id
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
