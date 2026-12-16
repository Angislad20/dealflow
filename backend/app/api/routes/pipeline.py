import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models import Deal, DealStage, Sector
from app.repositories.pipeline import PipelineRepository
from app.schemas.pipeline import DealCreate, DealEventRead, DealRead, DealUpdate

router = APIRouter(prefix="/pipeline", tags=["pipeline"])
repo = PipelineRepository()


def _to_deal_read(deal: Deal) -> DealRead:
    return DealRead(
        id=deal.id,
        company_id=deal.company_id,
        company_name=deal.company.name,
        company_country=deal.company.country,
        company_sector=Sector(deal.company.sector),
        screening_run_id=deal.screening_run_id,
        stage=DealStage(deal.stage),
        owner_name=deal.owner_name,
        notes=deal.notes,
        rejection_reason=deal.rejection_reason,
        created_at=deal.created_at,
        updated_at=deal.updated_at,
        events=[DealEventRead.model_validate(event) for event in deal.events],
    )


@router.get("/deals", response_model=list[DealRead])
async def list_deals(
    db: Annotated[AsyncSession, Depends(get_db)],
    stage: DealStage | None = None,
) -> list[DealRead]:
    deals = await repo.list_deals(db, stage=stage.value if stage else None)
    return [_to_deal_read(deal) for deal in deals]


@router.post("/deals", response_model=DealRead, status_code=status.HTTP_201_CREATED)
async def create_deal(
    payload: DealCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> DealRead:
    if not await repo.company_exists(db, payload.company_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")
    deal = await repo.create(db, payload)
    return _to_deal_read(deal)


@router.patch("/deals/{deal_id}", response_model=DealRead)
async def update_deal(
    deal_id: uuid.UUID,
    payload: DealUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> DealRead:
    deal = await repo.get_by_id(db, deal_id)
    if deal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deal not found")
    updated = await repo.update(db, deal, payload)
    return _to_deal_read(updated)


@router.delete("/deals/{deal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_deal(
    deal_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    deal = await repo.get_by_id(db, deal_id)
    if deal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deal not found")
    await repo.delete(db, deal)
