"""Financial year management service with strict company and user ownership isolation."""

from typing import List

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.financial_year import FinancialYear
from app.schemas.financial_year import (
    FinancialYearCreateRequest,
    FinancialYearUpdateRequest,
    validate_date_pair,
)
from app.services.company_service import get_company_for_user


def create_financial_year(
    db: Session,
    company_id: int,
    owner_user_id: int,
    payload: FinancialYearCreateRequest,
) -> FinancialYear:
    """Create a financial year for a company owned by `owner_user_id`."""
    company = get_company_for_user(db, company_id, owner_user_id)

    # Check duplicate fiscal year inside this company (case-insensitive after normalization)
    dup = (
        db.query(FinancialYear)
        .filter(
            FinancialYear.company_id == company.id,
            func.lower(FinancialYear.fiscal_year) == payload.fiscal_year.lower(),
        )
        .first()
    )
    if dup is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Financial year '{payload.fiscal_year}' already exists for this company.",
        )

    fy = FinancialYear(
        company_id=company.id,
        fiscal_year=payload.fiscal_year,
        start_date=payload.start_date,
        end_date=payload.end_date,
        currency=payload.currency,
    )
    db.add(fy)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Financial year '{payload.fiscal_year}' already exists for this company.",
        )
    db.refresh(fy)
    return fy


def list_financial_years(
    db: Session,
    company_id: int,
    owner_user_id: int,
) -> List[FinancialYear]:
    """List all financial years belonging to a company owned by `owner_user_id`."""
    company = get_company_for_user(db, company_id, owner_user_id)
    return (
        db.query(FinancialYear)
        .filter(FinancialYear.company_id == company.id)
        .order_by(FinancialYear.fiscal_year.asc(), FinancialYear.id.asc())
        .all()
    )


def get_financial_year_for_user(
    db: Session,
    company_id: int,
    financial_year_id: int,
    owner_user_id: int,
) -> FinancialYear:
    """Fetch a financial year scoped strictly to an owned company.

    Returns 404 (not 403) when either the company or financial year is absent
    or belongs to another user/company to prevent ID enumeration.
    """
    company = get_company_for_user(db, company_id, owner_user_id)
    fy = (
        db.query(FinancialYear)
        .filter(
            FinancialYear.id == financial_year_id,
            FinancialYear.company_id == company.id,
        )
        .first()
    )
    if fy is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Financial year not found.",
        )
    return fy


def update_financial_year(
    db: Session,
    company_id: int,
    financial_year_id: int,
    owner_user_id: int,
    payload: FinancialYearUpdateRequest,
) -> FinancialYear:
    """Update a financial year inside a transaction, enforcing date and uniqueness rules."""
    fy = get_financial_year_for_user(db, company_id, financial_year_id, owner_user_id)
    updates = payload.model_dump(exclude_unset=True)

    if not updates:
        return fy

    # Explicitly reject nulling out non-nullable DB columns
    if "fiscal_year" in updates and updates["fiscal_year"] is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="fiscal_year cannot be null.",
        )
    if "currency" in updates and updates["currency"] is None:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail="currency cannot be null.",
        )

    # Validate merged date pair against existing values
    merged_start = updates.get("start_date", fy.start_date)
    merged_end = updates.get("end_date", fy.end_date)
    try:
        validate_date_pair(merged_start, merged_end)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
            detail=str(exc),
        )

    if "fiscal_year" in updates:
        next_fy = updates["fiscal_year"]
        dup = (
            db.query(FinancialYear)
            .filter(
                FinancialYear.company_id == fy.company_id,
                FinancialYear.id != fy.id,
                func.lower(FinancialYear.fiscal_year) == next_fy.lower(),
            )
            .first()
        )
        if dup is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"Financial year '{next_fy}' already exists for this company.",
            )

    for field, value in updates.items():
        setattr(fy, field, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Could not update financial year due to a conflicting record.",
        )
    db.refresh(fy)
    return fy


def delete_financial_year(
    db: Session,
    company_id: int,
    financial_year_id: int,
    owner_user_id: int,
) -> None:
    """Delete a financial year owned by `owner_user_id` (cascades linked statements)."""
    fy = get_financial_year_for_user(db, company_id, financial_year_id, owner_user_id)
    db.delete(fy)
    db.commit()
