import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Company, InvestmentThesis, ScreeningResult, ScreeningRun
from app.schemas.screening import ThesisCreate, ThesisUpdate


class ThesisRepository:
    async def list_all(self, session: AsyncSession) -> list[InvestmentThesis]:
        stmt = select(InvestmentThesis).order_by(InvestmentThesis.created_at.desc())
        return list((await session.execute(stmt)).scalars().all())

    async def get_by_id(
        self, session: AsyncSession, thesis_id: uuid.UUID
    ) -> InvestmentThesis | None:
        stmt = select(InvestmentThesis).where(InvestmentThesis.id == thesis_id)
        return (await session.execute(stmt)).scalar_one_or_none()

    async def create(self, session: AsyncSession, payload: ThesisCreate) -> InvestmentThesis:
        data = payload.model_dump()
        data["target_sectors"] = [sector.value for sector in payload.target_sectors]
        thesis = InvestmentThesis(**data)
        session.add(thesis)
        await session.commit()
        await session.refresh(thesis)
        return thesis

    async def update(
        self,
        session: AsyncSession,
        thesis: InvestmentThesis,
        payload: ThesisUpdate,
    ) -> InvestmentThesis:
        updates = payload.model_dump(exclude_unset=True)
        for field, value in updates.items():
            if field == "target_sectors" and value is not None:
                setattr(thesis, field, [sector.value for sector in value])
            else:
                setattr(thesis, field, value)

        await session.commit()
        await session.refresh(thesis)
        return thesis

    async def delete(self, session: AsyncSession, thesis: InvestmentThesis) -> None:
        await session.delete(thesis)
        await session.commit()


class ScreeningRepository:
    async def list_runs(self, session: AsyncSession, *, limit: int = 50) -> list[ScreeningRun]:
        stmt = select(ScreeningRun).order_by(ScreeningRun.created_at.desc()).limit(limit)
        return list((await session.execute(stmt)).scalars().all())

    async def get_run_by_id(
        self, session: AsyncSession, screening_id: uuid.UUID
    ) -> ScreeningRun | None:
        stmt = (
            select(ScreeningRun)
            .where(ScreeningRun.id == screening_id)
            .options(selectinload(ScreeningRun.results))
        )
        return (await session.execute(stmt)).scalar_one_or_none()

    async def load_companies(
        self,
        session: AsyncSession,
        company_ids: list[uuid.UUID] | None = None,
    ) -> list[Company]:
        stmt = select(Company).options(selectinload(Company.financial_records))
        if company_ids:
            stmt = stmt.where(Company.id.in_(company_ids))
        stmt = stmt.order_by(Company.name.asc())
        return list((await session.execute(stmt)).scalars().all())

    async def save_run(self, session: AsyncSession, run: ScreeningRun) -> ScreeningRun:
        session.add(run)
        await session.commit()
        loaded = await self.get_run_by_id(session, run.id)
        assert loaded is not None
        return loaded

    async def list_company_history(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
    ) -> list[tuple[ScreeningResult, ScreeningRun]]:
        stmt = (
            select(ScreeningResult, ScreeningRun)
            .join(ScreeningRun, ScreeningResult.screening_run_id == ScreeningRun.id)
            .where(ScreeningResult.company_id == company_id)
            .order_by(ScreeningRun.created_at.desc())
        )
        rows = (await session.execute(stmt)).all()
        return [(row[0], row[1]) for row in rows]
