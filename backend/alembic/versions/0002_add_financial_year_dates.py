"""Add nullable start_date and end_date columns to financial_years (Phase 8B.3).

Revision ID: 0002_add_financial_year_dates
Revises: 0001_initial_schema
Create Date: 2026-12-29
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0002_add_financial_year_dates"
down_revision: Union[str, None] = "0001_initial_schema"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("financial_years", sa.Column("start_date", sa.Date(), nullable=True))
    op.add_column("financial_years", sa.Column("end_date", sa.Date(), nullable=True))


def downgrade() -> None:
    op.drop_column("financial_years", "end_date")
    op.drop_column("financial_years", "start_date")
