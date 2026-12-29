"""Pure Decimal Accounting Engine for Phase 8B.4 — Three Financial Statements.

Mirrors `src/utils/threeStatements.js` using exact `decimal.Decimal` arithmetic
matching SQLAlchemy `Numeric(18, 4)` columns. Zero floating-point drift.

Rules:
- Missing values remain `None` (SQL NULL) and are NEVER coerced to `Decimal("0")`.
- Actual zeros (`Decimal("0.0000")`) are preserved distinctly from `None`.
- User-entered values are never modified or auto-balanced.
"""

from decimal import Decimal, ROUND_HALF_UP
from typing import Dict, List, Optional, Tuple

BALANCE_TOLERANCE = Decimal("0.05")
QUANT_MONEY = Decimal("0.0001")
QUANT_PCT = Decimal("0.01")


def _q(value: Optional[Decimal]) -> Optional[Decimal]:
    if value is None:
        return None
    return value.quantize(QUANT_MONEY, rounding=ROUND_HALF_UP)


def _sum_strict(values: List[Optional[Decimal]]) -> Optional[Decimal]:
    if any(v is None for v in values):
        return None
    total = Decimal("0")
    for v in values:
        total += v  # type: ignore[operator]
    return _q(total)


def _pct(numerator: Optional[Decimal], denominator: Optional[Decimal]) -> Optional[Decimal]:
    if numerator is None or denominator is None or denominator == 0:
        return None
    return ((numerator / denominator) * Decimal("100")).quantize(QUANT_PCT, rounding=ROUND_HALF_UP)


def _status(errors: List[str], warnings: List[str], missing_fields: List[str]) -> str:
    if errors:
        return "error"
    if missing_fields or warnings:
        return "warning"
    return "valid"


def compute_income_statement(values: Dict[str, Optional[Decimal]]) -> Dict:
    """Compute Income Statement subtotals, margins, and validation summary."""
    revenue = values.get("revenue")
    cogs = values.get("cogs")
    other_op_inc = values.get("other_operating_income")
    opex = values.get("operating_expenses")
    da = values.get("depreciation_amortization")
    finance_costs = values.get("finance_costs")
    tax = values.get("tax_expense")

    gross_profit = _q(revenue - cogs) if (revenue is not None and cogs is not None) else None
    ebitda = (
        _q(gross_profit + other_op_inc - opex)
        if (gross_profit is not None and other_op_inc is not None and opex is not None)
        else None
    )
    ebit = _q(ebitda - da) if (ebitda is not None and da is not None) else None
    pbt = _q(ebit - finance_costs) if (ebit is not None and finance_costs is not None) else None
    pat = _q(pbt - tax) if (pbt is not None and tax is not None) else None

    labels = [
        ("revenue", "Revenue"),
        ("cogs", "Cost of Goods Sold"),
        ("other_operating_income", "Other Operating Income"),
        ("operating_expenses", "Operating Expenses"),
        ("depreciation_amortization", "Depreciation and Amortization"),
        ("finance_costs", "Finance Costs"),
        ("tax_expense", "Tax Expense"),
    ]
    missing_fields = [label for key, label in labels if values.get(key) is None]
    errors: List[str] = []
    warnings: List[str] = []

    if missing_fields:
        warnings.append(
            f"Missing field(s): {', '.join(missing_fields)}. "
            "Subtotals requiring missing values are not assumed zero."
        )

    if revenue is not None and revenue > 0 and gross_profit is not None and gross_profit < 0:
        warnings.append("Gross Profit is negative (COGS exceeds Revenue). Verify direct cost entries.")

    return {
        "computed": {
            "gross_profit": gross_profit,
            "ebitda": ebitda,
            "ebit": ebit,
            "pbt": pbt,
            "pat": pat,
        },
        "margins": {
            "gross_margin_pct": _pct(gross_profit, revenue),
            "ebitda_margin_pct": _pct(ebitda, revenue),
            "ebit_margin_pct": _pct(ebit, revenue),
            "net_margin_pct": _pct(pat, revenue),
        },
        "validation": {
            "status": _status(errors, warnings, missing_fields),
            "is_complete": not missing_fields and not errors,
            "missing_fields": missing_fields,
            "errors": errors,
            "warnings": warnings,
        },
    }


