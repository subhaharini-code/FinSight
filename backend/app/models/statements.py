"""Income Statement, Balance Sheet, and Cash Flow Statement models.

All monetary fields use Numeric(18, 4) for exact decimal arithmetic (no float rounding drift)
and remain NULLABLE so missing values are never silently coerced to zero.
"""

from decimal import Decimal
from typing import Optional, TYPE_CHECKING

from sqlalchemy import ForeignKey, Numeric
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base

if TYPE_CHECKING:
    from app.models.financial_year import FinancialYear

MONEY = Numeric(18, 4)


class IncomeStatement(Base):
    __tablename__ = "income_statements"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    financial_year_id: Mapped[int] = mapped_column(
        ForeignKey("financial_years.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )

    revenue: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    cogs: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    other_operating_income: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    operating_expenses: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    depreciation_amortization: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    finance_costs: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    tax_expense: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)

    financial_year: Mapped["FinancialYear"] = relationship(back_populates="income_statement")


class BalanceSheet(Base):
    __tablename__ = "balance_sheets"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    financial_year_id: Mapped[int] = mapped_column(
        ForeignKey("financial_years.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )

    cash_and_equivalents: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    accounts_receivable: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    inventory: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    other_current_assets: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    property_plant_equipment: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    other_non_current_assets: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)

    accounts_payable: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    short_term_debt: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    other_current_liabilities: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    long_term_debt: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    other_non_current_liabilities: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)

    share_capital: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    retained_earnings: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    other_equity: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)

    financial_year: Mapped["FinancialYear"] = relationship(back_populates="balance_sheet")


class CashFlowStatement(Base):
    __tablename__ = "cash_flow_statements"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    financial_year_id: Mapped[int] = mapped_column(
        ForeignKey("financial_years.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )

    pbt: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    depreciation_amortization: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    working_capital_changes: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    taxes_paid: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)

    capex: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    net_investments: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    other_investing: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)

    borrowings_raised: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    debt_repaid: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    equity_issued: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    dividends: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)

    opening_cash: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)
    closing_cash: Mapped[Optional[Decimal]] = mapped_column(MONEY, nullable=True)

    financial_year: Mapped["FinancialYear"] = relationship(back_populates="cash_flow_statement")
