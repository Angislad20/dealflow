import asyncio
from datetime import date
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.core.security import hash_password
from app.models import (
    Company,
    DataSourceType,
    FinancialRecord,
    InvestmentThesis,
    Organization,
    Sector,
    User,
    ValidationStatus,
)
from app.schemas.company import CompanyCreate, FinancialRecordCreate
from app.schemas.screening import ThesisCreate

SEED_SOURCE = "DEALFLOW Synthetic Demo Dataset v1"
SEED_DATE = date(2026, 1, 15)


def _fin(
    year: int,
    revenue: str,
    ebitda: str | None,
    net_income: str | None,
    total_assets: str,
    total_debt: str,
    cash: str,
    equity: str,
    capex: str | None = None,
) -> FinancialRecordCreate:
    return FinancialRecordCreate(
        fiscal_year=year,
        currency="USD",
        revenue=Decimal(revenue),
        ebitda=Decimal(ebitda) if ebitda is not None else None,
        net_income=Decimal(net_income) if net_income is not None else None,
        total_assets=Decimal(total_assets),
        total_debt=Decimal(total_debt),
        cash=Decimal(cash),
        equity=Decimal(equity),
        capex=Decimal(capex) if capex is not None else None,
        source_name=SEED_SOURCE,
        source_type=DataSourceType.SYNTHETIC,
        source_date=SEED_DATE,
        validation_status=ValidationStatus.VERIFIED,
    )