def compute_balance_sheet(values: Dict[str, Optional[Decimal]]) -> Dict:
    """Compute Balance Sheet subtotals and strictly validate Assets = Liabilities + Equity."""
    total_current_assets = _sum_strict([
        values.get("cash_and_equivalents"),
        values.get("accounts_receivable"),
        values.get("inventory"),
        values.get("other_current_assets"),
    ])
    total_non_current_assets = _sum_strict([
        values.get("property_plant_equipment"),
        values.get("other_non_current_assets"),
    ])
    total_assets = _sum_strict([total_current_assets, total_non_current_assets])

    total_current_liabilities = _sum_strict([
        values.get("accounts_payable"),
        values.get("short_term_debt"),
        values.get("other_current_liabilities"),
    ])
    total_non_current_liabilities = _sum_strict([
        values.get("long_term_debt"),
        values.get("other_non_current_liabilities"),
    ])
    total_liabilities = _sum_strict([total_current_liabilities, total_non_current_liabilities])

    total_equity = _sum_strict([
        values.get("share_capital"),
        values.get("retained_earnings"),
        values.get("other_equity"),
    ])

    total_liabilities_and_equity = (
        _q(total_liabilities + total_equity)
        if (total_liabilities is not None and total_equity is not None)
        else None
    )

    total_debt = _sum_strict([values.get("short_term_debt"), values.get("long_term_debt")])

    labels = [
        ("cash_and_equivalents", "Cash and Cash Equivalents"),
        ("accounts_receivable", "Accounts Receivable"),
        ("inventory", "Inventory"),
        ("other_current_assets", "Other Current Assets"),
        ("property_plant_equipment", "Property, Plant and Equipment"),
        ("other_non_current_assets", "Other Non-current Assets"),
        ("accounts_payable", "Accounts Payable"),
        ("short_term_debt", "Short-term Debt"),
        ("other_current_liabilities", "Other Current Liabilities"),
        ("long_term_debt", "Long-term Debt"),
        ("other_non_current_liabilities", "Other Non-current Liabilities"),
        ("share_capital", "Share Capital"),
        ("retained_earnings", "Retained Earnings"),
        ("other_equity", "Other Equity"),
    ]
    missing_fields = [label for key, label in labels if values.get(key) is None]
    errors: List[str] = []
    warnings: List[str] = []

    is_balanced: Optional[bool] = None
    balance_difference: Optional[Decimal] = None

    if total_assets is not None and total_liabilities_and_equity is not None:
        balance_difference = _q(total_assets - total_liabilities_and_equity)
        is_balanced = abs(balance_difference) <= BALANCE_TOLERANCE
        if not is_balanced:
            errors.append(
                f"Balance Sheet out of balance by {abs(balance_difference)} "
                f"(Total Assets {total_assets} vs Liabilities + Equity {total_liabilities_and_equity})."
            )

    if missing_fields:
        warnings.append(
            f"Missing field(s): {', '.join(missing_fields)}. "
            "Missing values are not assumed zero."
        )

    return {
        "computed": {
            "total_current_assets": total_current_assets,
            "total_non_current_assets": total_non_current_assets,
            "total_assets": total_assets,
            "total_current_liabilities": total_current_liabilities,
            "total_non_current_liabilities": total_non_current_liabilities,
            "total_liabilities": total_liabilities,
            "total_equity": total_equity,
            "total_liabilities_and_equity": total_liabilities_and_equity,
            "total_debt": total_debt,
            "balance_difference": balance_difference,
            "is_balanced": is_balanced,
            "tolerance": BALANCE_TOLERANCE,
        },
        "validation": {
            "status": _status(errors, warnings, missing_fields),
            "is_complete": not missing_fields and not errors and is_balanced is True,
            "missing_fields": missing_fields,
            "errors": errors,
            "warnings": warnings,
        },
    }


def _reconcile_pair(
    actual: Optional[Decimal],
    expected: Optional[Decimal],
) -> Tuple[Optional[Decimal], Optional[bool]]:
    if actual is None or expected is None:
        return None, None
    diff = _q(actual - expected)
    return diff, abs(diff) <= BALANCE_TOLERANCE


