"""Pydantic v2 schemas for Financial Year Management APIs (Phase 8B.3)."""

import re
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

_FY_RANGE_RE = re.compile(r"^(?:FY\s*)?(\d{4})\s*[-–—/]\s*(\d{2}|\d{4})$", re.IGNORECASE)
_FY_SINGLE_RE = re.compile(r"^(?:FY\s*)?(\d{4})$", re.IGNORECASE)
_CURRENCY_RE = re.compile(r"^[A-Z]{2,8}(?:_[A-Z]{1,6})?$")


def normalize_fiscal_year(value: str) -> str:
    """Validate and canonicalize fiscal year labels.

    Accepted formats:
      - Range: 'FY 2025-26', 'FY 2025–26', 'FY2025-26', 'FY 2025-2026', '2025-26'
               (second year must immediately follow first year, 1900–2100)
      - Single: 'FY 2025', 'FY2025', '2025' (1900–2100)
    Canonical output: 'FY 2025-26' or 'FY 2025'.
    """
    cleaned = re.sub(r"\s+", " ", value.strip())
    if not cleaned:
        raise ValueError("Fiscal year cannot be empty.")

    range_match = _FY_RANGE_RE.match(cleaned)
    if range_match:
        start_year = int(range_match.group(1))
        end_token = range_match.group(2)
        if start_year < 1900 or start_year > 2100:
            raise ValueError("Fiscal year start must be between 1900 and 2100.")
        expected_full_end = start_year + 1
        end_year = int(end_token) if len(end_token) == 4 else (start_year // 100) * 100 + int(end_token)
        # Handle century rollover like 1999-00 -> 2000
        if len(end_token) == 2 and end_year < start_year:
            end_year += 100
        if end_year != expected_full_end:
            raise ValueError(
                f"Fiscal year range must span two consecutive years (expected '{start_year}-{str(expected_full_end)[-2:]}')."
            )
        return f"FY {start_year}-{str(end_year)[-2:]}"

    single_match = _FY_SINGLE_RE.match(cleaned)
    if single_match:
        year = int(single_match.group(1))
        if year < 1900 or year > 2100:
            raise ValueError("Fiscal year must be between 1900 and 2100.")
        return f"FY {year}"

    raise ValueError(
        "Invalid fiscal year format. Use e.g. 'FY 2025-26', 'FY 2025-2026', or 'FY 2025'."
    )


def normalize_currency(value: str) -> str:
    """Validate and uppercase currency/unit codes such as INR_CR, INR, USD, USD_M."""
    cleaned = value.strip().upper()
    if not _CURRENCY_RE.match(cleaned):
        raise ValueError(
            "Invalid currency code. Use uppercase letters with optional unit suffix (e.g., 'INR_CR', 'INR', 'USD', 'USD_M')."
        )
    return cleaned


def validate_date_pair(start_date: Optional[date], end_date: Optional[date]) -> None:
    """Ensure start_date and end_date are either both unset or form a valid range (start < end)."""
    if (start_date is None) ^ (end_date is None):
        raise ValueError("Both start_date and end_date must be provided together, or neither.")
    if start_date is not None and end_date is not None and start_date >= end_date:
        raise ValueError("start_date must be earlier than end_date.")


class FinancialYearCreateRequest(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",  # Reject client-supplied company_id / owner_user_id / id
        json_schema_extra={
            "example": {
                "fiscal_year": "FY 2025-26",
                "start_date": "2025-04-01",
                "end_date": "2026-03-31",
                "currency": "INR_CR",
            }
        },
    )

    fiscal_year: str = Field(..., min_length=4, max_length=32, description="Fiscal year label (e.g., 'FY 2025-26').")
    start_date: Optional[date] = Field(default=None, description="Inclusive period start date (YYYY-MM-DD).")
    end_date: Optional[date] = Field(default=None, description="Inclusive period end date (YYYY-MM-DD).")
    currency: str = Field(default="INR_CR", min_length=2, max_length=16, description="Reporting currency/unit code.")

    @field_validator("fiscal_year", mode="after")
    @classmethod
    def _check_fiscal_year(cls, value: str) -> str:
        return normalize_fiscal_year(value)

    @field_validator("currency", mode="after")
    @classmethod
    def _check_currency(cls, value: str) -> str:
        return normalize_currency(value)

    @model_validator(mode="after")
    def _check_dates(self) -> "FinancialYearCreateRequest":
        validate_date_pair(self.start_date, self.end_date)
        return self


class FinancialYearUpdateRequest(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",  # Reject client-supplied company_id / owner_user_id / id
        json_schema_extra={
            "example": {
                "start_date": "2025-04-01",
                "end_date": "2026-03-31",
                "currency": "INR_CR",
            }
        },
    )

    fiscal_year: Optional[str] = Field(default=None, min_length=4, max_length=32)
    start_date: Optional[date] = Field(default=None)
    end_date: Optional[date] = Field(default=None)
    currency: Optional[str] = Field(default=None, min_length=2, max_length=16)

    @field_validator("fiscal_year", mode="after")
    @classmethod
    def _check_fiscal_year(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return normalize_fiscal_year(value)

    @field_validator("currency", mode="after")
    @classmethod
    def _check_currency(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return normalize_currency(value)


class FinancialYearResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    company_id: int
    fiscal_year: str
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    currency: str
    created_at: datetime
