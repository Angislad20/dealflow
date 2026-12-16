import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.models.enums import Sector
from app.schemas.company import (
    CompanyCreate,
    CompanyDetail,
    CompanyListResponse,
    CompanyUpdate,
    CSVImportResponse,
    FinancialRecordCreate,
    FinancialRecordRead,
)
from app.services.companies.service import CompanyService

router = APIRouter(prefix="/companies", tags=["companies"])
service = CompanyService()


@router.get("", response_model=CompanyListResponse)
async def list_companies(
    db: Annotated[AsyncSession, Depends(get_db)],
    country: Annotated[str | None, Query(min_length=2, max_length=2)] = None,
    sector: Sector | None = None,
    search: Annotated[str | None, Query(max_length=120)] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> CompanyListResponse:
    return await service.list_companies(
        db,
        country=country,
        sector=sector.value if sector is not None else None,
        search=search,
        limit=limit,
        offset=offset,
    )


@router.post("", response_model=CompanyDetail, status_code=status.HTTP_201_CREATED)
async def create_company(
    payload: CompanyCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> CompanyDetail:
    return await service.create_company(db, payload)


@router.post("/import", response_model=CSVImportResponse)
async def import_companies_csv(
    db: Annotated[AsyncSession, Depends(get_db)],
    file: Annotated[UploadFile, File(...)],
) -> CSVImportResponse:
    filename = file.filename or "upload.csv"
    if not filename.lower().endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only CSV files are supported on this endpoint.",
        )

    content = await file.read()
    try:
        return await service.import_csv(db, content, source_name=filename)
    except UnicodeDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV file must be UTF-8 encoded.",
        ) from exc


@router.get("/{company_id}", response_model=CompanyDetail)
async def get_company(
    company_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> CompanyDetail:
    company = await service.get_company(db, company_id)
    if company is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")
    return company


@router.patch("/{company_id}", response_model=CompanyDetail)
async def update_company(
    company_id: uuid.UUID,
    payload: CompanyUpdate,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> CompanyDetail:
    company = await service.update_company(db, company_id, payload)
    if company is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")
    return company


@router.delete("/{company_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_company(
    company_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> None:
    deleted = await service.delete_company(db, company_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")


@router.put("/{company_id}/financials", response_model=FinancialRecordRead)
async def upsert_financial_record(
    company_id: uuid.UUID,
    payload: FinancialRecordCreate,
    db: Annotated[AsyncSession, Depends(get_db)],
) -> FinancialRecordRead:
    record = await service.upsert_financial_record(db, company_id, payload)
    if record is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Company not found")
    return FinancialRecordRead.model_validate(record)
