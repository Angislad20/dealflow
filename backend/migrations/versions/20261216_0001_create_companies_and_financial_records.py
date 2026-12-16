"""create companies and financial_records tables

Revision ID: 20261216_0001
Revises:
Create Date: 2026-12-16 06:50:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "20261216_0001"
down_revision: str | Sequence[str] | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "companies",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("organization_id", sa.String(length=64), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("country", sa.String(length=2), nullable=False),
        sa.Column("sector", sa.String(length=64), nullable=False),
        sa.Column("city", sa.String(length=120), nullable=True),
        sa.Column("website", sa.String(length=500), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("founded_year", sa.Integer(), nullable=True),
        sa.Column("employee_count", sa.Integer(), nullable=True),
        sa.Column("currency", sa.String(length=3), nullable=False),
        sa.Column("source_name", sa.String(length=255), nullable=False),
        sa.Column("source_type", sa.String(length=32), nullable=False),
        sa.Column("source_date", sa.Date(), nullable=True),
        sa.Column("validation_status", sa.String(length=32), nullable=False),
        sa.Column("is_synthetic", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_companies_organization_id", "companies", ["organization_id"], unique=False)
    op.create_index("ix_companies_name", "companies", ["name"], unique=False)
    op.create_index("ix_companies_country", "companies", ["country"], unique=False)
    op.create_index("ix_companies_sector", "companies", ["sector"], unique=False)

    op.create_table(
        "financial_records",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("company_id", sa.Uuid(), nullable=False),
        sa.Column("fiscal_year", sa.Integer(), nullable=False),
        sa.Column("currency", sa.String(length=3), nullable=False),
        sa.Column("revenue", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("ebitda", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("net_income", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("total_assets", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("total_debt", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("cash", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("equity", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("capex", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("source_name", sa.String(length=255), nullable=False),
        sa.Column("source_type", sa.String(length=32), nullable=False),
        sa.Column("source_date", sa.Date(), nullable=True),
        sa.Column("validation_status", sa.String(length=32), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["company_id"], ["companies.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("company_id", "fiscal_year", name="uq_financial_records_company_year"),
    )
    op.create_index(
        "ix_financial_records_company_id", "financial_records", ["company_id"], unique=False
    )


def downgrade() -> None:
    op.drop_index("ix_financial_records_company_id", table_name="financial_records")
    op.drop_table("financial_records")
    op.drop_index("ix_companies_sector", table_name="companies")
    op.drop_index("ix_companies_country", table_name="companies")
    op.drop_index("ix_companies_name", table_name="companies")
    op.drop_index("ix_companies_organization_id", table_name="companies")
    op.drop_table("companies")
