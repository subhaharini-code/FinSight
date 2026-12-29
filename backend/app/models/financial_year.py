"""Financial Year record linking a Company to its 1:1 financial statements."""

from datetime import date
from typing import Optional, TYPE_CHECKING

from sqlalchemy import Date, ForeignKey, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, CreatedAtMixin

if TYPE_CHECKING:
    from app.models.company import Company
    from app.models.statements import IncomeStatement, BalanceSheet, CashFlowStatement


class FinancialYear(CreatedAtMixin, Base):
    __tablename__ = "financial_years"
    __table_args__ = (
        UniqueConstraint("company_id", "fiscal_year", name="uq_financial_years_company_fiscal_year"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    company_id: Mapped[int] = mapped_column(
        ForeignKey("companies.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    fiscal_year: Mapped[str] = mapped_column(String(32), nullable=False)
    start_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    end_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    currency: Mapped[str] = mapped_column(String(16), nullable=False, default="INR_CR")

    # Relationships: 1 FinancialYear -> 1 of each statement
    company: Mapped["Company"] = relationship(back_populates="financial_years")
    income_statement: Mapped[Optional["IncomeStatement"]] = relationship(
        back_populates="financial_year",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    balance_sheet: Mapped[Optional["BalanceSheet"]] = relationship(
        back_populates="financial_year",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True,
    )
    cash_flow_statement: Mapped[Optional["CashFlowStatement"]] = relationship(
        back_populates="financial_year",
        uselist=False,
        cascade="all, delete-orphan",
        passive_deletes=True,
    )

    def __repr__(self) -> str:
        return f"<FinancialYear id={self.id} company={self.company_id} fy={self.fiscal_year!r}>"
