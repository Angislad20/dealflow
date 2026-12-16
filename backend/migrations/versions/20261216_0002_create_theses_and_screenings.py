"""create investment_theses, screening_runs and screening_results tables

Revision ID: 20261216_0002
Revises: 20261216_0001
Create Date: 2026-12-16 07:35:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "20261216_0002"
down_revision: str | Sequence[str] | None = "20261216_0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "investment_theses",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("organization_id", sa.String(length=64), nullable=False),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False),
        sa.Column("target_countries", sa.JSON(), nullable=False),
        sa.Column("target_sectors", sa.JSON(), nullable=False),
        sa.Column("min_revenue", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("max_revenue", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("min_ebitda", sa.Numeric(precision=18, scale=2), nullable=True),
        sa.Column("min_ebitda_margin", sa.Numeric(precision=6, scale=2), nullable=True),
        sa.Column("min_revenue_growth", sa.Numeric(precision=6, scale=2), nullable=True),
        sa.Column("max_debt_to_ebitda", sa.Numeric(precision=6, scale=2), nullable=True),
        sa.Column("min_employees", sa.Integer(), nullable=True),
        sa.Column("min_years_operating", sa.Integer(), nullable=True),
        sa.Column("require_verified_data", sa.Boolean(), nullable=False),
        sa.Column("exclude_flagged", sa.Boolean(), nullable=False),
        sa.Column("weight_financial", sa.Integer(), nullable=False),
        sa.Column("weight_operational", sa.Integer(), nullable=False),
        sa.Column("weight_strategic", sa.Integer(), nullable=False),
        sa.Column("weight_risk", sa.Integer(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_investment_theses_organization_id",
        "investment_theses",
        ["organization_id"],
        unique=False,
    )
    op.create_index("ix_investment_theses_name", "investment_theses", ["name"], unique=False)

    op.create_table(
        "screening_runs",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("organization_id", sa.String(length=64), nullable=False),
        sa.Column("thesis_id", sa.Uuid(), nullable=True),
        sa.Column("name", sa.String(length=255), nullable=False),
        sa.Column("thesis_name", sa.String(length=255), nullable=False),
        sa.Column("thesis_snapshot", sa.JSON(), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("companies_evaluated", sa.Integer(), nullable=False),
        sa.Column("average_score", sa.Numeric(precision=5, scale=2), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["thesis_id"], ["investment_theses.id"], ondelete="SET NULL"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_screening_runs_organization_id",
        "screening_runs",
        ["organization_id"],
        unique=False,
    )
    op.create_index("ix_screening_runs_thesis_id", "screening_runs", ["thesis_id"], unique=False)

    op.create_table(
        "screening_results",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("screening_run_id", sa.Uuid(), nullable=False),
        sa.Column("company_id", sa.Uuid(), nullable=False),
        sa.Column("company_name_snapshot", sa.String(length=255), nullable=False),
        sa.Column("country_snapshot", sa.String(length=2), nullable=False),
        sa.Column("sector_snapshot", sa.String(length=64), nullable=False),
        sa.Column("currency_snapshot", sa.String(length=3), nullable=False),
        sa.Column("rank", sa.Integer(), nullable=False),
        sa.Column("overall_score", sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column("financial_score", sa.Numeric(precision=5, scale=2), nullable=True),
        sa.Column("operational_score", sa.Numeric(precision=5, scale=2), nullable=True),
        sa.Column("strategic_score", sa.Numeric(precision=5, scale=2), nullable=True),
        sa.Column("risk_score", sa.Numeric(precision=5, scale=2), nullable=True),
        sa.Column("data_completeness", sa.Numeric(precision=5, scale=2), nullable=False),
        sa.Column("financial_snapshot", sa.JSON(), nullable=False),
        sa.Column("criteria_breakdown", sa.JSON(), nullable=False),
        sa.Column("strengths", sa.JSON(), nullable=False),
        sa.Column("weaknesses", sa.JSON(), nullable=False),
        sa.Column("missing_data", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["company_id"], ["companies.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["screening_run_id"], ["screening_runs.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_screening_results_screening_run_id",
        "screening_results",
        ["screening_run_id"],
        unique=False,
    )
    op.create_index(
        "ix_screening_results_company_id",
        "screening_results",
        ["company_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index("ix_screening_results_company_id", table_name="screening_results")
    op.drop_index("ix_screening_results_screening_run_id", table_name="screening_results")
    op.drop_table("screening_results")
    op.drop_index("ix_screening_runs_thesis_id", table_name="screening_runs")
    op.drop_index("ix_screening_runs_organization_id", table_name="screening_runs")
    op.drop_table("screening_runs")
    op.drop_index("ix_investment_theses_name", table_name="investment_theses")
    op.drop_index("ix_investment_theses_organization_id", table_name="investment_theses")
    op.drop_table("investment_theses")
