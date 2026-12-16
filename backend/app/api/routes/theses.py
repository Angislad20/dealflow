import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.schemas.screening import ThesisCreate, ThesisRead, ThesisUpdate
from app.services.screening.service import ThesisService

router = APIRouter(prefix="/theses", tags=["theses"])
service = ThesisService()


@router.get("", response_model=list[ThesisRead])
async def list_theses(
    db: Annotated[AsyncSession, Depends(get_db)],
) -> list[ThesisRead]:
    return await service.list_theses(db)


@router.post("", response_model=ThesisRead, status_code=status.HTTP_201_CREATED)
async def create_thesis(
    payload: ThesisCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ThesisRead:
    return await service.create_thesis(db, payload)


@router.get("/{thesis_id}", response_model=ThesisRead)
async def get_thesis(
    thesis_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ThesisRead:
    thesis = await service.get_thesis(db, thesis_id)
    if thesis is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Thesis not found")
    return thesis


@router.patch("/{thesis_id}", response_model=ThesisRead)
async def update_thesis(
    thesis_id: uuid.UUID,
    payload: ThesisUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ThesisRead:
    try:
        thesis = await service.update_thesis(db, thesis_id, payload)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    if thesis is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Thesis not found")
    return thesis


@router.post(
    "/{thesis_id}/duplicate",
    response_model=ThesisRead,
    status_code=status.HTTP_201_CREATED,
)
async def duplicate_thesis(
    thesis_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> ThesisRead:
    duplicated = await service.duplicate_thesis(db, thesis_id)
    if duplicated is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Thesis not found")
    return duplicated


@router.delete("/{thesis_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_thesis(
    thesis_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    deleted = await service.delete_thesis(db, thesis_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Thesis not found")