DEMO_COMPANIES: list[CompanyCreate] = [
    # --- Côte d'Ivoire (CI) ---
    CompanyCreate(
        name="Ivoire Cacao Processing SA",
        country="CI",
        sector=Sector.AGRO_INDUSTRY,
        city="San-Pédro",
        website="https://ivoire-cacao-demo.example",
        description=(
            "Integrated cocoa grinding and semi-finished butter exporter "
            "serving European confectioners."
        ),
        founded_year=2014,
        employee_count=410,
        currency="USD",
        source_name=SEED_SOURCE,
        source_type=DataSourceType.SYNTHETIC,
        source_date=SEED_DATE,
        validation_status=ValidationStatus.VERIFIED,
        is_synthetic=True,
        financial_records=[
            _fin(
                2025,
                "48500000",
                "11200000",
                "6400000",
                "39000000",
                "11500000",
                "5200000",
                "21000000",
                "3100000",
            ),
            _fin(
                2024,
                "42100000",
                "9300000",
                "5100000",
                "35200000",
                "12400000",
                "4100000",
                "18200000",
                "2800000",
            ),
            _fin(
                2023,
                "36800000",
                "7700000",
                "4200000",
                "31500000",
                "13100000",
                "3400000",
                "15800000",
                "2400000",
            ),
        ],
    ),
    CompanyCreate(
        name="Lagune PayTech CI",
        country="CI",
        sector=Sector.FINANCIAL_SERVICES,
        city="Abidjan",
        website="https://lagune-paytech-demo.example",
        description="B2B merchant acquiring and treasury orchestration platform across WAEMU.",
        founded_year=2018,
        employee_count=135,
        currency="USD",
        source_name=SEED_SOURCE,
        source_type=DataSourceType.SYNTHETIC,
        source_date=SEED_DATE,
        validation_status=ValidationStatus.VERIFIED,
        is_synthetic=True,
        financial_records=[
            _fin(
                2025,
                "18400000",
                "5150000",
                "3100000",
                "24000000",
                "2800000",
                "8900000",
                "16500000",
                "1200000",
            ),
            _fin(
                2024,
                "13200000",
                "3300000",
                "1950000",
                "18500000",
                "3100000",
                "6200000",
                "13400000",
                "950000",
            ),
            _fin(
                2023,
                "9100000",
                "1820000",
                "980000",
                "13200000",
                "3400000",
                "4100000",
                "10900000",
                "700000",
            ),
        ],
    ),
    CompanyCreate(
        name="Abidjan ColdChain Logistics",
        country="CI",
        sector=Sector.LOGISTICS_TRANSPORT,
        city="Abidjan",
        website="https://abidjan-coldchain-demo.example",
        description=(
            "Temperature-controlled warehousing and port-to-hinterland freight "
            "for pharma and perishables."
        ),
        founded_year=2016,
        employee_count=260,
        currency="USD",
        source_name=SEED_SOURCE,
        source_type=DataSourceType.SYNTHETIC,
        source_date=SEED_DATE,
        validation_status=ValidationStatus.VERIFIED,
        is_synthetic=True,
        financial_records=[
            _fin(
                2025,
                "26200000",
                "5760000",
                "2850000",
                "34000000",
                "14200000",
                "3100000",
                "15400000",
                "4200000",
            ),
            _fin(
                2024,
                "22800000",
                "4780000",
                "2200000",
                "30500000",
                "14800000",
                "2700000",
                "13100000",
                "3600000",
            ),
        ],
    ),
    CompanyCreate(
        name="Éburnie Industrial Packaging",
        country="CI",
        sector=Sector.MANUFACTURING,
        city="Abidjan",
        description=(
            "Recycled corrugated packaging and food-grade plastics manufacturer for regional FMCG."
        ),
        founded_year=2011,
        employee_count=340,
        currency="USD",
        source_name=SEED_SOURCE,
        source_type=DataSourceType.SYNTHETIC,
        source_date=SEED_DATE,
        validation_status=ValidationStatus.PENDING,
        is_synthetic=True,
        financial_records=[
            _fin(
                2025,
                "31000000",
                "4960000",
                None,
                "29500000",
                "15600000",
                "1900000",
                "11200000",
                None,
            ),
            _fin(
                2024,
                "29400000",
                "4700000",
                "1850000",
                "28900000",
                "16100000",
                "1750000",
                "10500000",
                "2100000",
            ),
        ],
    ),
    # --- Sénégal (SN) ---
    CompanyCreate(
        name="Teranga Solar Grid SA",
        country="SN",
        sector=Sector.ENERGY,
        city="Dakar",
        website="https://teranga-solar-demo.example",
        description="Commercial & industrial solar-plus-storage IPP with 15-year PPA contracts.",
        founded_year=2017,
        employee_count=145,
        currency="USD",
        source_name=SEED_SOURCE,
        source_type=DataSourceType.SYNTHETIC,
        source_date=SEED_DATE,
        validation_status=ValidationStatus.VERIFIED,
        is_synthetic=True,
        financial_records=[
            _fin(
                2025,
                "29500000",
                "12400000",
                "5900000",
                "68000000",
                "31000000",
                "7400000",
                "31500000",
                "8500000",
            ),
            _fin(
                2024,
                "24100000",
                "9850000",
                "4450000",
                "59000000",
                "28500000",
                "6100000",
                "26200000",
                "7900000",
            ),
            _fin(
                2023,
                "19300000",
                "7720000",
                "3200000",
                "51000000",
                "26000000",
                "4800000",
                "22100000",
                "6400000",
            ),
        ],
    ),
    CompanyCreate(
        name="Dakar Fiber & Cloud",
        country="SN",
        sector=Sector.TECH_TELECOM,
        city="Dakar",
        website="https://dakar-fiber-demo.example",
        description=(
            "Tier-III carrier-neutral data center and enterprise fiber connectivity operator."
        ),
        founded_year=2019,
        employee_count=110,
        currency="USD",
        source_name=SEED_SOURCE,
        source_type=DataSourceType.SYNTHETIC,
        source_date=SEED_DATE,
        validation_status=ValidationStatus.VERIFIED,
        is_synthetic=True,
        financial_records=[
            _fin(
                2025,
                "21800000",
                "8280000",
                "4100000",
                "41000000",
                "12500000",
                "6800000",
                "24000000",
                "5100000",
            ),
            _fin(
                2024,
                "16900000",
                "6080000",
                "2900000",
                "35000000",
                "11800000",
                "5100000",
                "19900000",
                "4800000",
            ),
            _fin(
                2023,
                "12400000",
                "4210000",
                "1800000",
                "29500000",
                "11200000",
                "3600000",
                "16800000",
                "4100000",
            ),
        ],
    ),
    CompanyCreate(
        name="Sénégal Pharma Diagnostics",
        country="SN",
        sector=Sector.HEALTHCARE,
        city="Dakar",
        website="https://sn-diagnostics-demo.example",
        description=(
            "Network of 14 accredited clinical laboratories and imaging centers in Dakar and Thiès."
        ),
        founded_year=2015,
        employee_count=220,
        currency="USD",
        source_name=SEED_SOURCE,
        source_type=DataSourceType.SYNTHETIC,
        source_date=SEED_DATE,
        validation_status=ValidationStatus.VERIFIED,
        is_synthetic=True,
        financial_records=[
            _fin(
                2025,
                "19600000",
                "4900000",
                "2750000",
                "22500000",
                "5400000",
                "4300000",
                "14800000",
                "1800000",
            ),
            _fin(
                2024,
                "16800000",
                "4030000",
                "2180000",
                "19800000",
                "5900000",
                "3500000",
                "12400000",
                "1500000",
            ),
        ],
    ),
    CompanyCreate(
        name="Casamance Cashew Collective",
        country="SN",
        sector=Sector.AGRO_INDUSTRY,
        city="Ziguinchor",
        description=(
            "Organic cashew shelling and roasting cooperative exporting to "
            "North America and Europe."
        ),
        founded_year=2013,
        employee_count=290,
        currency="USD",
        source_name=SEED_SOURCE,
        source_type=DataSourceType.SYNTHETIC,
        source_date=SEED_DATE,
        validation_status=ValidationStatus.FLAGGED,
        is_synthetic=True,
        financial_records=[
            _fin(
                2025,
                "14200000",
                "1990000",
                "620000",
                "16800000",
                "9800000",
                "950000",
                "5400000",
                "1100000",
            ),
            _fin(
                2024,
                "13800000",
                "2100000",
                "710000",
                "16100000",
                "9400000",
                "1100000",
                "5100000",
                "900000",
            ),
        ],
    ),
    # --- Ghana (GH) ---
    CompanyCreate(
        name="Accra HealthNet Clinics",
        country="GH",
        sector=Sector.HEALTHCARE,
        city="Accra",
        website="https://accra-healthnet-demo.example",
        description=(
            "Multi-specialty outpatient clinic group with integrated HMO billing and telemedicine."
        ),
        founded_year=2016,
        employee_count=310,
        currency="USD",
        source_name=SEED_SOURCE,
        source_type=DataSourceType.SYNTHETIC,
        source_date=SEED_DATE,
        validation_status=ValidationStatus.VERIFIED,
        is_synthetic=True,
        financial_records=[
            _fin(
                2025,
                "27400000",
                "6580000",
                "3600000",
                "31200000",
                "7800000",
                "5900000",
                "19800000",
                "2600000",
            ),
            _fin(
                2024,
                "22900000",
                "5270000",
                "2850000",
                "27400000",
                "8100000",
                "4600000",
                "16500000",
                "2100000",
            ),
            _fin(
                2023,
                "18700000",
                "4110000",
                "2100000",
                "24000000",
                "8500000",
                "3700000",
                "13900000",
                "1900000",
            ),
        ],
    ),
    CompanyCreate(
        name="Tema Maritime & Freight Ltd",
        country="GH",
        sector=Sector.LOGISTICS_TRANSPORT,
        city="Tema",
        website="https://tema-freight-demo.example",
        description=(
            "Bonded container depot, customs brokerage, and cross-border Sahel corridor trucking."
        ),
        founded_year=2012,
        employee_count=380,
        currency="USD",
        source_name=SEED_SOURCE,
        source_type=DataSourceType.SYNTHETIC,
        source_date=SEED_DATE,
        validation_status=ValidationStatus.VERIFIED,
        is_synthetic=True,
        financial_records=[
            _fin(
                2025,
                "38900000",
                "8950000",
                "4750000",
                "46500000",
                "15400000",
                "6400000",
                "25800000",
                "4800000",
            ),
            _fin(
                2024,
                "34600000",
                "7610000",
                "3900000",
                "42800000",
                "16200000",
                "5300000",
                "22100000",
                "4100000",
            ),
        ],
    ),
    CompanyCreate(
        name="GoldCoast Cloud Systems",
        country="GH",
        sector=Sector.TECH_TELECOM,
        city="Accra",
        website="https://goldcoast-cloud-demo.example",
        description=(
            "Enterprise ERP and mobile field-force SaaS tailored for West African distributors."
        ),
        founded_year=2020,
        employee_count=95,
        currency="USD",
        source_name=SEED_SOURCE,
        source_type=DataSourceType.SYNTHETIC,
        source_date=SEED_DATE,
        validation_status=ValidationStatus.VERIFIED,
        is_synthetic=True,
        financial_records=[
            _fin(
                2025,
                "11800000",
                "3070000",
                "1950000",
                "14200000",
                "1200000",
                "6500000",
                "11400000",
                "650000",
            ),
            _fin(
                2024,
                "8400000",
                "1850000",
                "1100000",
                "10500000",
                "1400000",
                "4400000",
                "8600000",
                "520000",
            ),
        ],
    ),
    CompanyCreate(
        name="Kumasi Steel & Building Materials",
        country="GH",
        sector=Sector.MANUFACTURING,
        city="Kumasi",
        description=(
            "Structural steel fabrication and pre-cast concrete components "
            "for commercial construction."
        ),
        founded_year=2009,
        employee_count=460,
        currency="USD",
        source_name=SEED_SOURCE,
        source_type=DataSourceType.SYNTHETIC,
        source_date=SEED_DATE,
        validation_status=ValidationStatus.PENDING,
        is_synthetic=True,
        financial_records=[
            _fin(
                2025,
                "44200000",
                "6190000",
                "2100000",
                "52000000",
                "27800000",
                "2200000",
                "18900000",
                "3900000",
            ),
            _fin(
                2024,
                "41500000",
                None,
                "1950000",
                "49800000",
                "26500000",
                "2400000",
                "17200000",
                "3400000",
            ),
        ],
    ),
]


