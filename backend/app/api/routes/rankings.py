import uuid
from decimal import Decimal
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.enums import Sector
from app.repositories.screening import ScreeningRepository
from app.schemas.screening import ScreeningResultRead, ScreeningRunSummary

router = APIRouter(prefix="/rankings", tags=["rankings"])
screening_repo = ScreeningRepository()


class RankingsResponse(BaseModel):
    screening_run: ScreeningRunSummary | None
    items: list[ScreeningResultRead]
    total: int


@router.get("", response_model=RankingsResponse)
async def get_rankings(
    db: Annotated[AsyncSession, Depends(get_db)],
    screening_id: uuid.UUID | None = None,
    country: Annotated[str | None, Query(min_length=2, max_length=2)] = None,
    sector: Sector | None = None,
    min_score: Annotated[Decimal | None, Query(ge=0, le=100)] = None,
    company_ids: Annotated[list[uuid.UUID] | None, Query()] = None,
) -> RankingsResponse:
    if screening_id is not None:
        run = await screening_repo.get_run_by_id(db, screening_id)
        if run is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Screening not found",
            )
    else:
        recent = await screening_repo.list_runs(db, limit=1)
        if not recent:
            return RankingsResponse(screening_run=None, items=[], total=0)
        run = await screening_repo.get_run_by_id(db, recent[0].id)
        if run is None:
            return RankingsResponse(screening_run=None, items=[], total=0)

    filtered = list(run.results)
    if country:
        target_country = country.strip().upper()
        filtered = [r for r in filtered if r.country_snapshot.upper() == target_country]
    if sector is not None:
        filtered = [r for r in filtered if r.sector_snapshot == sector.value]
    if min_score is not None:
        filtered = [r for r in filtered if r.overall_score >= min_score]
    if company_ids:
        allowed = set(company_ids)
        filtered = [r for r in filtered if r.company_id in allowed]

    return RankingsResponse(
        screening_run=ScreeningRunSummary.model_validate(run),
        items=[ScreeningResultRead.model_validate(r) for r in filtered],
        total=len(filtered),
    )
