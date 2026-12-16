"""create ai_analyses table

Revision ID: 20261216_0004
Revises: 20261216_0003
Create Date: 2026-12-16 11:15:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

# revision identifiers, used by Alembic.
revision: str = "20261216_0004"
down_revision: str | Sequence[str] | None = "20261216_0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "ai_analyses",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("company_id", sa.Uuid(), nullable=False),
        sa.Column("analysis_type", sa.String(length=32), nullable=False),
        sa.Column("provider_name", sa.String(length=64), nullable=False),
        sa.Column("model_name", sa.String(length=120), nullable=False),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("business_model", sa.Text(), nullable=False),
        sa.Column("competitive_position", sa.Text(), nullable=False),
        sa.Column("growth_opportunities", sa.JSON(), nullable=False),
        sa.Column("operational_risks", sa.JSON(), nullable=False),
        sa.Column("strategic_signals", sa.JSON(), nullable=False),
        sa.Column("sources", sa.JSON(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["company_id"], ["companies.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_ai_analyses_company_id", "ai_analyses", ["company_id"], unique=False)


def downgrade() -> None:
    op.drop_index("ix_ai_analyses_company_id", table_name="ai_analyses")
    op.drop_table("ai_analyses")
