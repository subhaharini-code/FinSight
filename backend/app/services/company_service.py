"""Company management service with strict per-user ownership isolation."""

from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.company import Company
from app.schemas.company import CompanyCreateRequest, CompanyUpdateRequest


def create_company(db: Session, owner_user_id: int, payload: CompanyCreateRequest) -> Company:
    """Create a company strictly scoped to the authenticated user."""
    dup = (
        db.query(Company)
        .filter(
            Company.owner_user_id == owner_user_id,
            func.lower(Company.name) == payload.name.strip().lower(),
        )
        .first()
    )
    if dup is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A company named '{payload.name.strip()}' already exists in your account.",
        )

    company = Company(
        owner_user_id=owner_user_id,
        name=payload.name.strip(),
        industry=payload.industry.strip(),
        description=payload.description,
        location=payload.location,
        incorporation_year=payload.incorporation_year,
        website=payload.website,
        ticker=payload.ticker,
    )
    db.add(company)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Could not create company due to a conflicting record.",
        )
    db.refresh(company)
    return company


def list_companies(
    db: Session,
    owner_user_id: int,
    industry: Optional[str] = None,
    search: Optional[str] = None,
) -> List[Company]:
    """Return only companies owned by the authenticated user."""
    query = db.query(Company).filter(Company.owner_user_id == owner_user_id)
    if industry and industry.strip():
        query = query.filter(func.lower(Company.industry) == industry.strip().lower())
    if search and search.strip():
        pattern = f"%{search.strip().lower()}%"
        query = query.filter(func.lower(Company.name).like(pattern))
    return query.order_by(Company.created_at.desc(), Company.id.desc()).all()


def get_company_for_user(db: Session, company_id: int, owner_user_id: int) -> Company:
    """Fetch a company strictly owned by `owner_user_id`.

    Returns 404 (not 403) when absent or owned by another user to avoid ID enumeration.
    """
    company = (
        db.query(Company)
        .filter(Company.id == company_id, Company.owner_user_id == owner_user_id)
        .first()
    )
    if company is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Company not found.",
        )
    return company


def update_company(
    db: Session,
    company_id: int,
    owner_user_id: int,
    payload: CompanyUpdateRequest,
) -> Company:
    """Update fields on an owned company inside a transaction."""
    company = get_company_for_user(db, company_id, owner_user_id)
    updates = payload.model_dump(exclude_unset=True)

    if not updates:
        return company

    if "name" in updates and updates["name"] is not None:
        next_name = updates["name"].strip()
        dup = (
            db.query(Company)
            .filter(
                Company.owner_user_id == owner_user_id,
                Company.id != company.id,
                func.lower(Company.name) == next_name.lower(),
            )
            .first()
        )
        if dup is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"A company named '{next_name}' already exists in your account.",
            )
        updates["name"] = next_name

    for field, value in updates.items():
        setattr(company, field, value)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Could not update company due to a conflicting record.",
        )
    db.refresh(company)
    return company


def delete_company(db: Session, company_id: int, owner_user_id: int) -> None:
    """Delete an owned company inside a transaction (cascades child records)."""
    company = get_company_for_user(db, company_id, owner_user_id)
    db.delete(company)
    db.commit()