async def seed_demo_companies(session: AsyncSession) -> int:
    inserted = 0
    for payload in DEMO_COMPANIES:
        existing_stmt = select(Company.id).where(
            Company.name == payload.name,
            Company.country == payload.country,
        )
        if (await session.execute(existing_stmt)).scalar_one_or_none() is not None:
            continue

        company_data = payload.model_dump(exclude={"financial_records"})
        company_data["sector"] = payload.sector.value
        company_data["source_type"] = payload.source_type.value
        company_data["validation_status"] = payload.validation_status.value

        company = Company(**company_data)
        for rec in payload.financial_records:
            rec_data = rec.model_dump()
            rec_data["source_type"] = rec.source_type.value
            rec_data["validation_status"] = rec.validation_status.value
            company.financial_records.append(FinancialRecord(**rec_data))

        session.add(company)
        inserted += 1

    await session.commit()
    return inserted


DEMO_THESES: list[ThesisCreate] = [
    ThesisCreate(
        name="Croissance Mid-Market Afrique de l'Ouest",
        description=(
            "Participation majoritaire ou minoritaire structurante dans des PME/ETI "
            "rentables à forte croissance en Côte d'Ivoire, au Sénégal et au Ghana."
        ),
        target_countries=["CI", "SN", "GH"],
        target_sectors=[
            Sector.AGRO_INDUSTRY,
            Sector.TECH_TELECOM,
            Sector.HEALTHCARE,
            Sector.FINANCIAL_SERVICES,
        ],
        min_revenue=Decimal("15000000"),
        min_ebitda_margin=Decimal("18.00"),
        min_revenue_growth=Decimal("12.00"),
        max_debt_to_ebitda=Decimal("3.00"),
        min_employees=80,
        min_years_operating=5,
        weight_financial=35,
        weight_operational=20,
        weight_strategic=30,
        weight_risk=15,
    ),
    ThesisCreate(
        name="Infrastructure, Énergie & Logistique",
        description=(
            "Actifs réels et opérateurs d'infrastructures critiques générant des flux "
            "contractuels prévisibles dans les corridors ouest-africains."
        ),
        target_countries=["CI", "SN", "GH"],
        target_sectors=[
            Sector.ENERGY,
            Sector.LOGISTICS_TRANSPORT,
            Sector.MANUFACTURING,
        ],
        min_revenue=Decimal("20000000"),
        min_ebitda_margin=Decimal("20.00"),
        min_revenue_growth=Decimal("10.00"),
        max_debt_to_ebitda=Decimal("3.50"),
        min_employees=100,
        min_years_operating=6,
        weight_financial=40,
        weight_operational=20,
        weight_strategic=25,
        weight_risk=15,
    ),
]


