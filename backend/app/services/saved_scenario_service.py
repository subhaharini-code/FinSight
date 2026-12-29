"""Saved Scenario service with strict user and company ownership isolation (Phase 8B.5).

Ownership chain enforced on every operation:
  Authenticated User -> Company -> Saved Scenario

Returns 404 (never 403) when a company or scenario is absent or belongs to another user.
"""

from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.models.workspace import SavedScenario
from app.schemas.financial_year import normalize_fiscal_year
from app.schemas.saved_scenario import (
    DEFAULT_ASSUMPTIONS,
    SavedScenarioCreateRequest,
    SavedScenarioUpdateRequest,
)
from app.services.company_service import get_company_for_user


def create_saved_scenario(
    db: Session,
    company_id: int,
    owner_user_id: int,
    payload: SavedScenarioCreateRequest,
) -> SavedScenario:
    """Create a saved scenario strictly owned by the authenticated user and company."""
    company = get_company_for_user(db, company_id, owner_user_id)

    scenario = SavedScenario(
        owner_user_id=owner_user_id,
        company_id=company.id,
        base_fiscal_year=payload.base_fiscal_year,
        name=payload.name.strip(),
        assumptions_json=payload.assumptions_json.to_full_dict(),
    )
    db.add(scenario)
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not save scenario due to a database error.",
        )
    db.refresh(scenario)
    return scenario


def list_saved_scenarios(
    db: Session,
    company_id: int,
    owner_user_id: int,
    base_fiscal_year: Optional[str] = None,
    limit: int = 50,
    offset: int = 0,
) -> List[SavedScenario]:
    """List saved scenarios belonging strictly to the authenticated user's company."""
    company = get_company_for_user(db, company_id, owner_user_id)
    query = db.query(SavedScenario).filter(
        SavedScenario.company_id == company.id,
        SavedScenario.owner_user_id == owner_user_id,
    )
    if base_fiscal_year and base_fiscal_year.strip():
        try:
            normalized_fy = normalize_fiscal_year(base_fiscal_year)
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=str(exc),
            )
        query = query.filter(SavedScenario.base_fiscal_year == normalized_fy)
    return (
        query.order_by(SavedScenario.updated_at.desc(), SavedScenario.id.desc())
        .offset(offset)
        .limit(limit)
        .all()
    )


def get_saved_scenario_for_user(
    db: Session,
    company_id: int,
    scenario_id: int,
    owner_user_id: int,
) -> SavedScenario:
    """Fetch a saved scenario scoped strictly to an owned company and authenticated user."""
    company = get_company_for_user(db, company_id, owner_user_id)
    scenario = (
        db.query(SavedScenario)
        .filter(
            SavedScenario.id == scenario_id,
            SavedScenario.company_id == company.id,
            SavedScenario.owner_user_id == owner_user_id,
        )
        .first()
    )
    if scenario is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Saved scenario not found.",
        )
    return scenario


def update_saved_scenario(
    db: Session,
    company_id: int,
    scenario_id: int,
    owner_user_id: int,
    payload: SavedScenarioUpdateRequest,
) -> SavedScenario:
    """Partially update a saved scenario while preserving omitted fields and assumptions."""
    scenario = get_saved_scenario_for_user(db, company_id, scenario_id, owner_user_id)
    updates = payload.model_dump(exclude_unset=True)

    if not updates:
        return scenario

    # Reject explicit null on non-nullable columns
    for required_col in ("name", "base_fiscal_year", "assumptions_json"):
        if required_col in updates and updates[required_col] is None:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_CONTENT,
                detail=f"{required_col} cannot be null.",
            )

    if "name" in updates:
        scenario.name = updates["name"].strip()
    if "base_fiscal_year" in updates:
        scenario.base_fiscal_year = updates["base_fiscal_year"]
    if "assumptions_json" in updates and payload.assumptions_json is not None:
        # Merge onto existing assumptions so omitted drivers are preserved unchanged.
        merged = {**DEFAULT_ASSUMPTIONS, **(scenario.assumptions_json or {})}
        merged.update(payload.assumptions_json.to_patch_dict())
        # Assign a fresh dict so SQLAlchemy JSON change tracking always detects mutation.
        scenario.assumptions_json = merged

    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not update scenario due to a database error.",
        )
    db.refresh(scenario)
    return scenario


def delete_saved_scenario(
    db: Session,
    company_id: int,
    scenario_id: int,
    owner_user_id: int,
) -> None:
    """Delete an owned saved scenario inside a transaction."""
    scenario = get_saved_scenario_for_user(db, company_id, scenario_id, owner_user_id)
    db.delete(scenario)
    try:
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not delete scenario due to a database error.",
        )
