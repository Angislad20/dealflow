import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.screening import (
    CompanyScreeningHistoryItem,
    ScreeningRunCreate,
    ScreeningRunDetail,
    ScreeningRunSummary,
)
from app.services.screening.service import ScreeningService

router = APIRouter(prefix="/screenings", tags=["screenings"])
service = ScreeningService()


@router.post("", response_model=ScreeningRunDetail, status_code=status.HTTP_201_CREATED)
async def run_screening(
    payload: ScreeningRunCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ScreeningRunDetail:
    run = await service.run_screening(db, payload)
    if run is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Thesis not found")
    return run


@router.get("", response_model=list[ScreeningRunSummary])
async def list_screenings(
    db: Annotated[AsyncSession, Depends(get_db)],
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
) -> list[ScreeningRunSummary]:
    return await service.list_runs(db, limit=limit)


@router.get("/company/{company_id}", response_model=list[CompanyScreeningHistoryItem])
async def list_company_screenings(
    company_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[CompanyScreeningHistoryItem]:
    return await service.list_company_history(db, company_id)


@router.get("/{screening_id}", response_model=ScreeningRunDetail)
async def get_screening(
    screening_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ScreeningRunDetail:
    run = await service.get_run(db, screening_id)
    if run is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Screening not found")
    return run
