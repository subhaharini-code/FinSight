"""Optional lightweight models for Saved Scenarios (Phase 6) and Report Metadata (Phase 7)."""

from typing import Any, Dict, Optional, TYPE_CHECKING

from sqlalchemy import ForeignKey, JSON, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.base import Base, CreatedAtMixin, TimestampMixin

if TYPE_CHECKING:
    from app.models.user import User
    from app.models.company import Company


class SavedScenario(TimestampMixin, Base):
    __tablename__ = "saved_scenarios"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    owner_user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    company_id: Mapped[int] = mapped_column(
        ForeignKey("companies.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    base_fiscal_year: Mapped[str] = mapped_column(String(32), nullable=False)
    name: Mapped[str] = mapped_column(String(140), nullable=False)
    assumptions_json: Mapped[Dict[str, Any]] = mapped_column(JSON, nullable=False)

    owner: Mapped["User"] = relationship(back_populates="saved_scenarios")
    company: Mapped["Company"] = relationship(back_populates="saved_scenarios")


class ReportMetadata(CreatedAtMixin, Base):
    __tablename__ = "report_metadata"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    owner_user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    company_id: Mapped[int] = mapped_column(
        ForeignKey("companies.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    fiscal_year: Mapped[str] = mapped_column(String(32), nullable=False)
    report_type: Mapped[str] = mapped_column(String(64), nullable=False)
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)

    owner: Mapped["User"] = relationship(back_populates="reports")
    company: Mapped["Company"] = relationship(back_populates="reports")
