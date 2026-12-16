import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user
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
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    stage: DealStage | None = None,
) -> list[DealRead]:
    deals = await repo.list_deals(
        db,
        organization_id=current_user.organization_id,
        stage=stage.value if stage else None,
    )
    return [_to_deal_read(deal) for deal in deals]


@router.post("/deals", response_model=DealRead, status_code=status.HTTP_201_CREATED)
async def create_deal(
    payload: DealCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> DealRead:
    if not await repo.company_exists(
        db, payload.company_id, organization_id=current_user.organization_id
    ):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")
    deal = await repo.create(
        db,
        payload,
        organization_id=current_user.organization_id,
        actor_name=current_user.full_name,
    )
    return _to_deal_read(deal)


@router.patch("/deals/{deal_id}", response_model=DealRead)
async def update_deal(
    deal_id: uuid.UUID,
    payload: DealUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> DealRead:
    deal = await repo.get_by_id(db, deal_id, organization_id=current_user.organization_id)
    if deal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deal not found")
    updated = await repo.update(db, deal, payload)
    return _to_deal_read(updated)


@router.delete("/deals/{deal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_deal(
    deal_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> None:
    deal = await repo.get_by_id(db, deal_id, organization_id=current_user.organization_id)
    if deal is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Deal not found")
    await repo.delete(db, deal)
