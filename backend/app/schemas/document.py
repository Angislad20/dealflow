import uuid
from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

DocumentType = Literal["annual_report", "financial_statement", "memo", "other"]
ExtractionMethod = Literal["native_text", "vision_ocr", "ocr_required"]


class CompanyDocumentRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    company_id: uuid.UUID
    filename: str
    content_type: str
    file_size: int
    page_count: int
    document_type: str
    fiscal_year: int | None
    text_preview: str = ""
    is_scanned: bool = False
    extraction_method: ExtractionMethod = "native_text"
    created_at: datetime


class ExtractedFinancialsProposal(BaseModel):
    document_id: uuid.UUID
    filename: str
    fiscal_year: int | None = None
    currency: str = "USD"
    revenue: Decimal | None = None
    ebitda: Decimal | None = None
    net_income: Decimal | None = None
    total_debt: Decimal | None = None
    cash: Decimal | None = None
    equity: Decimal | None = None
    page_references: list[str] = Field(default_factory=list)
    notes: str = ""
    provider_name: str = "regex-extractor"
    is_scanned: bool = False
    ocr_used: bool = False
