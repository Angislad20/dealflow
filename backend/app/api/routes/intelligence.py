import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user
from app.core.database import get_db
from app.schemas.intelligence import (
    AIAnalysisRead,
    AnalyzeCompanyRequest,
    ChatRequest,
    ChatResponse,
)
from app.services.intelligence.service import IntelligenceService

router = APIRouter(prefix="/intelligence", tags=["intelligence"])
service = IntelligenceService()


@router.post("/analyze", response_model=AIAnalysisRead, status_code=status.HTTP_201_CREATED)
async def analyze_company(
    payload: AnalyzeCompanyRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> AIAnalysisRead:
    analysis = await service.analyze_company(
        db, payload, organization_id=current_user.organization_id
    )
    if analysis is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")
    return analysis


@router.get("/company/{company_id}", response_model=list[AIAnalysisRead])
async def list_company_analyses(
    company_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> list[AIAnalysisRead]:
    return await service.list_company_analyses(
        db, company_id, organization_id=current_user.organization_id
    )


@router.post("/chat", response_model=ChatResponse)
async def chat_investment_assistant(
    payload: ChatRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> ChatResponse:
    return await service.chat(db, payload, organization_id=current_user.organization_id)
