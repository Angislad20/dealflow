import csv
import io
import uuid
from decimal import Decimal, InvalidOperation

from pydantic import ValidationError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Company, DataSourceType, FinancialRecord, Sector, ValidationStatus
from app.repositories.company import CompanyRepository
from app.schemas.company import (
    CompanyCreate,
    CompanyDetail,
    CompanyListResponse,
    CompanySummary,
    CompanyUpdate,
    CSVImportResponse,
    CSVImportRowError,
    FinancialRecordCreate,
    FinancialRecordRead,
)


def compute_ebitda_margin(revenue: Decimal | None, ebitda: Decimal | None) -> Decimal | None:
    if revenue is None or ebitda is None or revenue == 0:
        return None
    return ((ebitda / revenue) * Decimal("100")).quantize(Decimal("0.01"))


def _parse_optional_decimal(raw: str | None) -> Decimal | None:
    if raw is None:
        return None
    cleaned = raw.strip()
    if not cleaned:
        return None
    try:
        return Decimal(cleaned)
    except InvalidOperation as exc:
        raise ValueError(f"Invalid decimal value: {raw!r}") from exc


def _parse_optional_int(raw: str | None) -> int | None:
    if raw is None:
        return None
    cleaned = raw.strip()
    if not cleaned:
        return None
    return int(cleaned)


def _parse_bool(raw: str | None) -> bool:
    if raw is None:
        return False
    return raw.strip().lower() in {"1", "true", "yes", "y"}


def _to_summary(company: Company) -> CompanySummary:
    latest = company.financial_records[0] if company.financial_records else None
    latest_revenue = latest.revenue if latest else None
    latest_ebitda = latest.ebitda if latest else None

    return CompanySummary(
        id=company.id,
        name=company.name,
        country=company.country,
        sector=Sector(company.sector),
        city=company.city,
        website=company.website,
        description=company.description,
        founded_year=company.founded_year,
        employee_count=company.employee_count,
        currency=company.currency,
        source_name=company.source_name,
        source_type=DataSourceType(company.source_type),
        source_date=company.source_date,
        validation_status=ValidationStatus(company.validation_status),
        is_synthetic=company.is_synthetic,
        created_at=company.created_at,
        updated_at=company.updated_at,
        latest_fiscal_year=latest.fiscal_year if latest else None,
        latest_revenue=latest_revenue,
        latest_ebitda=latest_ebitda,
        ebitda_margin=compute_ebitda_margin(latest_revenue, latest_ebitda),
    )


def _to_detail(company: Company) -> CompanyDetail:
    summary = _to_summary(company)
    records = [FinancialRecordRead.model_validate(record) for record in company.financial_records]
    return CompanyDetail(**summary.model_dump(), financial_records=records)


class CompanyService:
    def __init__(self, repository: CompanyRepository | None = None) -> None:
        self._repository = repository or CompanyRepository()

    async def list_companies(
        self,
        session: AsyncSession,
        *,
        country: str | None = None,
        sector: str | None = None,
        search: str | None = None,
        limit: int = 50,
        offset: int = 0,
    ) -> CompanyListResponse:
        companies, total = await self._repository.list_companies(
            session,
            country=country,
            sector=sector,
            search=search,
            limit=limit,
            offset=offset,
        )
        return CompanyListResponse(
            items=[_to_summary(company) for company in companies],
            total=total,
            limit=limit,
            offset=offset,
        )

    async def get_company(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
    ) -> CompanyDetail | None:
        company = await self._repository.get_by_id(session, company_id)
        return _to_detail(company) if company is not None else None

    async def create_company(
        self,
        session: AsyncSession,
        payload: CompanyCreate,
    ) -> CompanyDetail:
        company = await self._repository.create(session, payload)
        return _to_detail(company)

    async def update_company(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
        payload: CompanyUpdate,
    ) -> CompanyDetail | None:
        company = await self._repository.get_by_id(session, company_id)
        if company is None:
            return None
        updated = await self._repository.update(session, company, payload)
        return _to_detail(updated)

    async def delete_company(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
    ) -> bool:
        company = await self._repository.get_by_id(session, company_id)
        if company is None:
            return False
        await self._repository.delete(session, company)
        return True

    async def upsert_financial_record(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
        payload: FinancialRecordCreate,
    ) -> FinancialRecord | None:
        company = await self._repository.get_by_id(session, company_id)
        if company is None:
            return None
        return await self._repository.upsert_financial_record(session, company_id, payload)

    async def import_csv(
        self,
        session: AsyncSession,
        content: bytes,
        *,
        source_name: str = "CSV Import",
    ) -> CSVImportResponse:
        text = content.decode("utf-8-sig")
        reader = csv.DictReader(io.StringIO(text))

        imported = 0
        skipped = 0
        errors: list[CSVImportRowError] = []

        for row_num, raw_row in enumerate(reader, start=2):
            row = {
                k.strip().lower(): (v.strip() if v is not None else "")
                for k, v in raw_row.items()
                if k
            }
            try:
                currency = row.get("currency") or "XOF"
                fiscal_year = _parse_optional_int(row.get("fiscal_year"))

                financial_records: list[FinancialRecordCreate] = []
                if fiscal_year is not None:
                    financial_records.append(
                        FinancialRecordCreate(
                            fiscal_year=fiscal_year,
                            currency=currency,
                            revenue=_parse_optional_decimal(row.get("revenue")),
                            ebitda=_parse_optional_decimal(row.get("ebitda")),
                            net_income=_parse_optional_decimal(row.get("net_income")),
                            total_assets=_parse_optional_decimal(row.get("total_assets")),
                            total_debt=_parse_optional_decimal(row.get("total_debt")),
                            cash=_parse_optional_decimal(row.get("cash")),
                            equity=_parse_optional_decimal(row.get("equity")),
                            capex=_parse_optional_decimal(row.get("capex")),
                            source_name=source_name,
                            source_type=DataSourceType.CSV_IMPORT,
                        )
                    )

                payload = CompanyCreate(
                    name=row.get("name", ""),
                    country=row.get("country", ""),
                    sector=Sector(row.get("sector", "")),
                    city=row.get("city") or None,
                    website=row.get("website") or None,
                    description=row.get("description") or None,
                    founded_year=_parse_optional_int(row.get("founded_year")),
                    employee_count=_parse_optional_int(row.get("employee_count")),
                    currency=currency,
                    source_name=source_name,
                    source_type=DataSourceType.CSV_IMPORT,
                    is_synthetic=_parse_bool(row.get("is_synthetic")),
                    financial_records=financial_records,
                )
                await self._repository.create(session, payload)
                imported += 1
            except (ValidationError, ValueError) as exc:
                skipped += 1
                errors.append(CSVImportRowError(row=row_num, error=str(exc)))

        return CSVImportResponse(imported=imported, skipped=skipped, errors=errors)
