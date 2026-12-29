"""Authentication API router (Phase 8B.1)."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.security import get_current_user
from app.database.connection import get_db
from app.models.user import User
from app.schemas.auth import (
    TokenResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
)
from app.services.auth_service import (
    authenticate_user,
    issue_token_response,
    register_user,
)

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user account",
    responses={
        409: {"description": "Email address already registered."},
        422: {"description": "Invalid email or weak password."},
    },
)
def register(
    payload: UserRegisterRequest,
    db: Session = Depends(get_db),
) -> UserResponse:
    """Create a user account with bcrypt-hashed password; returns safe profile without hash."""
    user = register_user(db, payload)
    return UserResponse.model_validate(user)


@router.post(
    "/login",
    response_model=TokenResponse,
    status_code=status.HTTP_200_OK,
    summary="Authenticate and receive a JWT access token",
    responses={
        401: {"description": "Invalid email or password."},
    },
)
def login(
    payload: UserLoginRequest,
    db: Session = Depends(get_db),
) -> TokenResponse:
    """Verify credentials and issue a signed JWT Bearer access token."""
    user = authenticate_user(db, payload)
    return issue_token_response(user)


@router.get(
    "/me",
    response_model=UserResponse,
    status_code=status.HTTP_200_OK,
    summary="Retrieve the currently authenticated user",
    responses={
        401: {"description": "Missing, invalid, or expired JWT Bearer token."},
    },
)
def read_me(current_user: User = Depends(get_current_user)) -> UserResponse:
    """Protected endpoint returning profile details of the JWT bearer user."""
    return UserResponse.model_validate(current_user)
