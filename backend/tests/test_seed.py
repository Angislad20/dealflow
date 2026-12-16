from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.seed import DEMO_COMPANIES, seed_demo_companies
from app.models import Company, Sector


async def test_seed_demo_companies_is_idempotent(db_session: AsyncSession) -> None:
    first_inserted = await seed_demo_companies(db_session)
    second_inserted = await seed_demo_companies(db_session)

    assert first_inserted == len(DEMO_COMPANIES)
    assert second_inserted == 0

    companies = list((await db_session.execute(select(Company))).scalars().all())
    assert len(companies) == len(DEMO_COMPANIES)
    assert all(company.is_synthetic for company in companies)
    assert {company.country for company in companies} == {"CI", "SN", "GH"}
    assert {company.sector for company in companies} == {sector.value for sector in Sector}
