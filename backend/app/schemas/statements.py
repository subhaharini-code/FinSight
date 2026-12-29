"""Pydantic v2 schemas for Three Financial Statement APIs (Phase 8B.4).

Uses exact `Decimal` types matching SQLAlchemy `Numeric(18, 4)`.
Strictly distinguishes SQL NULL (`None`) from actual zero (`Decimal("0")`).
"""

from decimal import Decimal
from typing import Annotated, Any, List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


def _reject_bool_and_non_finite(value: Any) -> Any:
    """Reject Python booleans (which subclass int) and non-numeric artifacts."""
    if isinstance(value, bool):
        raise ValueError("Boolean values are not valid monetary figures.")
    return value


MoneyNonNegative = Annotated[
    Optional[Decimal],
    Field(default=None, ge=Decimal("0"), max_digits=18, decimal_places=4, allow_inf_nan=False),
]
MoneySigned = Annotated[
    Optional[Decimal],
    Field(default=None, max_digits=18, decimal_places=4, allow_inf_nan=False),
]


class StatementValidationSummary(BaseModel):
    status: Literal["valid", "warning", "error"]
    is_complete: bool
    missing_fields: List[str] = Field(default_factory=list)
    errors: List[str] = Field(default_factory=list)
    warnings: List[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# 1. Income Statement
# ---------------------------------------------------------------------------

class IncomeStatementUpsertRequest(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={
            "example": {
                "revenue": "248.6000",
                "cogs": "125.8000",
                "other_operating_income": "6.8000",
                "operating_expenses": "76.4000",
                "depreciation_amortization": "8.3000",
                "finance_costs": "6.5000",
                "tax_expense": "2.2000",
            }
        },
    )

    revenue: MoneyNonNegative = Field(
        default=None, description="Total operating revenue (non-negative; null = missing)."
    )
    cogs: MoneyNonNegative = Field(
        default=None, description="Cost of goods sold (non-negative; null = missing)."
    )
    other_operating_income: MoneyNonNegative = Field(
        default=None, description="Ancillary operating income (non-negative; null = missing)."
    )
    operating_expenses: MoneyNonNegative = Field(
        default=None, description="SG&A and operating expenses (non-negative; null = missing)."
    )
    depreciation_amortization: MoneyNonNegative = Field(
        default=None, description="Non-cash depreciation & amortization (non-negative; null = missing)."
    )
    finance_costs: MoneyNonNegative = Field(
        default=None, description="Interest expense and borrowing costs (non-negative; null = missing)."
    )
    tax_expense: MoneySigned = Field(
        default=None, description="Accrual income tax expense (negative = net tax credit; null = missing)."
    )

    @field_validator("*", mode="before")
    @classmethod
    def _reject_bool(cls, value: Any) -> Any:
        return _reject_bool_and_non_finite(value)


class IncomeStatementComputed(BaseModel):
    gross_profit: Optional[Decimal] = None
    ebitda: Optional[Decimal] = None
    ebit: Optional[Decimal] = None
    pbt: Optional[Decimal] = None
    pat: Optional[Decimal] = None


class IncomeStatementMargins(BaseModel):
    gross_margin_pct: Optional[Decimal] = None
    ebitda_margin_pct: Optional[Decimal] = None
    ebit_margin_pct: Optional[Decimal] = None
    net_margin_pct: Optional[Decimal] = None


class IncomeStatementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    financial_year_id: int
    revenue: Optional[Decimal] = None
    cogs: Optional[Decimal] = None
    other_operating_income: Optional[Decimal] = None
    operating_expenses: Optional[Decimal] = None
    depreciation_amortization: Optional[Decimal] = None
    finance_costs: Optional[Decimal] = None
    tax_expense: Optional[Decimal] = None
    computed: IncomeStatementComputed
    margins: IncomeStatementMargins
    validation: StatementValidationSummary


# ---------------------------------------------------------------------------
# 2. Balance Sheet
# ---------------------------------------------------------------------------

class BalanceSheetUpsertRequest(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={
            "example": {
                "cash_and_equivalents": "28.9000",
                "accounts_receivable": "32.7000",
                "inventory": "28.4000",
                "other_current_assets": "0.0000",
                "property_plant_equipment": "112.6000",
                "other_non_current_assets": "15.2000",
                "accounts_payable": "13.8000",
                "short_term_debt": "20.6000",
                "other_current_liabilities": "5.5000",
                "long_term_debt": "48.1000",
                "other_non_current_liabilities": "0.0000",
                "share_capital": "25.0000",
                "retained_earnings": "86.8000",
                "other_equity": "18.0000",
            }
        },
    )

    cash_and_equivalents: MoneyNonNegative = Field(
        default=None, description="Cash on hand, bank balances & liquid deposits (non-negative)."
    )
    accounts_receivable: MoneyNonNegative = Field(
        default=None, description="Trade receivables due within 12 months (non-negative)."
    )
    inventory: MoneyNonNegative = Field(
        default=None, description="Raw materials, WIP & finished goods (non-negative)."
    )
    other_current_assets: MoneyNonNegative = Field(
        default=None, description="Prepayments & other short-term assets (non-negative)."
    )
    property_plant_equipment: MoneyNonNegative = Field(
        default=None, description="Net carrying value of tangible fixed assets (non-negative)."
    )
    other_non_current_assets: MoneyNonNegative = Field(
        default=None, description="Intangibles, long-term investments & other non-current assets (non-negative)."
    )
    accounts_payable: MoneyNonNegative = Field(
        default=None, description="Trade payables owed to suppliers (non-negative)."
    )
    short_term_debt: MoneyNonNegative = Field(
        default=None, description="Short-term borrowings & current debt maturities (non-negative)."
    )
    other_current_liabilities: MoneyNonNegative = Field(
        default=None, description="Accruals, customer advances & statutory dues (non-negative)."
    )
    long_term_debt: MoneyNonNegative = Field(
        default=None, description="Term loans, debentures & non-current borrowings (non-negative)."
    )
    other_non_current_liabilities: MoneyNonNegative = Field(
        default=None, description="Lease obligations, provisions & deferred tax (non-negative)."
    )
    share_capital: MoneyNonNegative = Field(
        default=None, description="Paid-up equity & preference share capital (non-negative)."
    )
    retained_earnings: MoneySigned = Field(
        default=None, description="Accumulated undistributed profits (may be negative)."
    )
    other_equity: MoneySigned = Field(
        default=None, description="Reserves, securities premium & OCI (may be negative)."
    )

    @field_validator("*", mode="before")
    @classmethod
    def _reject_bool(cls, value: Any) -> Any:
        return _reject_bool_and_non_finite(value)


class BalanceSheetComputed(BaseModel):
    total_current_assets: Optional[Decimal] = None
    total_non_current_assets: Optional[Decimal] = None
    total_assets: Optional[Decimal] = None
    total_current_liabilities: Optional[Decimal] = None
    total_non_current_liabilities: Optional[Decimal] = None
    total_liabilities: Optional[Decimal] = None
    total_equity: Optional[Decimal] = None
    total_liabilities_and_equity: Optional[Decimal] = None
    total_debt: Optional[Decimal] = None
    balance_difference: Optional[Decimal] = None
    is_balanced: Optional[bool] = None
    tolerance: Decimal


class BalanceSheetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    financial_year_id: int
    cash_and_equivalents: Optional[Decimal] = None
    accounts_receivable: Optional[Decimal] = None
    inventory: Optional[Decimal] = None
    other_current_assets: Optional[Decimal] = None
    property_plant_equipment: Optional[Decimal] = None
    other_non_current_assets: Optional[Decimal] = None
    accounts_payable: Optional[Decimal] = None
    short_term_debt: Optional[Decimal] = None
    other_current_liabilities: Optional[Decimal] = None
    long_term_debt: Optional[Decimal] = None
    other_non_current_liabilities: Optional[Decimal] = None
    share_capital: Optional[Decimal] = None
    retained_earnings: Optional[Decimal] = None
    other_equity: Optional[Decimal] = None
    computed: BalanceSheetComputed
    validation: StatementValidationSummary


# ---------------------------------------------------------------------------
# 3. Cash Flow Statement (Indirect Method)
# ---------------------------------------------------------------------------

class CashFlowStatementUpsertRequest(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        json_schema_extra={
            "example": {
                "pbt": "38.4000",
                "depreciation_amortization": "8.3000",
                "working_capital_changes": "-2.3000",
                "taxes_paid": "2.6000",
                "capex": "17.1000",
                "net_investments": "-3.5000",
                "other_investing": "0.8000",
                "borrowings_raised": "4.0000",
                "debt_repaid": "15.5000",
                "equity_issued": "0.0000",
                "dividends": "3.5000",
                "opening_cash": "21.9000",
                "closing_cash": "28.9000",
            }
        },
    )

    pbt: MoneySigned = Field(
        default=None, description="Net Profit Before Tax starting point (Indirect Method; may be negative)."
    )
    depreciation_amortization: MoneyNonNegative = Field(
        default=None, description="Non-cash D&A added back to PBT (non-negative)."
    )
    working_capital_changes: MoneySigned = Field(
        default=None, description="Positive = cash inflow; negative = cash tied up in working capital."
    )
    taxes_paid: MoneyNonNegative = Field(
        default=None, description="Cash taxes paid entered as positive outflow (subtracted to derive OCF)."
    )
    capex: MoneyNonNegative = Field(
        default=None, description="Capital expenditure entered as positive outflow (subtracted in ICF)."
    )
    net_investments: MoneySigned = Field(
        default=None, description="Positive = net investment proceeds; negative = net purchases."
    )
    other_investing: MoneySigned = Field(
        default=None, description="Other investing cash flows (positive inflow / negative outflow)."
    )
    borrowings_raised: MoneyNonNegative = Field(
        default=None, description="New debt issued / borrowings raised (non-negative inflow)."
    )
    debt_repaid: MoneyNonNegative = Field(
        default=None, description="Principal repayments entered as positive outflow (subtracted in FCF)."
    )
    equity_issued: MoneyNonNegative = Field(
        default=None, description="Fresh equity proceeds raised (non-negative inflow)."
    )
    dividends: MoneyNonNegative = Field(
        default=None, description="Cash dividends paid entered as positive outflow (subtracted in FCF)."
    )
    opening_cash: MoneyNonNegative = Field(
        default=None, description="Opening cash & cash equivalents balance (non-negative)."
    )
    closing_cash: MoneyNonNegative = Field(
        default=None, description="Reported closing cash & equivalents (non-negative; reconciled against calculated)."
    )

    @field_validator("*", mode="before")
    @classmethod
    def _reject_bool(cls, value: Any) -> Any:
        return _reject_bool_and_non_finite(value)


class CashFlowStatementComputed(BaseModel):
    operating_cash_flow: Optional[Decimal] = None
    investing_cash_flow: Optional[Decimal] = None
    financing_cash_flow: Optional[Decimal] = None
    net_change_in_cash: Optional[Decimal] = None
    calculated_closing_cash: Optional[Decimal] = None
    closing_cash_difference: Optional[Decimal] = None
    is_closing_cash_reconciled: Optional[bool] = None
    balance_sheet_cash: Optional[Decimal] = None
    cash_vs_balance_sheet_diff: Optional[Decimal] = None
    is_cash_consistent_with_balance_sheet: Optional[bool] = None
    income_statement_pbt: Optional[Decimal] = None
    pbt_vs_income_statement_diff: Optional[Decimal] = None
    tax_timing_difference: Optional[Decimal] = None
    tolerance: Decimal


class CashFlowStatementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    financial_year_id: int
    pbt: Optional[Decimal] = None
    depreciation_amortization: Optional[Decimal] = None
    working_capital_changes: Optional[Decimal] = None
    taxes_paid: Optional[Decimal] = None
    capex: Optional[Decimal] = None
    net_investments: Optional[Decimal] = None
    other_investing: Optional[Decimal] = None
    borrowings_raised: Optional[Decimal] = None
    debt_repaid: Optional[Decimal] = None
    equity_issued: Optional[Decimal] = None
    dividends: Optional[Decimal] = None
    opening_cash: Optional[Decimal] = None
    closing_cash: Optional[Decimal] = None
    computed: CashFlowStatementComputed
    validation: StatementValidationSummary
