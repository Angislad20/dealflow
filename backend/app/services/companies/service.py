import csv
import io
import unicodedata
import uuid
from decimal import Decimal, InvalidOperation

from openpyxl import load_workbook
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

IMPORT_TEMPLATE_CSV = (
    "nom,pays,secteur,ville,devise,exercice,chiffre_affaires,ebitda,"
    "resultat_net,dette_totale,tresorerie\n"
    "Exemple Agro SA,CI,Agro-industrie,Abidjan,USD,2025,25000000,5500000,"
    "3100000,7000000,2800000\n"
)

HEADER_ALIASES: dict[str, str] = {
    "name": "name",
    "nom": "name",
    "entreprise": "name",
    "raison_sociale": "name",
    "company": "name",
    "country": "country",
    "pays": "country",
    "sector": "sector",
    "secteur": "sector",
    "city": "city",
    "ville": "city",
    "website": "website",
    "site_web": "website",
    "description": "description",
    "founded_year": "founded_year",
    "annee_creation": "founded_year",
    "employee_count": "employee_count",
    "effectif": "employee_count",
    "employes": "employee_count",
    "currency": "currency",
    "devise": "currency",
    "fiscal_year": "fiscal_year",
    "exercice": "fiscal_year",
    "annee": "fiscal_year",
    "revenue": "revenue",
    "chiffre_affaires": "revenue",
    "ca": "revenue",
    "ebitda": "ebitda",
    "net_income": "net_income",
    "resultat_net": "net_income",
    "total_assets": "total_assets",
    "actif_total": "total_assets",
    "total_debt": "total_debt",
    "dette_totale": "total_debt",
    "dette": "total_debt",
    "cash": "cash",
    "tresorerie": "cash",
    "equity": "equity",
    "fonds_propres": "equity",
    "capex": "capex",
    "is_synthetic": "is_synthetic",
}

SECTOR_ALIASES: dict[str, Sector] = {
    "agro_industry": Sector.AGRO_INDUSTRY,
    "agro-industrie": Sector.AGRO_INDUSTRY,
    "agro industrie": Sector.AGRO_INDUSTRY,
    "agroindustrie": Sector.AGRO_INDUSTRY,
    "tech_telecom": Sector.TECH_TELECOM,
    "tech & telecoms": Sector.TECH_TELECOM,
    "technologies et telecommunications": Sector.TECH_TELECOM,
    "technologie": Sector.TECH_TELECOM,
    "manufacturing": Sector.MANUFACTURING,
    "industrie et manufacturing": Sector.MANUFACTURING,
    "industrie & manufacturing": Sector.MANUFACTURING,
    "industrie": Sector.MANUFACTURING,
    "energy": Sector.ENERGY,
    "energie": Sector.ENERGY,
    "healthcare": Sector.HEALTHCARE,
    "sante": Sector.HEALTHCARE,
    "financial_services": Sector.FINANCIAL_SERVICES,
    "services financiers": Sector.FINANCIAL_SERVICES,
    "finance": Sector.FINANCIAL_SERVICES,
    "logistics_transport": Sector.LOGISTICS_TRANSPORT,
    "logistique et transport": Sector.LOGISTICS_TRANSPORT,
    "logistique & transport": Sector.LOGISTICS_TRANSPORT,
    "logistique": Sector.LOGISTICS_TRANSPORT,
}


def _normalize_key(raw: str) -> str:
    nfkd = unicodedata.normalize("NFKD", raw.strip().lower())
    ascii_only = "".join(ch for ch in nfkd if not unicodedata.combining(ch))
    return ascii_only.replace("'", "").replace(" ", "_").replace("-", "_")


def _parse_sector(raw: str) -> Sector:
    cleaned = raw.strip()
    if not cleaned:
        raise ValueError("Secteur obligatoire.")
    nfkd = unicodedata.normalize("NFKD", cleaned.lower())
    ascii_only = "".join(ch for ch in nfkd if not unicodedata.combining(ch)).strip()
    if ascii_only in SECTOR_ALIASES:
        return SECTOR_ALIASES[ascii_only]
    return Sector(cleaned.lower())


def _decode_csv_bytes(content: bytes) -> str:
    for encoding in ("utf-8-sig", "cp1252", "latin-1"):
        try:
            return content.decode(encoding)
        except UnicodeDecodeError:
            continue
    raise ValueError("Impossible de lire l'encodage du fichier.")


