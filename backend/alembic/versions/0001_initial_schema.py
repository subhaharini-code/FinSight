"""Initial FinSight Phase 8A schema: users, companies, financial_years, statements, scenarios, reports.

Revision ID: 0001_initial_schema
Revises: None
Create Date: 2026-12-29
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0001_initial_schema"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

MONEY = sa.Numeric(precision=18, scale=4)


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("email", sa.String(length=255), nullable=False),
        sa.Column("hashed_password", sa.String(length=255), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_users")),
        sa.UniqueConstraint("email", name=op.f("uq_users_email")),
    )
    op.create_index(op.f("ix_users_email"), "users", ["email"], unique=True)

    op.create_table(
        "companies",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("owner_user_id", sa.Integer(), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=False),
        sa.Column("industry", sa.String(length=120), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("location", sa.String(length=150), nullable=True),
        sa.Column("incorporation_year", sa.Integer(), nullable=True),
        sa.Column("website", sa.String(length=255), nullable=True),
        sa.Column("ticker", sa.String(length=16), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["owner_user_id"],
            ["users.id"],
            name=op.f("fk_companies_owner_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_companies")),
    )
    op.create_index(op.f("ix_companies_owner_user_id"), "companies", ["owner_user_id"], unique=False)
    op.create_index(op.f("ix_companies_name"), "companies", ["name"], unique=False)
    op.create_index(op.f("ix_companies_industry"), "companies", ["industry"], unique=False)

    op.create_table(
        "financial_years",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("company_id", sa.Integer(), nullable=False),
        sa.Column("fiscal_year", sa.String(length=32), nullable=False),
        sa.Column("currency", sa.String(length=16), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(
            ["company_id"],
            ["companies.id"],
            name=op.f("fk_financial_years_company_id_companies"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_financial_years")),
        sa.UniqueConstraint("company_id", "fiscal_year", name="uq_financial_years_company_fiscal_year"),
    )
    op.create_index(op.f("ix_financial_years_company_id"), "financial_years", ["company_id"], unique=False)

    op.create_table(
        "income_statements",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("financial_year_id", sa.Integer(), nullable=False),
        sa.Column("revenue", MONEY, nullable=True),
        sa.Column("cogs", MONEY, nullable=True),
        sa.Column("other_operating_income", MONEY, nullable=True),
        sa.Column("operating_expenses", MONEY, nullable=True),
        sa.Column("depreciation_amortization", MONEY, nullable=True),
        sa.Column("finance_costs", MONEY, nullable=True),
        sa.Column("tax_expense", MONEY, nullable=True),
        sa.ForeignKeyConstraint(
            ["financial_year_id"],
            ["financial_years.id"],
            name=op.f("fk_income_statements_financial_year_id_financial_years"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_income_statements")),
        sa.UniqueConstraint("financial_year_id", name=op.f("uq_income_statements_financial_year_id")),
    )
    op.create_index(op.f("ix_income_statements_financial_year_id"), "income_statements", ["financial_year_id"], unique=True)

    op.create_table(
        "balance_sheets",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("financial_year_id", sa.Integer(), nullable=False),
        sa.Column("cash_and_equivalents", MONEY, nullable=True),
        sa.Column("accounts_receivable", MONEY, nullable=True),
        sa.Column("inventory", MONEY, nullable=True),
        sa.Column("other_current_assets", MONEY, nullable=True),
        sa.Column("property_plant_equipment", MONEY, nullable=True),
        sa.Column("other_non_current_assets", MONEY, nullable=True),
        sa.Column("accounts_payable", MONEY, nullable=True),
        sa.Column("short_term_debt", MONEY, nullable=True),
        sa.Column("other_current_liabilities", MONEY, nullable=True),
        sa.Column("long_term_debt", MONEY, nullable=True),
        sa.Column("other_non_current_liabilities", MONEY, nullable=True),
        sa.Column("share_capital", MONEY, nullable=True),
        sa.Column("retained_earnings", MONEY, nullable=True),
        sa.Column("other_equity", MONEY, nullable=True),
        sa.ForeignKeyConstraint(
            ["financial_year_id"],
            ["financial_years.id"],
            name=op.f("fk_balance_sheets_financial_year_id_financial_years"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_balance_sheets")),
        sa.UniqueConstraint("financial_year_id", name=op.f("uq_balance_sheets_financial_year_id")),
    )
    op.create_index(op.f("ix_balance_sheets_financial_year_id"), "balance_sheets", ["financial_year_id"], unique=True)

    op.create_table(
        "cash_flow_statements",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("financial_year_id", sa.Integer(), nullable=False),
        sa.Column("pbt", MONEY, nullable=True),
        sa.Column("depreciation_amortization", MONEY, nullable=True),
        sa.Column("working_capital_changes", MONEY, nullable=True),
        sa.Column("taxes_paid", MONEY, nullable=True),
        sa.Column("capex", MONEY, nullable=True),
        sa.Column("net_investments", MONEY, nullable=True),
        sa.Column("other_investing", MONEY, nullable=True),
        sa.Column("borrowings_raised", MONEY, nullable=True),
        sa.Column("debt_repaid", MONEY, nullable=True),
        sa.Column("equity_issued", MONEY, nullable=True),
        sa.Column("dividends", MONEY, nullable=True),
        sa.Column("opening_cash", MONEY, nullable=True),
        sa.Column("closing_cash", MONEY, nullable=True),
        sa.ForeignKeyConstraint(
            ["financial_year_id"],
            ["financial_years.id"],
            name=op.f("fk_cash_flow_statements_financial_year_id_financial_years"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_cash_flow_statements")),
        sa.UniqueConstraint("financial_year_id", name=op.f("uq_cash_flow_statements_financial_year_id")),
    )
    op.create_index(op.f("ix_cash_flow_statements_financial_year_id"), "cash_flow_statements", ["financial_year_id"], unique=True)

    op.create_table(
        "saved_scenarios",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("owner_user_id", sa.Integer(), nullable=False),
        sa.Column("company_id", sa.Integer(), nullable=False),
        sa.Column("base_fiscal_year", sa.String(length=32), nullable=False),
        sa.Column("name", sa.String(length=140), nullable=False),
        sa.Column("assumptions_json", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["company_id"], ["companies.id"], name=op.f("fk_saved_scenarios_company_id_companies"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["owner_user_id"], ["users.id"], name=op.f("fk_saved_scenarios_owner_user_id_users"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_saved_scenarios")),
    )
    op.create_index(op.f("ix_saved_scenarios_company_id"), "saved_scenarios", ["company_id"], unique=False)
    op.create_index(op.f("ix_saved_scenarios_owner_user_id"), "saved_scenarios", ["owner_user_id"], unique=False)

    op.create_table(
        "report_metadata",
        sa.Column("id", sa.Integer(), autoincrement=True, nullable=False),
        sa.Column("owner_user_id", sa.Integer(), nullable=False),
        sa.Column("company_id", sa.Integer(), nullable=False),
        sa.Column("fiscal_year", sa.String(length=32), nullable=False),
        sa.Column("report_type", sa.String(length=64), nullable=False),
        sa.Column("filename", sa.String(length=255), nullable=False),
        sa.Column("notes", sa.String(length=255), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["company_id"], ["companies.id"], name=op.f("fk_report_metadata_company_id_companies"), ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["owner_user_id"], ["users.id"], name=op.f("fk_report_metadata_owner_user_id_users"), ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_report_metadata")),
    )
    op.create_index(op.f("ix_report_metadata_company_id"), "report_metadata", ["company_id"], unique=False)
    op.create_index(op.f("ix_report_metadata_owner_user_id"), "report_metadata", ["owner_user_id"], unique=False)


def downgrade() -> None:
    op.drop_table("report_metadata")
    op.drop_table("saved_scenarios")
    op.drop_table("cash_flow_statements")
    op.drop_table("balance_sheets")
    op.drop_table("income_statements")
    op.drop_table("financial_years")
    op.drop_table("companies")
    op.drop_table("users")
