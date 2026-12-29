"""Company Management API router (Phase 8B.2) — strictly per-user isolated."""

from typing import List, Optional

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.connection import get_db
from app.models.user import User
from app.schemas.company import (
    CompanyCreateRequest,
    CompanyResponse,
    CompanyUpdateRequest,
)
from app.services import company_service

router = APIRouter(
    prefix="/api/companies",
    tags=["Companies"],
    responses={401: {"description": "Missing, invalid, or expired JWT Bearer token."}},
)


@router.post(
    "",
    response_model=CompanyResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new company owned by the authenticated user",
    responses={409: {"description": "Duplicate company name in user's account."}},
)
def create_company(
    payload: CompanyCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CompanyResponse:
    company = company_service.create_company(db, current_user.id, payload)
    return CompanyResponse.model_validate(company)


@router.get(
    "",
    response_model=List[CompanyResponse],
    status_code=status.HTTP_200_OK,
    summary="List companies owned by the authenticated user",
)
def list_companies(
    industry: Optional[str] = Query(default=None, description="Optional exact industry filter."),
    search: Optional[str] = Query(default=None, description="Optional case-insensitive name search."),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> List[CompanyResponse]:
    companies = company_service.list_companies(db, current_user.id, industry=industry, search=search)
    return [CompanyResponse.model_validate(c) for c in companies]


@router.get(
    "/{company_id}",
    response_model=CompanyResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve a single company owned by the authenticated user",
    responses={404: {"description": "Company not found."}},
)
def get_company(
    company_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CompanyResponse:
    company = company_service.get_company_for_user(db, company_id, current_user.id)
    return CompanyResponse.model_validate(company)


@router.put(
    "/{company_id}",
    response_model=CompanyResponse,
    status_code=status.HTTP_200_OK,
    summary="Update a company owned by the authenticated user",
    responses={
        404: {"description": "Company not found."},
        409: {"description": "Duplicate company name in user's account."},
    },
)
def update_company(
    company_id: int,
    payload: CompanyUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> CompanyResponse:
    company = company_service.update_company(db, company_id, current_user.id, payload)
    return CompanyResponse.model_validate(company)


@router.delete(
    "/{company_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete a company owned by the authenticated user",
    responses={404: {"description": "Company not found."}},
)
def delete_company(
    company_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    company_service.delete_company(db, company_id, current_user.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