async def seed_demo_theses(session: AsyncSession) -> int:
    inserted = 0
    for payload in DEMO_THESES:
        existing_stmt = select(InvestmentThesis.id).where(InvestmentThesis.name == payload.name)
        if (await session.execute(existing_stmt)).scalar_one_or_none() is not None:
            continue

        data = payload.model_dump()
        data["target_sectors"] = [sector.value for sector in payload.target_sectors]
        session.add(InvestmentThesis(**data))
        inserted += 1

    await session.commit()
    return inserted


async def seed_demo_auth(session: AsyncSession) -> bool:
    org = (
        await session.execute(select(Organization).where(Organization.id == "default"))
    ).scalar_one_or_none()
    if org is None:
        session.add(Organization(id="default", name="Fonds Afrique de l'Ouest I"))

    demo_user = (
        await session.execute(select(User).where(User.email == "demo@dealflow.local"))
    ).scalar_one_or_none()
    created = False
    if demo_user is None:
        session.add(
            User(
                organization_id="default",
                email="demo@dealflow.local",
                full_name="Analyste Démo",
                role="admin",
                password_hash=hash_password("dealflow-demo-2026"),
                is_active=True,
            )
        )
        created = True
    await session.commit()
    return created


async def main() -> None:
    async with AsyncSessionLocal() as session:
        await seed_demo_auth(session)
        inserted_companies = await seed_demo_companies(session)
        inserted_theses = await seed_demo_theses(session)
    print(
        f"Seeded {inserted_companies} companies ({len(DEMO_COMPANIES)} defined), "
        f"{inserted_theses} theses ({len(DEMO_THESES)} defined), "
        "and demo account (demo@dealflow.local / dealflow-demo-2026)."
    )


if __name__ == "__main__":
    asyncio.run(main())