def _detect_csv_delimiter(text: str) -> str:
    first_line = text.splitlines()[0] if text.splitlines() else ""
    if first_line.count(";") > first_line.count(","):
        return ";"
    return ","


def compute_ebitda_margin(revenue: Decimal | None, ebitda: Decimal | None) -> Decimal | None:
    if revenue is None or ebitda is None or revenue == 0:
        return None
    return ((ebitda / revenue) * Decimal("100")).quantize(Decimal("0.01"))


def _parse_optional_decimal(raw: str | None) -> Decimal | None:
    if raw is None:
        return None
    cleaned = raw.strip().replace(" ", "").replace(",", ".")
    if not cleaned:
        return None
    try:
        return Decimal(cleaned)
    except InvalidOperation as exc:
        raise ValueError(f"Valeur numérique invalide : {raw!r}") from exc


def _parse_optional_int(raw: str | None) -> int | None:
    if raw is None:
        return None
    cleaned = raw.strip()
    if not cleaned:
        return None
    return int(Decimal(cleaned))


def _parse_bool(raw: str | None) -> bool:
    if raw is None:
        return False
    return raw.strip().lower() in {"1", "true", "yes", "y", "oui"}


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
        organization_id: str = "default",
        country: str | None = None,
        sector: str | None = None,
        currency: str | None = None,
        validation_status: str | None = None,
        search: str | None = None,
        min_revenue: Decimal | None = None,
        min_ebitda_margin: Decimal | None = None,
        incomplete_only: bool = False,
        sort_by: str = "name",
        sort_dir: str = "asc",
        limit: int = 50,
        offset: int = 0,
    ) -> CompanyListResponse:
        needs_memory_processing = (
            min_revenue is not None
            or min_ebitda_margin is not None
            or incomplete_only
            or sort_by != "name"
            or sort_dir != "asc"
        )
        companies, total = await self._repository.list_companies(
            session,
            organization_id=organization_id,
            country=country,
            sector=sector,
            currency=currency,
            validation_status=validation_status,
            search=search,
            limit=None if needs_memory_processing else limit,
            offset=0 if needs_memory_processing else offset,
        )

        summaries = [_to_summary(company) for company in companies]

        if min_revenue is not None:
            summaries = [
                item
                for item in summaries
                if item.latest_revenue is not None and item.latest_revenue >= min_revenue
            ]

        if min_ebitda_margin is not None:
            summaries = [
                item
                for item in summaries
                if item.ebitda_margin is not None and item.ebitda_margin >= min_ebitda_margin
            ]

        if incomplete_only:
            company_by_id = {c.id: c for c in companies}
            incomplete_ids: set[uuid.UUID] = set()
            for comp_id, comp in company_by_id.items():
                latest = comp.financial_records[0] if comp.financial_records else None
                if (
                    latest is None
                    or latest.revenue is None
                    or latest.ebitda is None
                    or latest.net_income is None
                ):
                    incomplete_ids.add(comp_id)
            summaries = [item for item in summaries if item.id in incomplete_ids]

        reverse = sort_dir.lower() == "desc"
        if sort_by == "name":
            summaries.sort(key=lambda item: item.name.lower(), reverse=reverse)
        elif sort_by == "country":
            summaries.sort(key=lambda item: (item.country, item.name.lower()), reverse=reverse)
        elif sort_by in {"revenue", "ebitda", "ebitda_margin"}:
            attr = {
                "revenue": "latest_revenue",
                "ebitda": "latest_ebitda",
                "ebitda_margin": "ebitda_margin",
            }[sort_by]
            present = [item for item in summaries if getattr(item, attr) is not None]
            missing = [item for item in summaries if getattr(item, attr) is None]
            present.sort(key=lambda item: getattr(item, attr), reverse=reverse)
            summaries = present + missing

        if needs_memory_processing:
            total = len(summaries)
            summaries = summaries[offset : offset + limit]

        return CompanyListResponse(
            items=summaries,
            total=total,
            limit=limit,
            offset=offset,
        )

    async def get_company(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
        *,
        organization_id: str = "default",
    ) -> CompanyDetail | None:
        company = await self._repository.get_by_id(
            session, company_id, organization_id=organization_id
        )
        return _to_detail(company) if company is not None else None

    async def create_company(
        self,
        session: AsyncSession,
        payload: CompanyCreate,
        *,
        organization_id: str = "default",
    ) -> CompanyDetail:
        company = await self._repository.create(session, payload, organization_id=organization_id)
        return _to_detail(company)

    async def update_company(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
        payload: CompanyUpdate,
        *,
        organization_id: str = "default",
    ) -> CompanyDetail | None:
        company = await self._repository.get_by_id(
            session, company_id, organization_id=organization_id
        )
        if company is None:
            return None
        updated = await self._repository.update(session, company, payload)
        return _to_detail(updated)

    async def delete_company(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
        *,
        organization_id: str = "default",
    ) -> bool:
        company = await self._repository.get_by_id(
            session, company_id, organization_id=organization_id
        )
        if company is None:
            return False
        await self._repository.delete(session, company)
        return True

    async def upsert_financial_record(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
        payload: FinancialRecordCreate,
        *,
        organization_id: str = "default",
    ) -> FinancialRecord | None:
        company = await self._repository.get_by_id(
            session, company_id, organization_id=organization_id
        )
        if company is None:
            return None
        return await self._repository.upsert_financial_record(session, company_id, payload)

    def _extract_rows_from_csv(self, content: bytes) -> list[dict[str, str]]:
        text = _decode_csv_bytes(content)
        delimiter = _detect_csv_delimiter(text)
        reader = csv.DictReader(io.StringIO(text), delimiter=delimiter)
        rows: list[dict[str, str]] = []
        for raw_row in reader:
            normalized: dict[str, str] = {}
            for key, val in raw_row.items():
                if not key:
                    continue
                canonical = HEADER_ALIASES.get(_normalize_key(key))
                if canonical:
                    normalized[canonical] = val.strip() if val is not None else ""
            if any(normalized.values()):
                rows.append(normalized)
        return rows

    def _extract_rows_from_excel(self, content: bytes) -> list[dict[str, str]]:
        workbook = load_workbook(io.BytesIO(content), read_only=True, data_only=True)
        sheet = workbook.active
        if sheet is None:
            return []
        iterator = sheet.iter_rows(values_only=True)
        header_row = next(iterator, None)
        if not header_row:
            return []

        canonical_headers = [
            HEADER_ALIASES.get(_normalize_key(str(cell))) if cell is not None else None
            for cell in header_row
        ]
        rows: list[dict[str, str]] = []
        for values in iterator:
            normalized: dict[str, str] = {}
            for col_name, cell in zip(canonical_headers, values, strict=False):
                if col_name and cell is not None:
                    normalized[col_name] = str(cell).strip()
            if any(normalized.values()):
                rows.append(normalized)
        workbook.close()
        return rows

    async def import_tabular_file(
        self,
        session: AsyncSession,
        content: bytes,
        *,
        filename: str,
        organization_id: str = "default",
    ) -> CSVImportResponse:
        is_excel = filename.lower().endswith(".xlsx")
        source_type = DataSourceType.EXCEL_IMPORT if is_excel else DataSourceType.CSV_IMPORT
        rows = (
            self._extract_rows_from_excel(content)
            if is_excel
            else self._extract_rows_from_csv(content)
        )

        imported = 0
        skipped = 0
        errors: list[CSVImportRowError] = []

        for row_num, row in enumerate(rows, start=2):
            try:
                currency = row.get("currency") or "USD"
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
                            source_name=filename,
                            source_type=source_type,
                        )
                    )

                payload = CompanyCreate(
                    name=row.get("name", ""),
                    country=row.get("country", ""),
                    sector=_parse_sector(row.get("sector", "")),
                    city=row.get("city") or None,
                    website=row.get("website") or None,
                    description=row.get("description") or None,
                    founded_year=_parse_optional_int(row.get("founded_year")),
                    employee_count=_parse_optional_int(row.get("employee_count")),
                    currency=currency,
                    source_name=filename,
                    source_type=source_type,
                    is_synthetic=_parse_bool(row.get("is_synthetic")),
                    financial_records=financial_records,
                )
                await self._repository.create(session, payload, organization_id=organization_id)
                imported += 1
            except (ValidationError, ValueError) as exc:
                skipped += 1
                errors.append(CSVImportRowError(row=row_num, error=str(exc)))

        return CSVImportResponse(imported=imported, skipped=skipped, errors=errors)
