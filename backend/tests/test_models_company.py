from decimal import Decimal

import pytest
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Company, DataSourceType, FinancialRecord, Sector, ValidationStatus


async def test_create_company_with_financial_records(db_session: AsyncSession) -> None:
    company = Company(
        name="Ivoire Agro Processing SA",
        country="CI",
        sector=Sector.AGRO_INDUSTRY.value,
        city="Abidjan",
        currency="XOF",
        source_name="Synthetic Dataset",
        source_type=DataSourceType.SYNTHETIC.value,
        validation_status=ValidationStatus.VERIFIED.value,
        is_synthetic=True,
    )
    record = FinancialRecord(
        company=company,
        fiscal_year=2025,
        currency="XOF",
        revenue=Decimal("12500000000.00"),
        ebitda=Decimal("2750000000.00"),
        net_income=None,
    )
    db_session.add_all([company, record])
    await db_session.commit()

    fetched = (
        await db_session.execute(select(Company).where(Company.id == company.id))
    ).scalar_one()
    assert fetched.name == "Ivoire Agro Processing SA"
    assert fetched.is_synthetic is True

    fetched_record = (
        await db_session.execute(
            select(FinancialRecord).where(FinancialRecord.company_id == company.id)
        )
    ).scalar_one()
    assert fetched_record.revenue == Decimal("12500000000.00")
    assert fetched_record.net_income is None


async def test_duplicate_fiscal_year_raises_integrity_error(db_session: AsyncSession) -> None:
    company = Company(
        name="Dakar Energy Grid",
        country="SN",
        sector=Sector.ENERGY.value,
    )
    db_session.add(company)
    await db_session.flush()

    db_session.add_all(
        [
            FinancialRecord(company_id=company.id, fiscal_year=2024, revenue=Decimal("100.00")),
            FinancialRecord(company_id=company.id, fiscal_year=2024, revenue=Decimal("200.00")),
        ]
    )
    with pytest.raises(IntegrityError):
        await db_session.commit()
