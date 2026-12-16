import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import Company, FinancialRecord
from app.schemas.company import CompanyCreate, CompanyUpdate, FinancialRecordCreate


class CompanyRepository:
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
        limit: int | None = 50,
        offset: int = 0,
    ) -> tuple[list[Company], int]:
        filters = [Company.organization_id == organization_id]
        if country:
            filters.append(Company.country == country.strip().upper())
        if sector:
            filters.append(Company.sector == sector.strip().lower())
        if currency:
            filters.append(Company.currency == currency.strip().upper())
        if validation_status:
            filters.append(Company.validation_status == validation_status.strip().lower())
        if search:
            pattern = f"%{search.strip()}%"
            filters.append(Company.name.ilike(pattern))

        count_stmt = select(func.count(Company.id)).where(*filters)
        total = int((await session.execute(count_stmt)).scalar_one())

        stmt = (
            select(Company)
            .where(*filters)
            .options(selectinload(Company.financial_records))
            .order_by(Company.name.asc())
        )
        if limit is not None:
            stmt = stmt.limit(limit).offset(offset)
        items = list((await session.execute(stmt)).scalars().all())
        return items, total

    async def get_by_id(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
        *,
        organization_id: str = "default",
    ) -> Company | None:
        stmt = (
            select(Company)
            .where(Company.id == company_id, Company.organization_id == organization_id)
            .options(selectinload(Company.financial_records))
        )
        return (await session.execute(stmt)).scalar_one_or_none()

    async def create(
        self,
        session: AsyncSession,
        payload: CompanyCreate,
        *,
        organization_id: str = "default",
    ) -> Company:
        company_data = payload.model_dump(exclude={"financial_records"})
        company_data["organization_id"] = organization_id
        company_data["sector"] = payload.sector.value
        company_data["source_type"] = payload.source_type.value
        company_data["validation_status"] = payload.validation_status.value

        company = Company(**company_data)
        for record_payload in payload.financial_records:
            record_data = record_payload.model_dump()
            record_data["source_type"] = record_payload.source_type.value
            record_data["validation_status"] = record_payload.validation_status.value
            company.financial_records.append(FinancialRecord(**record_data))

        session.add(company)
        await session.commit()
        loaded = await self.get_by_id(session, company.id, organization_id=organization_id)
        assert loaded is not None
        return loaded

    async def update(
        self,
        session: AsyncSession,
        company: Company,
        payload: CompanyUpdate,
    ) -> Company:
        updates = payload.model_dump(exclude_unset=True)
        for field, value in updates.items():
            if field in {"sector", "source_type", "validation_status"} and value is not None:
                setattr(company, field, value.value)
            else:
                setattr(company, field, value)

        await session.commit()
        loaded = await self.get_by_id(session, company.id, organization_id=company.organization_id)
        assert loaded is not None
        return loaded

    async def delete(self, session: AsyncSession, company: Company) -> None:
        await session.delete(company)
        await session.commit()

    async def upsert_financial_record(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
        payload: FinancialRecordCreate,
    ) -> FinancialRecord:
        stmt = select(FinancialRecord).where(
            FinancialRecord.company_id == company_id,
            FinancialRecord.fiscal_year == payload.fiscal_year,
        )
        existing = (await session.execute(stmt)).scalar_one_or_none()

        record_data = payload.model_dump()
        record_data["source_type"] = payload.source_type.value
        record_data["validation_status"] = payload.validation_status.value

        if existing is not None:
            for field, value in record_data.items():
                setattr(existing, field, value)
            record = existing
        else:
            record = FinancialRecord(company_id=company_id, **record_data)
            session.add(record)

        await session.commit()
        await session.refresh(record)
        return record
