import uuid
from datetime import date
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    Date,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    UniqueConstraint,
    Uuid,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base, TimestampMixin
from app.models.enums import DataSourceType, ValidationStatus


class Company(TimestampMixin, Base):
    __tablename__ = "companies"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    organization_id: Mapped[str] = mapped_column(
        String(64), default="default", nullable=False, index=True
    )

    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    country: Mapped[str] = mapped_column(String(2), nullable=False, index=True)
    sector: Mapped[str] = mapped_column(String(64), nullable=False, index=True)
    city: Mapped[str | None] = mapped_column(String(120), nullable=True)
    website: Mapped[str | None] = mapped_column(String(500), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    founded_year: Mapped[int | None] = mapped_column(Integer, nullable=True)
    employee_count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    currency: Mapped[str] = mapped_column(String(3), default="XOF", nullable=False)

    # Data provenance
    source_name: Mapped[str] = mapped_column(String(255), default="Manual Entry", nullable=False)
    source_type: Mapped[str] = mapped_column(
        String(32), default=DataSourceType.MANUAL.value, nullable=False
    )
    source_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    validation_status: Mapped[str] = mapped_column(
        String(32), default=ValidationStatus.PENDING.value, nullable=False
    )
    is_synthetic: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    financial_records: Mapped[list["FinancialRecord"]] = relationship(
        back_populates="company",
        cascade="all, delete-orphan",
        order_by="FinancialRecord.fiscal_year.desc()",
    )


class FinancialRecord(TimestampMixin, Base):
    __tablename__ = "financial_records"
    __table_args__ = (
        UniqueConstraint("company_id", "fiscal_year", name="uq_financial_records_company_year"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    company_id: Mapped[uuid.UUID] = mapped_column(
        Uuid,
        ForeignKey("companies.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    fiscal_year: Mapped[int] = mapped_column(Integer, nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="XOF", nullable=False)

    # Financial metrics (None = missing data, never coerced to 0)
    revenue: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    ebitda: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    net_income: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    total_assets: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    total_debt: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    cash: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    equity: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)
    capex: Mapped[Decimal | None] = mapped_column(Numeric(18, 2), nullable=True)

    # Data provenance
    source_name: Mapped[str] = mapped_column(String(255), default="Manual Entry", nullable=False)
    source_type: Mapped[str] = mapped_column(
        String(32), default=DataSourceType.MANUAL.value, nullable=False
    )
    source_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    validation_status: Mapped[str] = mapped_column(
        String(32), default=ValidationStatus.PENDING.value, nullable=False
    )

    company: Mapped[Company] = relationship(back_populates="financial_records")
