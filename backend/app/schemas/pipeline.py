import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import DealStage, Sector


class DealCreate(BaseModel):
    company_id: uuid.UUID
    screening_run_id: uuid.UUID | None = None
    stage: DealStage = DealStage.IDENTIFIED
    owner_name: str | None = Field(default=None, max_length=120)
    notes: str | None = None
    rejection_reason: str | None = None


class DealUpdate(BaseModel):
    stage: DealStage | None = None
    owner_name: str | None = Field(default=None, max_length=120)
    notes: str | None = None
    rejection_reason: str | None = None
    actor: str = Field(default="Analyste", max_length=120)


class DealEventRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    event_type: str
    from_stage: str | None
    to_stage: str | None
    actor: str
    summary: str
    created_at: datetime


class DealRead(BaseModel):
    id: uuid.UUID
    company_id: uuid.UUID
    company_name: str
    company_country: str
    company_sector: Sector
    screening_run_id: uuid.UUID | None
    stage: DealStage
    owner_name: str | None
    notes: str | None
    rejection_reason: str | None
    created_at: datetime
    updated_at: datetime
    events: list[DealEventRead] = Field(default_factory=list)
