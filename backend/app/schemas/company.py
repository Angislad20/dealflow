import uuid
from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.enums import DataSourceType, Sector, ValidationStatus


class FinancialRecordBase(BaseModel):
    fiscal_year: int = Field(ge=1900, le=2100)
    currency: str = Field(default="XOF", min_length=3, max_length=3)

    revenue: Decimal | None = None
    ebitda: Decimal | None = None
    net_income: Decimal | None = None
    total_assets: Decimal | None = None
    total_debt: Decimal | None = None
    cash: Decimal | None = None
    equity: Decimal | None = None
    capex: Decimal | None = None

    source_name: str = Field(default="Manual Entry", max_length=255)
    source_type: DataSourceType = DataSourceType.MANUAL
    source_date: date | None = None
    validation_status: ValidationStatus = ValidationStatus.PENDING

    @field_validator("currency")
    @classmethod
    def uppercase_currency(cls, value: str) -> str:
        return value.strip().upper()


class FinancialRecordCreate(FinancialRecordBase):
    pass


class FinancialRecordRead(FinancialRecordBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    company_id: uuid.UUID
    created_at: datetime
    updated_at: datetime


class CompanyBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    country: str = Field(min_length=2, max_length=2)
    sector: Sector
    city: str | None = Field(default=None, max_length=120)
    website: str | None = Field(default=None, max_length=500)
    description: str | None = None
    founded_year: int | None = Field(default=None, ge=1800, le=2100)
    employee_count: int | None = Field(default=None, ge=0)
    currency: str = Field(default="XOF", min_length=3, max_length=3)

    source_name: str = Field(default="Manual Entry", max_length=255)
    source_type: DataSourceType = DataSourceType.MANUAL
    source_date: date | None = None
    validation_status: ValidationStatus = ValidationStatus.PENDING
    is_synthetic: bool = False

    @field_validator("country", "currency")
    @classmethod
    def uppercase_code(cls, value: str) -> str:
        return value.strip().upper()


class CompanyCreate(CompanyBase):
    financial_records: list[FinancialRecordCreate] = Field(default_factory=list)


class CompanyUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    country: str | None = Field(default=None, min_length=2, max_length=2)
    sector: Sector | None = None
    city: str | None = Field(default=None, max_length=120)
    website: str | None = Field(default=None, max_length=500)
    description: str | None = None
    founded_year: int | None = Field(default=None, ge=1800, le=2100)
    employee_count: int | None = Field(default=None, ge=0)
    currency: str | None = Field(default=None, min_length=3, max_length=3)
    source_name: str | None = Field(default=None, max_length=255)
    source_type: DataSourceType | None = None
    source_date: date | None = None
    validation_status: ValidationStatus | None = None
    is_synthetic: bool | None = None

    @field_validator("country", "currency")
    @classmethod
    def uppercase_optional_code(cls, value: str | None) -> str | None:
        return value.strip().upper() if value is not None else None


class CompanySummary(CompanyBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime
    updated_at: datetime
    latest_fiscal_year: int | None = None
    latest_revenue: Decimal | None = None
    latest_ebitda: Decimal | None = None
    ebitda_margin: Decimal | None = None


class CompanyDetail(CompanySummary):
    financial_records: list[FinancialRecordRead] = Field(default_factory=list)


class CompanyListResponse(BaseModel):
    items: list[CompanySummary]
    total: int
    limit: int
    offset: int


class CSVImportRowError(BaseModel):
    row: int
    error: str


class CSVImportResponse(BaseModel):
    imported: int
    skipped: int
    errors: list[CSVImportRowError]
