import uuid
from decimal import Decimal
from typing import Any

from sqlalchemy import JSON, Boolean, ForeignKey, Integer, Numeric, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, TimestampMixin


class InvestmentThesis(TimestampMixin, Base):
    __tablename__ = "investment_theses"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[str] = mapped_column(
        String(64), default="default", nullable=False, index=True
    )

    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Geographic & sector scope
    target_countries: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    target_sectors: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)

    # Financial criteria (None = criterion not enforced)
    min_revenue: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    max_revenue: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    min_ebitda: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    min_ebitda_margin: Mapped[Decimal | None] = mapped_column(Numeric(6, 2), nullable=True)
    min_revenue_growth: Mapped[Decimal | None] = mapped_column(Numeric(6, 2), nullable=True)
    max_debt_to_ebitda: Mapped[Decimal | None] = mapped_column(Numeric(6, 2), nullable=True)

    # Operational criteria
    min_employees: Mapped[int | None] = mapped_column(Integer, nullable=True)
    min_years_operating: Mapped[int | None] = mapped_column(Integer, nullable=True)

    # Data quality / risk criteria
    require_verified_data: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    exclude_flagged: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    # Scoring pillar weights (must sum to 100)
    weight_financial: Mapped[int] = mapped_column(Integer, default=35, nullable=False)
    weight_operational: Mapped[int] = mapped_column(Integer, default=20, nullable=False)
    weight_strategic: Mapped[int] = mapped_column(Integer, default=30, nullable=False)
    weight_risk: Mapped[int] = mapped_column(Integer, default=15, nullable=False)


class ScreeningRun(TimestampMixin, Base):
    __tablename__ = "screening_runs"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[str] = mapped_column(
        String(64), default="default", nullable=False, index=True
    )
    thesis_id: Mapped[uuid.UUID | None] = mapped_column(
        Uuid,
        ForeignKey("investment_theses.id", ondelete="SET NULL"),
        nullable=True,
        index=True,
    )

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    thesis_name: Mapped[str] = mapped_column(String(255), nullable=False)
    thesis_snapshot: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False)
    status: Mapped[str] = mapped_column(String(32), default="completed", nullable=False)
    companies_evaluated: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    average_score: Mapped[Decimal | None] = mapped_column(Numeric(5, 2), nullable=True)

    results: Mapped[list["ScreeningResult"]] = relationship(
        back_populates="screening_run",
        cascade="all, delete-orphan",
        order_by="ScreeningResult.rank.asc()",
    )


class ScreeningResult(TimestampMixin, Base):
    __tablename__ = "screening_results"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    screening_run_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("screening_runs.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    company_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("companies.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Immutable company snapshot at run time
    company_name_snapshot: Mapped[str] = mapped_column(String(255), nullable=False)
    country_snapshot: Mapped[str] = mapped_column(String(2), nullable=False)
    sector_snapshot: Mapped[str] = mapped_column(String(64), nullable=False)
    currency_snapshot: Mapped[str] = mapped_column(String(3), default="USD", nullable=False)

    rank: Mapped[int] = mapped_column(Integer, nullable=False)
    overall_score: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)
    financial_score: Mapped[Decimal | None] = mapped_column(Numeric(5, 2), nullable=True)
    operational_score: Mapped[Decimal | None] = mapped_column(Numeric(5, 2), nullable=True)
    strategic_score: Mapped[Decimal | None] = mapped_column(Numeric(5, 2), nullable=True)
    risk_score: Mapped[Decimal | None] = mapped_column(Numeric(5, 2), nullable=True)
    data_completeness: Mapped[Decimal] = mapped_column(Numeric(5, 2), nullable=False)

    financial_snapshot: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    criteria_breakdown: Mapped[list[dict[str, Any]]] = mapped_column(
        JSON, default=list, nullable=False
    )
    strengths: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    weaknesses: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)
    missing_data: Mapped[list[str]] = mapped_column(JSON, default=list, nullable=False)

    screening_run: Mapped[ScreeningRun] = relationship(back_populates="results")
