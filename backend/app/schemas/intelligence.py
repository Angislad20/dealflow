import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class SourceCitation(BaseModel):
    id: str = ""
    label: str
    source_type: str
    reference: str


class AnalyzeCompanyRequest(BaseModel):
    company_id: uuid.UUID
    document_title: str | None = Field(default=None, max_length=255)
    document_excerpt: str | None = Field(default=None, max_length=15000)
    language: Literal["fr", "en"] = "fr"


class AIAnalysisRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    company_id: uuid.UUID
    analysis_type: str
    provider_name: str
    model_name: str
    summary: str
    business_model: str
    competitive_position: str
    growth_opportunities: list[str]
    operational_risks: list[str]
    strategic_signals: list[str]
    sources: list[SourceCitation]
    created_at: datetime


class ChatRequest(BaseModel):
    question: str = Field(min_length=2, max_length=2000)
    company_id: uuid.UUID | None = None
    language: Literal["fr", "en"] = "fr"


class ChatResponse(BaseModel):
    answer: str
    citations: list[SourceCitation]
    provider_name: str
    model_name: str
