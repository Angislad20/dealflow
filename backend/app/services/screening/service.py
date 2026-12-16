import uuid
from decimal import Decimal

from sqlalchemy.ext.asyncio import AsyncSession

from app.models import InvestmentThesis, ScreeningResult, ScreeningRun, Sector
from app.repositories.screening import ScreeningRepository, ThesisRepository
from app.schemas.screening import (
    CompanyScreeningHistoryItem,
    ScreeningResultRead,
    ScreeningRunCreate,
    ScreeningRunDetail,
    ScreeningRunSummary,
    ThesisCreate,
    ThesisRead,
    ThesisUpdate,
)
from app.services.scoring.engine import ThesisConfig, evaluate_company, rank_evaluations


class ThesisService:
    def __init__(self, repository: ThesisRepository | None = None) -> None:
        self._repository = repository or ThesisRepository()

    async def list_theses(
        self, session: AsyncSession, *, organization_id: str = "default"
    ) -> list[ThesisRead]:
        theses = await self._repository.list_all(session, organization_id=organization_id)
        return [ThesisRead.model_validate(item) for item in theses]

    async def get_thesis(
        self,
        session: AsyncSession,
        thesis_id: uuid.UUID,
        *,
        organization_id: str = "default",
    ) -> ThesisRead | None:
        thesis = await self._repository.get_by_id(
            session, thesis_id, organization_id=organization_id
        )
        return ThesisRead.model_validate(thesis) if thesis is not None else None

    async def create_thesis(
        self,
        session: AsyncSession,
        payload: ThesisCreate,
        *,
        organization_id: str = "default",
    ) -> ThesisRead:
        thesis = await self._repository.create(session, payload, organization_id=organization_id)
        return ThesisRead.model_validate(thesis)

    async def update_thesis(
        self,
        session: AsyncSession,
        thesis_id: uuid.UUID,
        payload: ThesisUpdate,
        *,
        organization_id: str = "default",
    ) -> ThesisRead | None:
        thesis = await self._repository.get_by_id(
            session, thesis_id, organization_id=organization_id
        )
        if thesis is None:
            return None

        w_fin = (
            payload.weight_financial
            if payload.weight_financial is not None
            else thesis.weight_financial
        )
        w_ops = (
            payload.weight_operational
            if payload.weight_operational is not None
            else thesis.weight_operational
        )
        w_str = (
            payload.weight_strategic
            if payload.weight_strategic is not None
            else thesis.weight_strategic
        )
        w_rsk = payload.weight_risk if payload.weight_risk is not None else thesis.weight_risk
        if w_fin + w_ops + w_str + w_rsk != 100:
            raise ValueError(
                f"Scoring weights must sum to 100 (got {w_fin + w_ops + w_str + w_rsk})."
            )

        updated = await self._repository.update(session, thesis, payload)
        return ThesisRead.model_validate(updated)

    async def duplicate_thesis(
        self,
        session: AsyncSession,
        thesis_id: uuid.UUID,
        *,
        organization_id: str = "default",
    ) -> ThesisRead | None:
        source = await self._repository.get_by_id(
            session, thesis_id, organization_id=organization_id
        )
        if source is None:
            return None

        copy_payload = ThesisCreate(
            name=f"Copie de {source.name}",
            description=source.description,
            is_active=source.is_active,
            target_countries=list(source.target_countries),
            target_sectors=[Sector(s) for s in source.target_sectors],
            min_revenue=source.min_revenue,
            max_revenue=source.max_revenue,
            min_ebitda=source.min_ebitda,
            min_ebitda_margin=source.min_ebitda_margin,
            min_revenue_growth=source.min_revenue_growth,
            max_debt_to_ebitda=source.max_debt_to_ebitda,
            min_employees=source.min_employees,
            min_years_operating=source.min_years_operating,
            require_verified_data=source.require_verified_data,
            exclude_flagged=source.exclude_flagged,
            weight_financial=source.weight_financial,
            weight_operational=source.weight_operational,
            weight_strategic=source.weight_strategic,
            weight_risk=source.weight_risk,
        )
        created = await self._repository.create(
            session, copy_payload, organization_id=organization_id
        )
        return ThesisRead.model_validate(created)

    async def delete_thesis(
        self,
        session: AsyncSession,
        thesis_id: uuid.UUID,
        *,
        organization_id: str = "default",
    ) -> bool:
        thesis = await self._repository.get_by_id(
            session, thesis_id, organization_id=organization_id
        )
        if thesis is None:
            return False
        await self._repository.delete(session, thesis)
        return True


