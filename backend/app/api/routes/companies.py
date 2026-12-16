import uuid
from decimal import Decimal
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user
from app.core.database import get_db
from app.models.enums import Sector, ValidationStatus
from app.schemas.company import (
    CompanyCreate,
    CompanyDetail,
    CompanyListResponse,
    CompanyUpdate,
    CSVImportResponse,
    FinancialRecordCreate,
    FinancialRecordRead,
)
from app.services.companies.service import IMPORT_TEMPLATE_CSV, CompanyService

router = APIRouter(prefix="/companies", tags=["companies"])
service = CompanyService()


@router.get("", response_model=CompanyListResponse)
async def list_companies(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    country: Annotated[str | None, Query(min_length=2, max_length=2)] = None,
    sector: Sector | None = None,
    currency: Annotated[str | None, Query(min_length=3, max_length=3)] = None,
    validation_status: ValidationStatus | None = None,
    search: Annotated[str | None, Query(max_length=120)] = None,
    min_revenue: Annotated[Decimal | None, Query(ge=0)] = None,
    min_ebitda_margin: Annotated[Decimal | None, Query(ge=-100, le=100)] = None,
    incomplete_only: bool = False,
    sort_by: Literal["name", "country", "revenue", "ebitda", "ebitda_margin"] = "name",
    sort_dir: Literal["asc", "desc"] = "asc",
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> CompanyListResponse:
    return await service.list_companies(
        db,
        organization_id=current_user.organization_id,
        country=country,
        sector=sector.value if sector is not None else None,
        currency=currency,
        validation_status=validation_status.value if validation_status is not None else None,
        search=search,
        min_revenue=min_revenue,
        min_ebitda_margin=min_ebitda_margin,
        incomplete_only=incomplete_only,
        sort_by=sort_by,
        sort_dir=sort_dir,
        limit=limit,
        offset=offset,
    )


@router.post("", response_model=CompanyDetail, status_code=status.HTTP_201_CREATED)
async def create_company(
    payload: CompanyCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> CompanyDetail:
    return await service.create_company(db, payload, organization_id=current_user.organization_id)


@router.get("/import/template")
async def download_import_template() -> Response:
    return Response(
        content=IMPORT_TEMPLATE_CSV.encode("utf-8-sig"),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="modele_entreprises_dealflow.csv"'},
    )


@router.post("/import", response_model=CSVImportResponse)
async def import_companies_file(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    file: Annotated[UploadFile, File(...)],
) -> CSVImportResponse:
    filename = file.filename or "upload.csv"
    lower = filename.lower()
    if not (lower.endswith(".csv") or lower.endswith(".xlsx")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Formats acceptés : Excel (.xlsx) ou CSV (.csv).",
        )

    content = await file.read()
    try:
        return await service.import_tabular_file(
            db,
            content,
            filename=filename,
            organization_id=current_user.organization_id,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Impossible de lire le fichier importé : {exc}",
        ) from exc


@router.get("/{company_id}", response_model=CompanyDetail)
async def get_company(
    company_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> CompanyDetail:
    company = await service.get_company(
        db, company_id, organization_id=current_user.organization_id
    )
    if company is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")
    return company


@router.patch("/{company_id}", response_model=CompanyDetail)
async def update_company(
    company_id: uuid.UUID,
    payload: CompanyUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> CompanyDetail:
    company = await service.update_company(
        db, company_id, payload, organization_id=current_user.organization_id
    )
    if company is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")
    return company


@router.delete("/{company_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_company(
    company_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> None:
    deleted = await service.delete_company(
        db, company_id, organization_id=current_user.organization_id
    )
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")


@router.put("/{company_id}/financials", response_model=FinancialRecordRead)
async def upsert_financial_record(
    company_id: uuid.UUID,
    payload: FinancialRecordCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
) -> FinancialRecordRead:
    record = await service.upsert_financial_record(
        db, company_id, payload, organization_id=current_user.organization_id
    )
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")
    return FinancialRecordRead.model_validate(record)
