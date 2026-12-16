from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import Company, InvestmentThesis, ScreeningResult, ScreeningRun, Sector


async def test_create_thesis_and_screening_snapshot(db_session: AsyncSession) -> None:
    thesis = InvestmentThesis(
        name="Croissance Mid-Market UEMOA",
        target_countries=["CI", "SN"],
        target_sectors=[Sector.AGRO_INDUSTRY.value, Sector.TECH_TELECOM.value],
        min_revenue=Decimal("10000000.00"),
        min_ebitda_margin=Decimal("15.00"),
    )
    company = Company(
        name="Ivoire Cacao Processing SA",
        country="CI",
        sector=Sector.AGRO_INDUSTRY.value,
    )
    db_session.add_all([thesis, company])
    await db_session.flush()

    run = ScreeningRun(
        thesis_id=thesis.id,
        name="Screening Q1",
        thesis_name=thesis.name,
        thesis_snapshot={"weight_financial": 35, "target_countries": ["CI", "SN"]},
        companies_evaluated=1,
        average_score=Decimal("82.50"),
    )
    result = ScreeningResult(
        screening_run=run,
        company_id=company.id,
        company_name_snapshot=company.name,
        country_snapshot=company.country,
        sector_snapshot=company.sector,
        rank=1,
        overall_score=Decimal("82.50"),
        financial_score=Decimal("85.00"),
        operational_score=Decimal("80.00"),
        strategic_score=Decimal("100.00"),
        risk_score=Decimal("70.00"),
        data_completeness=Decimal("90.00"),
    )
    db_session.add_all([run, result])
    await db_session.commit()

    fetched_run = (
        await db_session.execute(select(ScreeningRun).where(ScreeningRun.id == run.id))
    ).scalar_one()
    assert fetched_run.thesis_snapshot["weight_financial"] == 35
    assert fetched_run.average_score == Decimal("82.50")