def compute_cash_flow_statement(
    values: Dict[str, Optional[Decimal]],
    income_values: Optional[Dict[str, Optional[Decimal]]] = None,
    balance_cash: Optional[Decimal] = None,
) -> Dict:
    """Compute Indirect Cash Flow subtotals & cross-statement reconciliations."""
    pbt = values.get("pbt")
    da = values.get("depreciation_amortization")
    wc = values.get("working_capital_changes")
    taxes_paid = values.get("taxes_paid")

    capex = values.get("capex")
    net_investments = values.get("net_investments")
    other_investing = values.get("other_investing")

    borrowings = values.get("borrowings_raised")
    debt_repaid = values.get("debt_repaid")
    equity_issued = values.get("equity_issued")
    dividends = values.get("dividends")

    opening_cash = values.get("opening_cash")
    entered_closing_cash = values.get("closing_cash")

    # Indirect Method — positive outflows (taxes_paid, capex, debt_repaid, dividends) are subtracted
    operating_cash_flow = (
        _q(pbt + da + wc - taxes_paid)
        if all(v is not None for v in (pbt, da, wc, taxes_paid))
        else None
    )
    investing_cash_flow = (
        _q(-capex + net_investments + other_investing)
        if all(v is not None for v in (capex, net_investments, other_investing))
        else None
    )
    financing_cash_flow = (
        _q(borrowings - debt_repaid + equity_issued - dividends)
        if all(v is not None for v in (borrowings, debt_repaid, equity_issued, dividends))
        else None
    )

    net_change_in_cash = _sum_strict([operating_cash_flow, investing_cash_flow, financing_cash_flow])
    calculated_closing_cash = (
        _q(opening_cash + net_change_in_cash)
        if (opening_cash is not None and net_change_in_cash is not None)
        else None
    )

    labels = [
        ("pbt", "Profit Before Tax"),
        ("depreciation_amortization", "Depreciation and Amortization"),
        ("working_capital_changes", "Working Capital Changes"),
        ("taxes_paid", "Taxes Paid"),
        ("capex", "Capital Expenditure"),
        ("net_investments", "Net Investments"),
        ("other_investing", "Other Investing Activities"),
        ("borrowings_raised", "Borrowings Raised"),
        ("debt_repaid", "Debt Repaid"),
        ("equity_issued", "Equity Issued"),
        ("dividends", "Dividends Paid"),
        ("opening_cash", "Opening Cash"),
        ("closing_cash", "Closing Cash"),
    ]
    missing_fields = [label for key, label in labels if values.get(key) is None]
    errors: List[str] = []
    warnings: List[str] = []

    # 1. Entered closing cash vs calculated closing cash
    closing_cash_diff, is_closing_cash_reconciled = _reconcile_pair(
        entered_closing_cash, calculated_closing_cash
    )
    if is_closing_cash_reconciled is False:
        errors.append(
            f"Entered Closing Cash ({entered_closing_cash}) does not match "
            f"calculated Closing Cash ({calculated_closing_cash}). Variance: {abs(closing_cash_diff)}."
        )

    # 2. Cash Flow Closing Cash vs Balance Sheet Cash (prefer calculated, fallback to entered)
    effective_closing = (
        calculated_closing_cash if calculated_closing_cash is not None else entered_closing_cash
    )
    bs_cash_diff, is_cash_consistent_with_bs = _reconcile_pair(effective_closing, balance_cash)
    if is_cash_consistent_with_bs is False:
        errors.append(
            f"Cash Flow Closing Cash ({effective_closing}) does not match "
            f"Balance Sheet Cash ({balance_cash}). Variance: {abs(bs_cash_diff)}."
        )

    # 3. Cross-statement check with Income Statement PBT & accrual vs cash tax timing difference
    is_pbt: Optional[Decimal] = None
    pbt_diff: Optional[Decimal] = None
    tax_timing_diff: Optional[Decimal] = None
    if income_values is not None:
        inc_res = compute_income_statement(income_values)
        is_pbt = inc_res["computed"]["pbt"]
        pbt_diff, pbt_ok = _reconcile_pair(pbt, is_pbt)
        if pbt_ok is False:
            warnings.append(
                f"Cash Flow PBT ({pbt}) differs from Income Statement PBT ({is_pbt}) "
                f"by {abs(pbt_diff)}."
            )
        accrual_tax = income_values.get("tax_expense")
        if accrual_tax is not None and taxes_paid is not None:
            tax_timing_diff = _q(accrual_tax - taxes_paid)

    if missing_fields:
        warnings.append(
            f"Missing field(s): {', '.join(missing_fields)}. "
            "Missing values are not assumed zero."
        )

    return {
        "computed": {
            "operating_cash_flow": operating_cash_flow,
            "investing_cash_flow": investing_cash_flow,
            "financing_cash_flow": financing_cash_flow,
            "net_change_in_cash": net_change_in_cash,
            "calculated_closing_cash": calculated_closing_cash,
            "closing_cash_difference": closing_cash_diff,
            "is_closing_cash_reconciled": is_closing_cash_reconciled,
            "balance_sheet_cash": _q(balance_cash),
            "cash_vs_balance_sheet_diff": bs_cash_diff,
            "is_cash_consistent_with_balance_sheet": is_cash_consistent_with_bs,
            "income_statement_pbt": is_pbt,
            "pbt_vs_income_statement_diff": pbt_diff,
            "tax_timing_difference": tax_timing_diff,
            "tolerance": BALANCE_TOLERANCE,
        },
        "validation": {
            "status": _status(errors, warnings, missing_fields),
            "is_complete": (
                not missing_fields
                and not errors
                and is_closing_cash_reconciled is not False
                and is_cash_consistent_with_bs is not False
            ),
            "missing_fields": missing_fields,
            "errors": errors,
            "warnings": warnings,
        },
    }
