from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user
from app.core.database import get_db
from app.models import Company, CompanyDocument, DataSourceType, FinancialRecord

router = APIRouter(prefix="/data-sources", tags=["data-sources"])


@dataclass
class _SourceBucket:
    source_name: str
    source_type: str
    last_updated: datetime
    companies_count: int = 0
    financial_records_count: int = 0
    documents_count: int = 0
    verified_count: int = 0
    pending_count: int = 0
    flagged_count: int = 0


class DataSourceSummary(BaseModel):
    source_name: str
    source_type: str
    companies_count: int
    financial_records_count: int
    documents_count: int
    verified_count: int
    pending_count: int
    flagged_count: int
    last_updated: datetime


@router.get("", response_model=list[DataSourceSummary])
async def list_data_sources(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    source_type: DataSourceType | None = None,
    search: Annotated[str | None, Query(max_length=120)] = None,
) -> list[DataSourceSummary]:
    org_id = current_user.organization_id
    buckets: dict[tuple[str, str], _SourceBucket] = {}

    def _as_utc(dt: datetime) -> datetime:
        return dt.replace(tzinfo=UTC) if dt.tzinfo is None else dt

    def get_bucket(name: str, stype: str, updated: datetime) -> _SourceBucket:
        ts = _as_utc(updated)
        key = (name, stype)
        bucket = buckets.get(key)
        if bucket is None:
            bucket = _SourceBucket(source_name=name, source_type=stype, last_updated=ts)
            buckets[key] = bucket
        elif ts > bucket.last_updated:
            bucket.last_updated = ts
        return bucket

    companies = list(
        (await db.execute(select(Company).where(Company.organization_id == org_id))).scalars().all()
    )
    for comp in companies:
        b = get_bucket(comp.source_name, comp.source_type, comp.updated_at)
        b.companies_count += 1
        if comp.validation_status == "verified":
            b.verified_count += 1
        elif comp.validation_status == "flagged":
            b.flagged_count += 1
        else:
            b.pending_count += 1

    financials = list(
        (
            await db.execute(
                select(FinancialRecord)
                .join(Company, FinancialRecord.company_id == Company.id)
                .where(Company.organization_id == org_id)
            )
        )
        .scalars()
        .all()
    )
    for rec in financials:
        b = get_bucket(rec.source_name, rec.source_type, rec.updated_at)
        b.financial_records_count += 1

    documents = list(
        (
            await db.execute(
                select(CompanyDocument)
                .join(Company, CompanyDocument.company_id == Company.id)
                .where(Company.organization_id == org_id)
            )
        )
        .scalars()
        .all()
    )
    for doc in documents:
        b = get_bucket(doc.filename, DataSourceType.PDF_EXTRACTION.value, doc.updated_at)
        b.documents_count += 1

    items = [
        DataSourceSummary(
            source_name=b.source_name,
            source_type=b.source_type,
            companies_count=b.companies_count,
            financial_records_count=b.financial_records_count,
            documents_count=b.documents_count,
            verified_count=b.verified_count,
            pending_count=b.pending_count,
            flagged_count=b.flagged_count,
            last_updated=b.last_updated,
        )
        for b in buckets.values()
    ]

    if source_type is not None:
        items = [item for item in items if item.source_type == source_type.value]
    if search and search.strip():
        needle = search.strip().lower()
        items = [item for item in items if needle in item.source_name.lower()]

    items.sort(key=lambda item: item.last_updated, reverse=True)
    return items
