import uuid
from datetime import datetime
from decimal import Decimal
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.models.enums import Sector
from app.services.scoring.engine import ReliabilityLevel, compute_reliability


class ThesisBase(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    description: str | None = None
    is_active: bool = True

    target_countries: list[str] = Field(default_factory=list)
    target_sectors: list[Sector] = Field(default_factory=list)

    min_revenue: Decimal | None = Field(default=None, ge=0)
    max_revenue: Decimal | None = Field(default=None, ge=0)
    min_ebitda: Decimal | None = None
    min_ebitda_margin: Decimal | None = Field(default=None, ge=-100, le=100)
    min_revenue_growth: Decimal | None = Field(default=None, ge=-100, le=1000)
    max_debt_to_ebitda: Decimal | None = Field(default=None, ge=0, le=50)

    min_employees: int | None = Field(default=None, ge=0)
    min_years_operating: int | None = Field(default=None, ge=0)

    require_verified_data: bool = False
    exclude_flagged: bool = True

    weight_financial: int = Field(default=35, ge=0, le=100)
    weight_operational: int = Field(default=20, ge=0, le=100)
    weight_strategic: int = Field(default=30, ge=0, le=100)
    weight_risk: int = Field(default=15, ge=0, le=100)

    @field_validator("target_countries")
    @classmethod
    def normalize_countries(cls, value: list[str]) -> list[str]:
        normalized = [code.strip().upper() for code in value if code.strip()]
        for code in normalized:
            if len(code) != 2:
                raise ValueError(f"Invalid ISO-2 country code: {code!r}")
        return list(dict.fromkeys(normalized))

    @model_validator(mode="after")
    def validate_weights_and_bounds(self) -> "ThesisBase":
        total = (
            self.weight_financial
            + self.weight_operational
            + self.weight_strategic
            + self.weight_risk
        )
        if total != 100:
            raise ValueError(f"Scoring weights must sum to 100 (got {total}).")
        if (
            self.min_revenue is not None
            and self.max_revenue is not None
            and self.min_revenue > self.max_revenue
        ):
            raise ValueError("min_revenue cannot exceed max_revenue.")
        return self


class ThesisCreate(ThesisBase):
    pass


class ThesisUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    description: str | None = None
    is_active: bool | None = None
    target_countries: list[str] | None = None
    target_sectors: list[Sector] | None = None
    min_revenue: Decimal | None = Field(default=None, ge=0)
    max_revenue: Decimal | None = Field(default=None, ge=0)
    min_ebitda: Decimal | None = None
    min_ebitda_margin: Decimal | None = Field(default=None, ge=-100, le=100)
    min_revenue_growth: Decimal | None = Field(default=None, ge=-100, le=1000)
    max_debt_to_ebitda: Decimal | None = Field(default=None, ge=0, le=50)
    min_employees: int | None = Field(default=None, ge=0)
    min_years_operating: int | None = Field(default=None, ge=0)
    require_verified_data: bool | None = None
    exclude_flagged: bool | None = None
    weight_financial: int | None = Field(default=None, ge=0, le=100)
    weight_operational: int | None = Field(default=None, ge=0, le=100)
    weight_strategic: int | None = Field(default=None, ge=0, le=100)
    weight_risk: int | None = Field(default=None, ge=0, le=100)

    @field_validator("target_countries")
    @classmethod
    def normalize_optional_countries(cls, value: list[str] | None) -> list[str] | None:
        if value is None:
            return None
        normalized = [code.strip().upper() for code in value if code.strip()]
        for code in normalized:
            if len(code) != 2:
                raise ValueError(f"Invalid ISO-2 country code: {code!r}")
        return list(dict.fromkeys(normalized))


class ThesisRead(ThesisBase):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    created_at: datetime
    updated_at: datetime


class ScreeningRunCreate(BaseModel):
    thesis_id: uuid.UUID
    name: str | None = Field(default=None, max_length=255)
    company_ids: list[uuid.UUID] | None = None


class ScreeningResultRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    company_id: uuid.UUID
    company_name_snapshot: str
    country_snapshot: str
    sector_snapshot: str
    currency_snapshot: str
    rank: int
    overall_score: Decimal
    financial_score: Decimal | None
    operational_score: Decimal | None
    strategic_score: Decimal | None
    risk_score: Decimal | None
    data_completeness: Decimal
    financial_snapshot: dict[str, Any]
    criteria_breakdown: list[dict[str, Any]]
    strengths: list[str]
    weaknesses: list[str]
    missing_data: list[str]
    reliability_level: ReliabilityLevel = "low"
    evaluated_pillars: int = 0

    @model_validator(mode="after")
    def populate_reliability(self) -> "ScreeningResultRead":
        self.reliability_level, self.evaluated_pillars = compute_reliability(
            data_completeness=self.data_completeness,
            financial_score=self.financial_score,
            operational_score=self.operational_score,
            strategic_score=self.strategic_score,
            risk_score=self.risk_score,
        )
        return self


class ScreeningRunSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    thesis_id: uuid.UUID | None
    name: str
    thesis_name: str
    status: str
    companies_evaluated: int
    average_score: Decimal | None
    created_at: datetime


class ScreeningRunDetail(ScreeningRunSummary):
    thesis_snapshot: dict[str, Any]
    results: list[ScreeningResultRead]


class CompanyScreeningHistoryItem(BaseModel):
    screening_run_id: uuid.UUID
    screening_name: str
    thesis_name: str
    executed_at: datetime
    rank: int
    companies_evaluated: int
    overall_score: Decimal
    financial_score: Decimal | None
    operational_score: Decimal | None
    strategic_score: Decimal | None
    risk_score: Decimal | None
    data_completeness: Decimal
    reliability_level: ReliabilityLevel = "low"
    evaluated_pillars: int = 0

    @model_validator(mode="after")
    def populate_reliability(self) -> "CompanyScreeningHistoryItem":
        self.reliability_level, self.evaluated_pillars = compute_reliability(
            data_completeness=self.data_completeness,
            financial_score=self.financial_score,
            operational_score=self.operational_score,
            strategic_score=self.strategic_score,
            risk_score=self.risk_score,
        )
        return self
