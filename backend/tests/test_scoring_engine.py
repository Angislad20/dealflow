import uuid
from decimal import Decimal

from app.models import Company, FinancialRecord, Sector, ValidationStatus
from app.services.scoring.engine import ThesisConfig, evaluate_company, rank_evaluations


def _make_company(
    *,
    name: str,
    country: str = "CI",
    sector: str = Sector.AGRO_INDUSTRY.value,
    founded_year: int | None = 2015,
    employee_count: int | None = 200,
    validation_status: str = ValidationStatus.VERIFIED.value,
    financials: list[FinancialRecord] | None = None,
) -> Company:
    company = Company(
        id=uuid.uuid4(),
        name=name,
        country=country,
        sector=sector,
        founded_year=founded_year,
        employee_count=employee_count,
        currency="USD",
        validation_status=validation_status,
    )
    company.financial_records = financials or []
    return company


def test_scoring_is_deterministic_and_high_for_strong_match() -> None:
    thesis = ThesisConfig(
        name="Croissance UEMOA",
        target_countries=("CI", "SN"),
        target_sectors=(Sector.AGRO_INDUSTRY.value,),
        min_revenue=Decimal("10000000"),
        min_ebitda_margin=Decimal("18.00"),
        min_revenue_growth=Decimal("10.00"),
        max_debt_to_ebitda=Decimal("3.00"),
        min_employees=100,
        min_years_operating=5,
    )
    company = _make_company(
        name="Ivoire Cacao SA",
        financials=[
            FinancialRecord(
                fiscal_year=2025,
                currency="USD",
                revenue=Decimal("30000000"),
                ebitda=Decimal("7500000"),
                net_income=Decimal("4000000"),
                total_debt=Decimal("10000000"),
                cash=Decimal("5000000"),
            ),
            FinancialRecord(
                fiscal_year=2024,
                currency="USD",
                revenue=Decimal("24000000"),
                ebitda=Decimal("5500000"),
                net_income=Decimal("2900000"),
                total_debt=Decimal("11000000"),
                cash=Decimal("4000000"),
            ),
        ],
    )

    first = evaluate_company(company, thesis, reference_year=2026)
    second = evaluate_company(company, thesis, reference_year=2026)

    assert first.overall_score == second.overall_score == Decimal("100.00")
    assert first.data_completeness == Decimal("100.00")
    assert first.reliability_level == "high"
    assert first.evaluated_pillars == 4
    assert first.missing_data == []
    assert first.weaknesses == []
    assert len(first.strengths) > 0


def test_missing_data_is_flagged_and_never_penalized_as_zero() -> None:
    thesis = ThesisConfig(
        name="Mid-Market",
        target_countries=("CI",),
        target_sectors=(Sector.AGRO_INDUSTRY.value,),
        min_revenue=Decimal("10000000"),
        min_ebitda_margin=Decimal("15.00"),
    )
    company = _make_company(
        name="Partial Data Corp",
        financials=[
            FinancialRecord(
                fiscal_year=2025,
                currency="USD",
                revenue=Decimal("20000000"),
                ebitda=Decimal("4000000"),
                net_income=None,
                total_debt=None,
            )
        ],
    )

    result = evaluate_company(company, thesis, reference_year=2026)

    # Available financial criteria (min_revenue + ebitda_margin) both pass at 100%,
    # while missing net_income and YoY growth are excluded from denominator, NOT scored as 0!
    assert result.financial_score == Decimal("100.00")
    assert result.data_completeness < Decimal("100.00")
    assert any("Résultat net" in item for item in result.missing_data)
    assert any("Croissance du CA" in item for item in result.missing_data)
    assert any("Dette / EBITDA" in item for item in result.missing_data)


def test_strategic_mismatch_and_high_leverage_lower_score() -> None:
    thesis = ThesisConfig(
        name="Santé Ghana",
        target_countries=("GH",),
        target_sectors=(Sector.HEALTHCARE.value,),
        max_debt_to_ebitda=Decimal("2.50"),
    )
    company = _make_company(
        name="Overleveraged Agro",
        country="CI",
        sector=Sector.AGRO_INDUSTRY.value,
        financials=[
            FinancialRecord(
                fiscal_year=2025,
                currency="USD",
                revenue=Decimal("15000000"),
                ebitda=Decimal("2000000"),
                net_income=Decimal("500000"),
                total_debt=Decimal("12000000"),
            )
        ],
    )

    result = evaluate_company(company, thesis, reference_year=2026)

    assert result.strategic_score == Decimal("0.00")
    assert result.overall_score < Decimal("60.00")
    assert any("Endettement élevé" in item for item in result.weaknesses)


def test_ranking_orders_companies_deterministically() -> None:
    thesis = ThesisConfig(
        name="Énergie UEMOA",
        target_countries=("CI", "SN"),
        target_sectors=(Sector.ENERGY.value,),
    )
    strong = _make_company(
        name="Alpha Solar",
        country="SN",
        sector=Sector.ENERGY.value,
        financials=[
            FinancialRecord(
                fiscal_year=2025,
                currency="USD",
                revenue=Decimal("25000000"),
                ebitda=Decimal("8000000"),
                net_income=Decimal("3000000"),
                total_debt=Decimal("10000000"),
            )
        ],
    )
    weak = _make_company(
        name="Beta Industrial",
        country="GH",
        sector=Sector.MANUFACTURING.value,
        financials=[
            FinancialRecord(
                fiscal_year=2025,
                currency="USD",
                revenue=Decimal("5000000"),
                ebitda=Decimal("-100000"),
                net_income=Decimal("-500000"),
                total_debt=Decimal("4000000"),
            )
        ],
    )

    ranked = rank_evaluations(
        [
            evaluate_company(weak, thesis, reference_year=2026),
            evaluate_company(strong, thesis, reference_year=2026),
        ]
    )

    assert [item.company_name for item in ranked] == ["Alpha Solar", "Beta Industrial"]
    assert [item.rank for item in ranked] == [1, 2]


def test_sparse_company_without_financials_has_low_reliability() -> None:
    thesis = ThesisConfig(
        name="Croissance UEMOA",
        target_countries=("CI",),
        target_sectors=(Sector.AGRO_INDUSTRY.value,),
        min_revenue=Decimal("10000000"),
    )
    sparse = _make_company(
        name="No Financials Corp",
        country="CI",
        sector=Sector.AGRO_INDUSTRY.value,
        founded_year=2014,
        employee_count=120,
        financials=[],
    )

    result = evaluate_company(sparse, thesis, reference_year=2026)

    assert result.financial_score is None
    assert result.evaluated_pillars == 3
    assert result.reliability_level == "low"
    # Strategic + operational pillars still produce a non-zero renormalized score,
    # while reliability_level clearly warns the analyst.
    assert result.overall_score > Decimal("50.00")
