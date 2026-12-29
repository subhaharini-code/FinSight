"""Saved Scenarios API router (Phase 8B.5) — strictly per-user & per-company isolated."""

from typing import List, Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.connection import get_db
from app.models.user import User
from app.schemas.saved_scenario import (
    SavedScenarioCreateRequest,
    SavedScenarioResponse,
    SavedScenarioUpdateRequest,
)
from app.services import saved_scenario_service

router = APIRouter(
    prefix="/api/companies/{company_id}/scenarios",
    tags=["Saved Scenarios"],
    responses={
        401: {"description": "Missing, invalid, or expired JWT Bearer token."},
        404: {"description": "Company or saved scenario not found."},
    },
)


@router.post(
    "",
    response_model=SavedScenarioResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a saved scenario for an owned company",
    responses={
        422: {"description": "Invalid fiscal year, assumptions, NaN/Infinity, out-of-range value, or forbidden extra field."},
    },
)
def create_saved_scenario(
    company_id: int,
    payload: SavedScenarioCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SavedScenarioResponse:
    """Persist a custom scenario's 8 percentage-shift assumptions for an owned company. Omitted drivers default to 0; ownership is derived strictly from the JWT."""
    scenario = saved_scenario_service.create_saved_scenario(
        db, company_id, current_user.id, payload
    )
    return SavedScenarioResponse.model_validate(scenario)


@router.get(
    "",
    response_model=List[SavedScenarioResponse],
    status_code=status.HTTP_200_OK,
    summary="List saved scenarios for an owned company",
    responses={422: {"description": "Invalid base_fiscal_year filter or pagination parameter."}},
)
def list_saved_scenarios(
    company_id: int,
    base_fiscal_year: Optional[str] = Query(
        default=None, description="Optional base fiscal year filter (e.g., 'FY 2025-26')."
    ),
    limit: int = Query(default=50, ge=1, le=200, description="Maximum scenarios to return."),
    offset: int = Query(default=0, ge=0, description="Pagination offset."),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[SavedScenarioResponse]:
    """Return saved scenarios belonging strictly to the specified owned company, newest updates first."""
    scenarios = saved_scenario_service.list_saved_scenarios(
        db,
        company_id,
        current_user.id,
        base_fiscal_year=base_fiscal_year,
        limit=limit,
        offset=offset,
    )
    return [SavedScenarioResponse.model_validate(s) for s in scenarios]


@router.get(
    "/{scenario_id}",
    response_model=SavedScenarioResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve a specific saved scenario for an owned company",
)
def get_saved_scenario(
    company_id: int,
    scenario_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SavedScenarioResponse:
    """Return a single saved scenario belonging strictly to the authenticated user's company."""
    scenario = saved_scenario_service.get_saved_scenario_for_user(
        db, company_id, scenario_id, current_user.id
    )
    return SavedScenarioResponse.model_validate(scenario)


@router.put(
    "/{scenario_id}",
    response_model=SavedScenarioResponse,
    status_code=status.HTTP_200_OK,
    summary="Update a saved scenario for an owned company",
    responses={
        422: {"description": "Invalid assumption, NaN/Infinity, null required field, or forbidden extra field."},
    },
)
def update_saved_scenario(
    company_id: int,
    scenario_id: int,
    payload: SavedScenarioUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> SavedScenarioResponse:
    """Partially update a saved scenario. Omitted fields and omitted assumption drivers are preserved unchanged."""
    scenario = saved_scenario_service.update_saved_scenario(
        db, company_id, scenario_id, current_user.id, payload
    )
    return SavedScenarioResponse.model_validate(scenario)


@router.delete(
    "/{scenario_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a saved scenario for an owned company",
)
def delete_saved_scenario(
    company_id: int,
    scenario_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    """Delete a saved scenario belonging strictly to the authenticated user's company."""
    saved_scenario_service.delete_saved_scenario(
        db, company_id, scenario_id, current_user.id
    )
    return Response(status_code=status.HTTP_204_NO_CONTENT)
