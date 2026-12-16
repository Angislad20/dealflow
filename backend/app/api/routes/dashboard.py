import uuid
from datetime import datetime
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import CurrentUser, get_current_user
from app.core.database import get_db
from app.models import Company, Deal, InvestmentThesis, ScreeningRun

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


class TopOpportunity(BaseModel):
    company_id: uuid.UUID
    screening_run_id: uuid.UUID
    company_name: str
    country: str
    sector: str
    rank: int
    overall_score: Decimal


class DashboardAlert(BaseModel):
    severity: str
    title: str
    detail: str
    href: str


class RecentScreening(BaseModel):
    id: uuid.UUID
    name: str
    thesis_name: str
    companies_evaluated: int
    average_score: Decimal | None
    created_at: datetime


class RecentDeal(BaseModel):
    id: uuid.UUID
    company_id: uuid.UUID
    company_name: str
    stage: str
    owner_name: str | None
    updated_at: datetime


class DashboardOverviewResponse(BaseModel):
    total_companies: int
    active_theses: int
    screenings_count: int
    active_pipeline_deals: int
    top_opportunities: list[TopOpportunity]
    alerts: list[DashboardAlert]
    recent_screenings: list[RecentScreening]
    recent_deals: list[RecentDeal]


@router.get("/overview", response_model=DashboardOverviewResponse)
async def get_dashboard_overview(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> DashboardOverviewResponse:
    org_id = current_user.organization_id
    total_companies = int(
        (
            await db.execute(
                select(func.count(Company.id)).where(Company.organization_id == org_id)
            )
        ).scalar_one()
    )
    active_theses = int(
        (
            await db.execute(
                select(func.count(InvestmentThesis.id)).where(
                    InvestmentThesis.organization_id == org_id,
                    InvestmentThesis.is_active.is_(True),
                )
            )
        ).scalar_one()
    )
    screenings_count = int(
        (
            await db.execute(
                select(func.count(ScreeningRun.id)).where(ScreeningRun.organization_id == org_id)
            )
        ).scalar_one()
    )
    active_pipeline_deals = int(
        (
            await db.execute(
                select(func.count(Deal.id)).where(
                    Deal.organization_id == org_id,
                    Deal.stage != "rejected",
                )
            )
        ).scalar_one()
    )

    recent_runs = list(
        (
            await db.execute(
                select(ScreeningRun)
                .where(ScreeningRun.organization_id == org_id)
                .options(selectinload(ScreeningRun.results))
                .order_by(ScreeningRun.created_at.desc())
                .limit(5)
            )
        )
        .scalars()
        .all()
    )

    top_opportunities: list[TopOpportunity] = []
    if recent_runs:
        latest_run = recent_runs[0]
        for res in latest_run.results[:5]:
            top_opportunities.append(
                TopOpportunity(
                    company_id=res.company_id,
                    screening_run_id=latest_run.id,
                    company_name=res.company_name_snapshot,
                    country=res.country_snapshot,
                    sector=res.sector_snapshot,
                    rank=res.rank,
                    overall_score=res.overall_score,
                )
            )

    recent_deals_rows = list(
        (
            await db.execute(
                select(Deal)
                .where(Deal.organization_id == org_id)
                .options(selectinload(Deal.company))
                .order_by(Deal.updated_at.desc())
                .limit(5)
            )
        )
        .scalars()
        .all()
    )

    # Actionable alerts
    alerts: list[DashboardAlert] = []
    companies = list(
        (
            await db.execute(
                select(Company)
                .where(Company.organization_id == org_id)
                .options(selectinload(Company.financial_records))
            )
        )
        .scalars()
        .all()
    )
    for company in companies:
        if company.validation_status == "flagged":
            alerts.append(
                DashboardAlert(
                    severity="warning",
                    title=f"Données signalées : {company.name}",
                    detail="Vérification requise avant intégration en comité d'investissement.",
                    href=f"/companies/{company.id}",
                )
            )
        elif not company.financial_records or company.financial_records[0].ebitda is None:
            alerts.append(
                DashboardAlert(
                    severity="info",
                    title=f"Données financières incomplètes : {company.name}",
                    detail="Chiffre d'affaires ou EBITDA manquant sur le dernier exercice.",
                    href=f"/companies/{company.id}",
                )
            )

    if screenings_count == 0 and total_companies > 0:
        alerts.insert(
            0,
            DashboardAlert(
                severity="info",
                title="Aucun screening exécuté",
                detail=f"{total_companies} entreprise(s) prêtes à être évaluées selon une thèse.",
                href="/screening",
            ),
        )

    return DashboardOverviewResponse(
        total_companies=total_companies,
        active_theses=active_theses,
        screenings_count=screenings_count,
        active_pipeline_deals=active_pipeline_deals,
        top_opportunities=top_opportunities,
        alerts=alerts[:6],
        recent_screenings=[
            RecentScreening(
                id=run.id,
                name=run.name,
                thesis_name=run.thesis_name,
                companies_evaluated=run.companies_evaluated,
                average_score=run.average_score,
                created_at=run.created_at,
            )
            for run in recent_runs
        ],
        recent_deals=[
            RecentDeal(
                id=deal.id,
                company_id=deal.company_id,
                company_name=deal.company.name,
                stage=deal.stage,
                owner_name=deal.owner_name,
                updated_at=deal.updated_at,
            )
            for deal in recent_deals_rows
        ],
    )
