"""Pydantic v2 schemas for Saved Scenario APIs (Phase 8B.5).

Matches the exact 8 scenario driver keys from `src/utils/scenarioEngine.js`
and `src/services/scenarioRepository.js` (`DEFAULT_SCENARIO_INPUTS`).
"""

import math
from datetime import datetime
from typing import Annotated, Any, Dict, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.financial_year import normalize_fiscal_year

# Bounds allow severe stress tests (-100% full wipeout / reduction up to +500% shock)
# while rejecting nonsensical or overflow inputs.
PCT_MIN = -100.0
PCT_MAX = 500.0

DEFAULT_ASSUMPTIONS: Dict[str, float] = {
    "revenueGrowthPct": 0.0,
    "cogsShiftPct": 0.0,
    "opexShiftPct": 0.0,
    "financeCostShiftPct": 0.0,
    "debtChangePct": 0.0,
    "currentAssetsChangePct": 0.0,
    "currentLiabilitiesChangePct": 0.0,
    "capexChangePct": 0.0,
}


def _validate_pct_input(value: Any) -> Any:
    """Reject booleans, NaN, Infinity, and malformed non-numeric tokens."""
    if value is None:
        raise ValueError("Assumption values cannot be null; omit unused keys or pass 0.")
    if isinstance(value, bool):
        raise ValueError("Boolean values are not valid numeric percentage assumptions.")
    if isinstance(value, (int, float)):
        if not math.isfinite(value):
            raise ValueError("Assumption value must be a finite number (NaN/Infinity rejected).")
        return float(value)
    if isinstance(value, str):
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Assumption value cannot be empty.")
        try:
            parsed = float(cleaned)
        except ValueError:
            raise ValueError("Assumption value must be a valid finite number.")
        if not math.isfinite(parsed):
            raise ValueError("Assumption value must be a finite number (NaN/Infinity rejected).")
        return parsed
    raise ValueError("Assumption value must be a valid finite number.")


PctDriver = Annotated[
    Optional[float],
    Field(default=None, ge=PCT_MIN, le=PCT_MAX, allow_inf_nan=False),
]


class ScenarioAssumptions(BaseModel):
    """Exact 8 percentage-shift drivers used by FinSight Phase 6 Scenario Engine."""

    model_config = ConfigDict(
        extra="forbid",  # Prevents unknown keys & oversized arbitrary JSON payloads
    )

    revenueGrowthPct: PctDriver = Field(
        default=None, description="Revenue growth / decline percentage shift (-100 to 500)."
    )
    cogsShiftPct: PctDriver = Field(
        default=None, description="COGS cost efficiency / inflation percentage shift (-100 to 500)."
    )
    opexShiftPct: PctDriver = Field(
        default=None, description="Operating expenses percentage shift (-100 to 500)."
    )
    financeCostShiftPct: PctDriver = Field(
        default=None, description="Finance costs / interest percentage shift (-100 to 500)."
    )
    debtChangePct: PctDriver = Field(
        default=None, description="Total debt percentage change (-100 to 500)."
    )
    currentAssetsChangePct: PctDriver = Field(
        default=None, description="Non-cash current assets percentage change (-100 to 500)."
    )
    currentLiabilitiesChangePct: PctDriver = Field(
        default=None, description="Operating current liabilities percentage change (-100 to 500)."
    )
    capexChangePct: PctDriver = Field(
        default=None, description="Capital expenditure percentage change (-100 to 500)."
    )

    @field_validator("*", mode="before")
    @classmethod
    def _check_numeric(cls, value: Any) -> Any:
        return _validate_pct_input(value)

    def to_full_dict(self) -> Dict[str, float]:
        """Return all 8 keys, defaulting omitted drivers to 0.0 (preserving explicit values)."""
        provided = self.model_dump(exclude_unset=True)
        return {key: float(provided.get(key, default)) for key, default in DEFAULT_ASSUMPTIONS.items()}

    def to_patch_dict(self) -> Dict[str, float]:
        """Return only explicitly supplied keys for partial update merging."""
        return {key: float(val) for key, val in self.model_dump(exclude_unset=True).items()}


class SavedScenarioCreateRequest(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",  # Rejects client-supplied owner_user_id / company_id / id
        json_schema_extra={
            "example": {
                "name": "Optimistic FY26 Expansion",
                "base_fiscal_year": "FY 2025-26",
                "assumptions_json": {
                    "revenueGrowthPct": 12,
                    "cogsShiftPct": -3,
                    "opexShiftPct": -2,
                    "financeCostShiftPct": -10,
                    "debtChangePct": -10,
                    "currentAssetsChangePct": 8,
                    "currentLiabilitiesChangePct": -4,
                    "capexChangePct": 10,
                },
            }
        },
    )

    name: str = Field(..., min_length=1, max_length=140, description="Descriptive scenario label.")
    base_fiscal_year: str = Field(
        ...,
        min_length=4,
        max_length=32,
        description="Base fiscal year label (e.g., 'FY 2025-26').",
    )
    assumptions_json: ScenarioAssumptions = Field(
        default_factory=ScenarioAssumptions,
        description="Scenario percentage-shift assumptions (omitted keys default to 0).",
    )

    @field_validator("base_fiscal_year", mode="after")
    @classmethod
    def _check_fy(cls, value: str) -> str:
        return normalize_fiscal_year(value)


class SavedScenarioUpdateRequest(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",  # Prevents changing owner_user_id / company_id / id
        json_schema_extra={
            "example": {
                "name": "Revised Optimistic Case",
                "assumptions_json": {
                    "revenueGrowthPct": 15,
                    "debtChangePct": -12,
                },
            }
        },
    )

    name: Optional[str] = Field(default=None, min_length=1, max_length=140)
    base_fiscal_year: Optional[str] = Field(default=None, min_length=4, max_length=32)
    assumptions_json: Optional[ScenarioAssumptions] = Field(default=None)

    @field_validator("base_fiscal_year", mode="after")
    @classmethod
    def _check_fy(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return normalize_fiscal_year(value)


class SavedScenarioResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    owner_user_id: int
    company_id: int
    base_fiscal_year: str
    name: str
    assumptions_json: Dict[str, float]
    created_at: datetime
    updated_at: datetime
