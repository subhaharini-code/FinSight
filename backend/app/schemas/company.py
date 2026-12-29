"""Pydantic v2 schemas for Company Management APIs (Phase 8B.2)."""

from datetime import datetime, timezone
from typing import Optional
from urllib.parse import urlparse

from pydantic import BaseModel, ConfigDict, Field, field_validator


def _validate_website(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned:
        return None
    candidate = cleaned if cleaned.startswith(("http://", "https://")) else f"https://{cleaned}"
    parsed = urlparse(candidate)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc or "." not in parsed.netloc:
        raise ValueError("Website must be a valid URL (e.g., https://example.com).")
    return candidate


def _validate_inc_year(value: Optional[int]) -> Optional[int]:
    if value is None:
        return None
    max_year = datetime.now(timezone.utc).year
    if value < 1800 or value > max_year:
        raise ValueError(f"Incorporation year must be between 1800 and {max_year}.")
    return value


class CompanyCreateRequest(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",  # Explicitly rejects client-supplied owner_user_id!
        json_schema_extra={
            "example": {
                "name": "Aurum Precision Industries Ltd.",
                "industry": "Industrial Manufacturing",
                "description": "Precision CNC tooling and alloy components for Tier-1 OEMs.",
                "location": "Pune, Maharashtra",
                "incorporation_year": 1998,
                "website": "https://aurumprecision.demo",
                "ticker": "AURUM",
            }
        },
    )

    name: str = Field(..., min_length=2, max_length=200)
    industry: str = Field(..., min_length=2, max_length=120)
    description: Optional[str] = Field(default=None, max_length=2000)
    location: Optional[str] = Field(default=None, max_length=150)
    incorporation_year: Optional[int] = Field(default=None)
    website: Optional[str] = Field(default=None, max_length=255)
    ticker: Optional[str] = Field(default=None, max_length=16)

    @field_validator("incorporation_year", mode="after")
    @classmethod
    def _check_year(cls, value: Optional[int]) -> Optional[int]:
        return _validate_inc_year(value)

    @field_validator("website", mode="after")
    @classmethod
    def _check_website(cls, value: Optional[str]) -> Optional[str]:
        return _validate_website(value)

    @field_validator("ticker", mode="after")
    @classmethod
    def _normalize_ticker(cls, value: Optional[str]) -> Optional[str]:
        if value is None or not value.strip():
            return None
        return value.strip().upper()


class CompanyUpdateRequest(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",  # Never allow clients to overwrite owner_user_id
        json_schema_extra={
            "example": {
                "industry": "Precision Engineering",
                "location": "Mumbai, Maharashtra",
                "description": "Updated business description.",
            }
        },
    )

    name: Optional[str] = Field(default=None, min_length=2, max_length=200)
    industry: Optional[str] = Field(default=None, min_length=2, max_length=120)
    description: Optional[str] = Field(default=None, max_length=2000)
    location: Optional[str] = Field(default=None, max_length=150)
    incorporation_year: Optional[int] = Field(default=None)
    website: Optional[str] = Field(default=None, max_length=255)
    ticker: Optional[str] = Field(default=None, max_length=16)

    @field_validator("incorporation_year", mode="after")
    @classmethod
    def _check_year(cls, value: Optional[int]) -> Optional[int]:
        return _validate_inc_year(value)

    @field_validator("website", mode="after")
    @classmethod
    def _check_website(cls, value: Optional[str]) -> Optional[str]:
        return _validate_website(value)

    @field_validator("ticker", mode="after")
    @classmethod
    def _normalize_ticker(cls, value: Optional[str]) -> Optional[str]:
        if value is None or not value.strip():
            return None
        return value.strip().upper()


class CompanyResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    owner_user_id: int
    name: str
    industry: str
    description: Optional[str] = None
    location: Optional[str] = None
    incorporation_year: Optional[int] = None
    website: Optional[str] = None
    ticker: Optional[str] = None
    created_at: datetime
    updated_at: datetime
