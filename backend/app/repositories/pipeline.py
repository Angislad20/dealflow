import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Company, Deal, DealEvent
from app.schemas.pipeline import DealCreate, DealUpdate

STAGE_LABELS: dict[str, str] = {
    "identified": "Identifiée",
    "to_review": "À examiner",
    "shortlisted": "Présélectionnée",
    "deep_dive": "En analyse approfondie",
    "rejected": "Rejetée",
}


class PipelineRepository:
    async def list_deals(
        self,
        session: AsyncSession,
        *,
        organization_id: str = "default",
        stage: str | None = None,
    ) -> list[Deal]:
        stmt = (
            select(Deal)
            .where(Deal.organization_id == organization_id)
            .options(selectinload(Deal.company), selectinload(Deal.events))
            .order_by(Deal.updated_at.desc())
        )
        if stage:
            stmt = stmt.where(Deal.stage == stage)
        return list((await session.execute(stmt)).scalars().all())

    async def get_by_id(
        self,
        session: AsyncSession,
        deal_id: uuid.UUID,
        *,
        organization_id: str = "default",
    ) -> Deal | None:
        stmt = (
            select(Deal)
            .where(Deal.id == deal_id, Deal.organization_id == organization_id)
            .options(selectinload(Deal.company), selectinload(Deal.events))
        )
        return (await session.execute(stmt)).scalar_one_or_none()

    async def company_exists(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
        *,
        organization_id: str = "default",
    ) -> bool:
        stmt = select(Company.id).where(
            Company.id == company_id,
            Company.organization_id == organization_id,
        )
        return (await session.execute(stmt)).scalar_one_or_none() is not None

    async def create(
        self,
        session: AsyncSession,
        payload: DealCreate,
        *,
        organization_id: str = "default",
        actor_name: str | None = None,
    ) -> Deal:
        deal = Deal(
            organization_id=organization_id,
            company_id=payload.company_id,
            screening_run_id=payload.screening_run_id,
            stage=payload.stage.value,
            owner_name=payload.owner_name,
            notes=payload.notes,
            rejection_reason=payload.rejection_reason,
        )
        deal.events.append(
            DealEvent(
                event_type="created",
                to_stage=payload.stage.value,
                actor=payload.owner_name or actor_name or "Analyste",
                summary=f"Entrée dans le pipeline ({STAGE_LABELS[payload.stage.value]}).",
            )
        )
        session.add(deal)
        await session.commit()
        loaded = await self.get_by_id(session, deal.id, organization_id=organization_id)
        assert loaded is not None
        return loaded

    async def update(self, session: AsyncSession, deal: Deal, payload: DealUpdate) -> Deal:
        updates = payload.model_dump(exclude_unset=True, exclude={"actor"})
        actor = payload.actor

        if "stage" in updates and updates["stage"] is not None:
            new_stage = updates["stage"].value
            if new_stage != deal.stage:
                old_stage = deal.stage
                deal.stage = new_stage
                reason_suffix = ""
                if new_stage == "rejected" and payload.rejection_reason:
                    reason_suffix = f" Motif : {payload.rejection_reason}"
                deal.events.append(
                    DealEvent(
                        event_type="stage_changed",
                        from_stage=old_stage,
                        to_stage=new_stage,
                        actor=actor,
                        summary=(
                            f"Statut modifié : {STAGE_LABELS[old_stage]} → "
                            f"{STAGE_LABELS[new_stage]}.{reason_suffix}"
                        ),
                    )
                )

        if "owner_name" in updates and updates["owner_name"] != deal.owner_name:
            deal.owner_name = updates["owner_name"]
            deal.events.append(
                DealEvent(
                    event_type="owner_updated",
                    actor=actor,
                    summary=f"Responsable attribué : {deal.owner_name or 'Aucun'}.",
                )
            )

        if "notes" in updates and updates["notes"] != deal.notes:
            deal.notes = updates["notes"]
            deal.events.append(
                DealEvent(
                    event_type="notes_updated",
                    actor=actor,
                    summary="Notes d'analyse mises à jour.",
                )
            )

        if "rejection_reason" in updates:
            deal.rejection_reason = updates["rejection_reason"]

        await session.commit()
        loaded = await self.get_by_id(session, deal.id, organization_id=deal.organization_id)
        assert loaded is not None
        return loaded

    async def delete(self, session: AsyncSession, deal: Deal) -> None:
        await session.delete(deal)
        await session.commit()