def _to_run_detail(run: ScreeningRun) -> ScreeningRunDetail:
    return ScreeningRunDetail(
        id=run.id,
        thesis_id=run.thesis_id,
        name=run.name,
        thesis_name=run.thesis_name,
        status=run.status,
        companies_evaluated=run.companies_evaluated,
        average_score=run.average_score,
        created_at=run.created_at,
        thesis_snapshot=run.thesis_snapshot,
        results=[ScreeningResultRead.model_validate(r) for r in run.results],
    )


class ScreeningService:
    def __init__(
        self,
        thesis_repo: ThesisRepository | None = None,
        screening_repo: ScreeningRepository | None = None,
    ) -> None:
        self._thesis_repo = thesis_repo or ThesisRepository()
        self._screening_repo = screening_repo or ScreeningRepository()

    async def run_screening(
        self,
        session: AsyncSession,
        payload: ScreeningRunCreate,
        *,
        organization_id: str = "default",
    ) -> ScreeningRunDetail | None:
        thesis: InvestmentThesis | None = await self._thesis_repo.get_by_id(
            session, payload.thesis_id, organization_id=organization_id
        )
        if thesis is None:
            return None

        companies = await self._screening_repo.load_companies(
            session, payload.company_ids, organization_id=organization_id
        )
        config = ThesisConfig.from_model(thesis)

        evaluations = [evaluate_company(company, config) for company in companies]
        ranked = rank_evaluations(evaluations)

        average_score: Decimal | None = None
        if ranked:
            total = sum((item.overall_score for item in ranked), Decimal("0"))
            average_score = (total / Decimal(len(ranked))).quantize(Decimal("0.01"))

        run_name = (
            payload.name.strip()
            if payload.name and payload.name.strip()
            else f"Screening — {thesis.name}"
        )
        run = ScreeningRun(
            organization_id=organization_id,
            thesis_id=thesis.id,
            name=run_name,
            thesis_name=thesis.name,
            thesis_snapshot=config.to_snapshot(),
            status="completed",
            companies_evaluated=len(ranked),
            average_score=average_score,
        )

        for item in ranked:
            run.results.append(
                ScreeningResult(
                    company_id=item.company_id,
                    company_name_snapshot=item.company_name,
                    country_snapshot=item.country,
                    sector_snapshot=item.sector,
                    currency_snapshot=item.currency,
                    rank=item.rank,
                    overall_score=item.overall_score,
                    financial_score=item.financial_score,
                    operational_score=item.operational_score,
                    strategic_score=item.strategic_score,
                    risk_score=item.risk_score,
                    data_completeness=item.data_completeness,
                    financial_snapshot=item.financial_snapshot,
                    criteria_breakdown=[c.to_dict() for c in item.criteria_breakdown],
                    strengths=item.strengths,
                    weaknesses=item.weaknesses,
                    missing_data=item.missing_data,
                )
            )

        saved = await self._screening_repo.save_run(session, run)
        return _to_run_detail(saved)

    async def list_runs(
        self,
        session: AsyncSession,
        *,
        organization_id: str = "default",
        limit: int = 50,
    ) -> list[ScreeningRunSummary]:
        runs = await self._screening_repo.list_runs(
            session, organization_id=organization_id, limit=limit
        )
        return [ScreeningRunSummary.model_validate(run) for run in runs]

    async def get_run(
        self,
        session: AsyncSession,
        screening_id: uuid.UUID,
        *,
        organization_id: str = "default",
    ) -> ScreeningRunDetail | None:
        run = await self._screening_repo.get_run_by_id(
            session, screening_id, organization_id=organization_id
        )
        return _to_run_detail(run) if run is not None else None

    async def list_company_history(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
        *,
        organization_id: str = "default",
    ) -> list[CompanyScreeningHistoryItem]:
        rows = await self._screening_repo.list_company_history(
            session, company_id, organization_id=organization_id
        )
        return [
            CompanyScreeningHistoryItem(
                screening_run_id=run.id,
                screening_name=run.name,
                thesis_name=run.thesis_name,
                executed_at=run.created_at,
                rank=result.rank,
                companies_evaluated=run.companies_evaluated,
                overall_score=result.overall_score,
                financial_score=result.financial_score,
                operational_score=result.operational_score,
                strategic_score=result.strategic_score,
                risk_score=result.risk_score,
                data_completeness=result.data_completeness,
            )
            for result, run in rows
        ]
