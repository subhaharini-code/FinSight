"""Export all SQLAlchemy models so Alembic autogenerate detects every table."""

from app.models.user import User
from app.models.company import Company
from app.models.financial_year import FinancialYear
from app.models.statements import IncomeStatement, BalanceSheet, CashFlowStatement
from app.models.workspace import SavedScenario, ReportMetadata

__all__ = [
    "User",
    "Company",
    "FinancialYear",
    "IncomeStatement",
    "BalanceSheet",
    "CashFlowStatement",
    "SavedScenario",
    "ReportMetadata",
]
