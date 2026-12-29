"""Financial Year Management API router (Phase 8B.3) — strictly per-user isolated."""

from typing import List

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.connection import get_db
from app.models.user import User
from app.schemas.financial_year import (
    FinancialYearCreateRequest,
    FinancialYearResponse,
    FinancialYearUpdateRequest,
)
from app.services import financial_year_service

router = APIRouter(
    prefix="/api/companies/{company_id}/financial-years",
    tags=["Financial Years"],
    responses={401: {"description": "Missing, invalid, or expired JWT Bearer token."}},
)


@router.post(
    "",
    response_model=FinancialYearResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a financial year for an owned company",
    responses={
        404: {"description": "Company not found."},
        409: {"description": "Duplicate fiscal year for this company."},
        422: {"description": "Invalid fiscal year format, currency, date range, or forbidden extra fields."},
    },
)
def create_financial_year(
    company_id: int,
    payload: FinancialYearCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FinancialYearResponse:
    """Add a reporting financial year to a company owned by the authenticated user."""
    fy = financial_year_service.create_financial_year(db, company_id, current_user.id, payload)
    return FinancialYearResponse.model_validate(fy)


@router.get(
    "",
    response_model=List[FinancialYearResponse],
    status_code=status.HTTP_200_OK,
    summary="List financial years for an owned company",
    responses={404: {"description": "Company not found."}},
)
def list_financial_years(
    company_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[FinancialYearResponse]:
    """Return all financial years associated with an owned company, ordered by fiscal year."""
    years = financial_year_service.list_financial_years(db, company_id, current_user.id)
    return [FinancialYearResponse.model_validate(fy) for fy in years]


@router.get(
    "/{financial_year_id}",
    response_model=FinancialYearResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve a specific financial year for an owned company",
    responses={404: {"description": "Company or financial year not found."}},
)
def get_financial_year(
    company_id: int,
    financial_year_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FinancialYearResponse:
    """Return a single financial year belonging to the authenticated user's company."""
    fy = financial_year_service.get_financial_year_for_user(
        db, company_id, financial_year_id, current_user.id
    )
    return FinancialYearResponse.model_validate(fy)


@router.put(
    "/{financial_year_id}",
    response_model=FinancialYearResponse,
    status_code=status.HTTP_200_OK,
    summary="Update a financial year for an owned company",
    responses={
        404: {"description": "Company or financial year not found."},
        409: {"description": "Duplicate fiscal year for this company."},
        422: {"description": "Invalid fiscal year format, currency, date range, or null required field."},
    },
)
def update_financial_year(
    company_id: int,
    financial_year_id: int,
    payload: FinancialYearUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> FinancialYearResponse:
    """Update metadata on a financial year owned by the authenticated user."""
    fy = financial_year_service.update_financial_year(
        db, company_id, financial_year_id, current_user.id, payload
    )
    return FinancialYearResponse.model_validate(fy)


@router.delete(
    "/{financial_year_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a financial year for an owned company",
    responses={404: {"description": "Company or financial year not found."}},
)
def delete_financial_year(
    company_id: int,
    financial_year_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    """Delete a financial year (and cascade delete its linked financial statements)."""
    financial_year_service.delete_financial_year(
        db, company_id, financial_year_id, current_user.id
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
