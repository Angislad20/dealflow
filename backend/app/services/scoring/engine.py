import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime
from decimal import Decimal
from typing import Any, Literal

from app.models import Company, FinancialRecord, InvestmentThesis

PillarName = Literal["financial", "operational", "strategic", "risk"]
CriterionStatus = Literal["passed", "failed", "missing"]
ReliabilityLevel = Literal["high", "medium", "low"]

RELIABILITY_RANK: dict[ReliabilityLevel, int] = {
    "low": 0,
    "medium": 1,
    "high": 2,
}

HUNDRED = Decimal("100")
ZERO = Decimal("0")
TWO_DECIMALS = Decimal("0.01")


def compute_reliability(
    *,
    data_completeness: Decimal,
    financial_score: Decimal | None,
    operational_score: Decimal | None,
    strategic_score: Decimal | None,
    risk_score: Decimal | None,
) -> tuple[ReliabilityLevel, int]:
    """Classify score reliability separately from the score itself.

    Renormalizing available pillars avoids penalizing missing data as zero,
    but an evaluation with sparse data or no financial pillar must never be
    mistaken for a high-confidence score.
    """
    evaluated_pillars = sum(
        1
        for score in (financial_score, operational_score, strategic_score, risk_score)
        if score is not None
    )
    if (
        data_completeness >= Decimal("80.00")
        and evaluated_pillars == 4
        and financial_score is not None
    ):
        return "high", evaluated_pillars
    if (
        data_completeness >= Decimal("50.00")
        and evaluated_pillars >= 3
        and financial_score is not None
    ):
        return "medium", evaluated_pillars
    return "low", evaluated_pillars


def _q(value: Decimal) -> Decimal:
    return value.quantize(TWO_DECIMALS)


def _clamp_score(value: Decimal) -> Decimal:
    if value < ZERO:
        return ZERO
    if value > HUNDRED:
        return HUNDRED
    return _q(value)


def _fmt_money(value: Decimal, currency: str) -> str:
    abs_val = abs(value)
    if abs_val >= Decimal("1000000000"):
        return f"{(value / Decimal('1000000000')):.2f}B {currency}"
    if abs_val >= Decimal("1000000"):
        return f"{(value / Decimal('1000000')):.1f}M {currency}"
    return f"{value:.0f} {currency}"


@dataclass(frozen=True)
class ThesisConfig:
    name: str
    target_countries: tuple[str, ...] = ()
    target_sectors: tuple[str, ...] = ()
    min_revenue: Decimal | None = None
    max_revenue: Decimal | None = None
    min_ebitda: Decimal | None = None
    min_ebitda_margin: Decimal | None = None
    min_revenue_growth: Decimal | None = None
    max_debt_to_ebitda: Decimal | None = None
    min_employees: int | None = None
    min_years_operating: int | None = None
    require_verified_data: bool = False
    exclude_flagged: bool = True
    weight_financial: int = 35
    weight_operational: int = 20
    weight_strategic: int = 30
    weight_risk: int = 15

    @classmethod
    def from_model(cls, thesis: InvestmentThesis) -> "ThesisConfig":
        return cls(
            name=thesis.name,
            target_countries=tuple(c.upper() for c in thesis.target_countries),
            target_sectors=tuple(s.lower() for s in thesis.target_sectors),
            min_revenue=thesis.min_revenue,
            max_revenue=thesis.max_revenue,
            min_ebitda=thesis.min_ebitda,
            min_ebitda_margin=thesis.min_ebitda_margin,
            min_revenue_growth=thesis.min_revenue_growth,
            max_debt_to_ebitda=thesis.max_debt_to_ebitda,
            min_employees=thesis.min_employees,
            min_years_operating=thesis.min_years_operating,
            require_verified_data=thesis.require_verified_data,
            exclude_flagged=thesis.exclude_flagged,
            weight_financial=thesis.weight_financial,
            weight_operational=thesis.weight_operational,
            weight_strategic=thesis.weight_strategic,
            weight_risk=thesis.weight_risk,
        )

    def to_snapshot(self) -> dict[str, Any]:
        return {
            "name": self.name,
            "target_countries": list(self.target_countries),
            "target_sectors": list(self.target_sectors),
            "min_revenue": str(self.min_revenue) if self.min_revenue is not None else None,
            "max_revenue": str(self.max_revenue) if self.max_revenue is not None else None,
            "min_ebitda": str(self.min_ebitda) if self.min_ebitda is not None else None,
            "min_ebitda_margin": (
                str(self.min_ebitda_margin) if self.min_ebitda_margin is not None else None
            ),
            "min_revenue_growth": (
                str(self.min_revenue_growth) if self.min_revenue_growth is not None else None
            ),
            "max_debt_to_ebitda": (
                str(self.max_debt_to_ebitda) if self.max_debt_to_ebitda is not None else None
            ),
            "min_employees": self.min_employees,
            "min_years_operating": self.min_years_operating,
            "require_verified_data": self.require_verified_data,
            "exclude_flagged": self.exclude_flagged,
            "weight_financial": self.weight_financial,
            "weight_operational": self.weight_operational,
            "weight_strategic": self.weight_strategic,
            "weight_risk": self.weight_risk,
        }


@dataclass(frozen=True)
class CriterionResult:
    pillar: PillarName
    key: str
    label: str
    status: CriterionStatus
    score: Decimal | None
    actual_value: str | None
    target_value: str
    explanation: str

    def to_dict(self) -> dict[str, Any]:
        return {
            "pillar": self.pillar,
            "key": self.key,
            "label": self.label,
            "status": self.status,
            "score": str(self.score) if self.score is not None else None,
            "actual_value": self.actual_value,
            "target_value": self.target_value,
            "explanation": self.explanation,
        }


@dataclass
class CompanyScoreResult:
    company_id: uuid.UUID
    company_name: str
    country: str
    sector: str
    currency: str
    overall_score: Decimal
    financial_score: Decimal | None
    operational_score: Decimal | None
    strategic_score: Decimal | None
    risk_score: Decimal | None
    data_completeness: Decimal
    reliability_level: ReliabilityLevel = "low"
    evaluated_pillars: int = 0
    financial_snapshot: dict[str, Any] = field(default_factory=dict)
    criteria_breakdown: list[CriterionResult] = field(default_factory=list)
    strengths: list[str] = field(default_factory=list)
    weaknesses: list[str] = field(default_factory=list)
    missing_data: list[str] = field(default_factory=list)
    rank: int = 0


def _score_min_threshold(actual: Decimal, target: Decimal) -> tuple[CriterionStatus, Decimal]:
    if target <= ZERO:
        return ("passed", HUNDRED) if actual >= target else ("failed", ZERO)
    if actual >= target:
        return ("passed", HUNDRED)
    if actual <= ZERO:
        return ("failed", ZERO)
    ratio_score = _clamp_score((actual / target) * HUNDRED)
    return ("failed", min(ratio_score, Decimal("99.00")))


def _score_max_threshold(actual: Decimal, target: Decimal) -> tuple[CriterionStatus, Decimal]:
    if actual <= target:
        return ("passed", HUNDRED)
    if target <= ZERO:
        return ("failed", ZERO)
    overshoot = (actual - target) / target
    return ("failed", _clamp_score(HUNDRED - overshoot * HUNDRED))


def _pillar_average(criteria: list[CriterionResult], pillar: PillarName) -> Decimal | None:
    scores = [c.score for c in criteria if c.pillar == pillar and c.score is not None]
    if not scores:
        return None
    total = sum(scores, ZERO)
    return _q(total / Decimal(len(scores)))


def _sorted_financials(records: list[FinancialRecord]) -> list[FinancialRecord]:
    return sorted(records, key=lambda rec: rec.fiscal_year, reverse=True)


def evaluate_company(
    company: Company,
    thesis: ThesisConfig,
    *,
    reference_year: int | None = None,
) -> CompanyScoreResult:
    current_year = reference_year or datetime.now(UTC).year
    records = _sorted_financials(list(company.financial_records))
    latest = records[0] if records else None
    previous = records[1] if len(records) >= 2 else None

    revenue = latest.revenue if latest else None
    ebitda = latest.ebitda if latest else None
    net_income = latest.net_income if latest else None
    total_debt = latest.total_debt if latest else None
    cash = latest.cash if latest else None
    currency = latest.currency if latest else company.currency

    ebitda_margin: Decimal | None = None
    if revenue is not None and ebitda is not None and revenue > ZERO:
        ebitda_margin = _q((ebitda / revenue) * HUNDRED)

    revenue_growth: Decimal | None = None
    if (
        revenue is not None
        and previous is not None
        and previous.revenue is not None
        and previous.revenue > ZERO
    ):
        revenue_growth = _q(((revenue - previous.revenue) / previous.revenue) * HUNDRED)

    debt_to_ebitda: Decimal | None = None
    if total_debt is not None and ebitda is not None and ebitda > ZERO:
        debt_to_ebitda = _q(total_debt / ebitda)

    criteria: list[CriterionResult] = []
    missing_data: list[str] = []

    # --- 1. Financial pillar ---
    if thesis.min_revenue is not None:
        target_str = f">= {_fmt_money(thesis.min_revenue, currency)}"
        if revenue is None:
            missing_data.append("Chiffre d'affaires (dernier exercice)")
            criteria.append(
                CriterionResult(
                    pillar="financial",
                    key="min_revenue",
                    label="Chiffre d'affaires minimal",
                    status="missing",
                    score=None,
                    actual_value=None,
                    target_value=target_str,
                    explanation="Donnée absente : critère exclu du dénominateur sans pénalité.",
                )
            )
        else:
            status, score = _score_min_threshold(revenue, thesis.min_revenue)
            criteria.append(
                CriterionResult(
                    pillar="financial",
                    key="min_revenue",
                    label="Chiffre d'affaires minimal",
                    status=status,
                    score=score,
                    actual_value=_fmt_money(revenue, currency),
                    target_value=target_str,
                    explanation=(
                        f"CA de {_fmt_money(revenue, currency)} conforme au seuil."
                        if status == "passed"
                        else f"CA de {_fmt_money(revenue, currency)} inférieur au seuil cible."
                    ),
                )
            )

    if thesis.max_revenue is not None:
        target_str = f"<= {_fmt_money(thesis.max_revenue, currency)}"
        if revenue is None:
            if "Chiffre d'affaires (dernier exercice)" not in missing_data:
                missing_data.append("Chiffre d'affaires (dernier exercice)")
            criteria.append(
                CriterionResult(
                    pillar="financial",
                    key="max_revenue",
                    label="Chiffre d'affaires maximal",
                    status="missing",
                    score=None,
                    actual_value=None,
                    target_value=target_str,
                    explanation="Donnée absente : critère exclu du dénominateur sans pénalité.",
                )
            )
        else:
            status, score = _score_max_threshold(revenue, thesis.max_revenue)
            criteria.append(
                CriterionResult(
                    pillar="financial",
                    key="max_revenue",
                    label="Chiffre d'affaires maximal",
                    status=status,
                    score=score,
                    actual_value=_fmt_money(revenue, currency),
                    target_value=target_str,
                    explanation=(
                        f"CA dans la taille cible ({_fmt_money(revenue, currency)})."
                        if status == "passed"
                        else f"CA supérieur au plafond de la thèse ({target_str})."
                    ),
                )
            )

    if thesis.min_ebitda is not None:
        target_str = f">= {_fmt_money(thesis.min_ebitda, currency)}"
        if ebitda is None:
            missing_data.append("EBITDA (dernier exercice)")
            criteria.append(
                CriterionResult(
                    pillar="financial",
                    key="min_ebitda",
                    label="EBITDA minimal",
                    status="missing",
                    score=None,
                    actual_value=None,
                    target_value=target_str,
                    explanation="Donnée absente : critère exclu du dénominateur sans pénalité.",
                )
            )
        else:
            status, score = _score_min_threshold(ebitda, thesis.min_ebitda)
            criteria.append(
                CriterionResult(
                    pillar="financial",
                    key="min_ebitda",
                    label="EBITDA minimal",
                    status=status,
                    score=score,
                    actual_value=_fmt_money(ebitda, currency),
                    target_value=target_str,
                    explanation=(
                        f"EBITDA de {_fmt_money(ebitda, currency)} au-dessus du seuil."
                        if status == "passed"
                        else f"EBITDA de {_fmt_money(ebitda, currency)} sous le seuil cible."
                    ),
                )
            )

    margin_target = (
        thesis.min_ebitda_margin if thesis.min_ebitda_margin is not None else Decimal("15.00")
    )
    if ebitda_margin is None:
        missing_data.append("Marge EBITDA (CA ou EBITDA manquant)")
        criteria.append(
            CriterionResult(
                pillar="financial",
                key="ebitda_margin",
                label="Marge EBITDA",
                status="missing",
                score=None,
                actual_value=None,
                target_value=f">= {margin_target:.1f}%",
                explanation="Impossible de calculer la marge EBITDA faute de CA ou d'EBITDA.",
            )
        )
    else:
        status, score = _score_min_threshold(ebitda_margin, margin_target)
        criteria.append(
            CriterionResult(
                pillar="financial",
                key="ebitda_margin",
                label="Marge EBITDA",
                status=status,
                score=score,
                actual_value=f"{ebitda_margin:.1f}%",
                target_value=f">= {margin_target:.1f}%",
                explanation=(
                    f"Marge EBITDA solide ({ebitda_margin:.1f}%)."
                    if status == "passed"
                    else f"Marge EBITDA ({ebitda_margin:.1f}%) inférieure à {margin_target:.1f}%."
                ),
            )
        )

    growth_target = (
        thesis.min_revenue_growth if thesis.min_revenue_growth is not None else Decimal("10.00")
    )
    if revenue_growth is None:
        missing_data.append("Croissance du CA (historique < 2 exercices)")
        criteria.append(
            CriterionResult(
                pillar="financial",
                key="revenue_growth",
                label="Croissance du CA (YoY)",
                status="missing",
                score=None,
                actual_value=None,
                target_value=f">= {growth_target:.1f}%",
                explanation=(
                    "Moins de 2 exercices disponibles pour calculer la croissance annuelle."
                ),
            )
        )
    else:
        status, score = _score_min_threshold(revenue_growth, growth_target)
        criteria.append(
            CriterionResult(
                pillar="financial",
                key="revenue_growth",
                label="Croissance du CA (YoY)",
                status=status,
                score=score,
                actual_value=f"{revenue_growth:.1f}%",
                target_value=f">= {growth_target:.1f}%",
                explanation=(
                    f"Croissance annuelle soutenue ({revenue_growth:.1f}%)."
                    if status == "passed"
                    else (
                        f"Croissance annuelle ({revenue_growth:.1f}%) "
                        f"en deçà de {growth_target:.1f}%."
                    )
                ),
            )
        )

    if net_income is None:
        missing_data.append("Résultat net (dernier exercice)")
        criteria.append(
            CriterionResult(
                pillar="financial",
                key="net_profitability",
                label="Rentabilité nette positive",
                status="missing",
                score=None,
                actual_value=None,
                target_value="> 0",
                explanation="Résultat net non renseigné : exclu du calcul sans pénalité.",
            )
        )
    else:
        is_profitable = net_income > ZERO
        criteria.append(
            CriterionResult(
                pillar="financial",
                key="net_profitability",
                label="Rentabilité nette positive",
                status="passed" if is_profitable else "failed",
                score=HUNDRED if is_profitable else ZERO,
                actual_value=_fmt_money(net_income, currency),
                target_value="> 0",
                explanation=(
                    f"Résultat net positif ({_fmt_money(net_income, currency)})."
                    if is_profitable
                    else f"Résultat net négatif ou nul ({_fmt_money(net_income, currency)})."
                ),
            )
        )

    # --- 2. Operational pillar ---
    emp_target = thesis.min_employees if thesis.min_employees is not None else 50
    if company.employee_count is None:
        missing_data.append("Effectif")
        criteria.append(
            CriterionResult(
                pillar="operational",
                key="employee_count",
                label="Taille opérationnelle (effectif)",
                status="missing",
                score=None,
                actual_value=None,
                target_value=f">= {emp_target}",
                explanation="Effectif non renseigné : exclu sans pénalité.",
            )
        )
    else:
        status, score = _score_min_threshold(Decimal(company.employee_count), Decimal(emp_target))
        criteria.append(
            CriterionResult(
                pillar="operational",
                key="employee_count",
                label="Taille opérationnelle (effectif)",
                status=status,
                score=score,
                actual_value=str(company.employee_count),
                target_value=f">= {emp_target}",
                explanation=(
                    f"Effectif structuré ({company.employee_count} collaborateurs)."
                    if status == "passed"
                    else f"Effectif ({company.employee_count}) inférieur à {emp_target}."
                ),
            )
        )

    years_target = thesis.min_years_operating if thesis.min_years_operating is not None else 5
    if company.founded_year is None:
        missing_data.append("Année de création")
        criteria.append(
            CriterionResult(
                pillar="operational",
                key="years_operating",
                label="Maturité opérationnelle",
                status="missing",
                score=None,
                actual_value=None,
                target_value=f">= {years_target} ans",
                explanation="Année de création manquante : exclue sans pénalité.",
            )
        )
    else:
        years_operating = max(0, current_year - company.founded_year)
        status, score = _score_min_threshold(Decimal(years_operating), Decimal(years_target))
        criteria.append(
            CriterionResult(
                pillar="operational",
                key="years_operating",
                label="Maturité opérationnelle",
                status=status,
                score=score,
                actual_value=f"{years_operating} ans",
                target_value=f">= {years_target} ans",
                explanation=(
                    f"Entreprise établie depuis {years_operating} ans "
                    f"(fondée en {company.founded_year})."
                    if status == "passed"
                    else f"Historique opérationnel court ({years_operating} ans)."
                ),
            )
        )

    depth_passed = len(records) >= 2
    criteria.append(
        CriterionResult(
            pillar="operational",
            key="reporting_depth",
            label="Profondeur de reporting financier",
            status="passed" if depth_passed else "failed",
            score=HUNDRED if depth_passed else Decimal("50.00") if len(records) == 1 else ZERO,
            actual_value=f"{len(records)} exercice(s)",
            target_value=">= 2 exercices",
            explanation=(
                f"Historique financier suivi sur {len(records)} exercices."
                if depth_passed
                else f"Historique limité ({len(records)} exercice)."
            ),
        )
    )

    # --- 3. Strategic fit pillar ---
    if thesis.target_countries:
        in_country = company.country.upper() in thesis.target_countries
        criteria.append(
            CriterionResult(
                pillar="strategic",
                key="target_country",
                label="Adéquation géographique",
                status="passed" if in_country else "failed",
                score=HUNDRED if in_country else ZERO,
                actual_value=company.country.upper(),
                target_value=", ".join(thesis.target_countries),
                explanation=(
                    f"Pays ({company.country.upper()}) dans le périmètre géographique de la thèse."
                    if in_country
                    else f"Pays ({company.country.upper()}) hors périmètre cible."
                ),
            )
        )
    else:
        criteria.append(
            CriterionResult(
                pillar="strategic",
                key="target_country",
                label="Adéquation géographique",
                status="passed",
                score=HUNDRED,
                actual_value=company.country.upper(),
                target_value="Tous pays",
                explanation="Aucune restriction géographique sur cette thèse.",
            )
        )

    if thesis.target_sectors:
        in_sector = company.sector.lower() in thesis.target_sectors
        criteria.append(
            CriterionResult(
                pillar="strategic",
                key="target_sector",
                label="Adéquation sectorielle",
                status="passed" if in_sector else "failed",
                score=HUNDRED if in_sector else ZERO,
                actual_value=company.sector,
                target_value=", ".join(thesis.target_sectors),
                explanation=(
                    "Secteur prioritaire aligné avec la thèse."
                    if in_sector
                    else f"Secteur ({company.sector}) hors secteurs cibles de la thèse."
                ),
            )
        )
    else:
        criteria.append(
            CriterionResult(
                pillar="strategic",
                key="target_sector",
                label="Adéquation sectorielle",
                status="passed",
                score=HUNDRED,
                actual_value=company.sector,
                target_value="Tous secteurs",
                explanation="Aucune restriction sectorielle sur cette thèse.",
            )
        )

    # --- 4. Risk profile pillar ---
    leverage_target = (
        thesis.max_debt_to_ebitda if thesis.max_debt_to_ebitda is not None else Decimal("3.50")
    )
    if total_debt is None or ebitda is None:
        missing_data.append("Ratio Dette / EBITDA (dette ou EBITDA manquant)")
        criteria.append(
            CriterionResult(
                pillar="risk",
                key="debt_to_ebitda",
                label="Levier Dette / EBITDA",
                status="missing",
                score=None,
                actual_value=None,
                target_value=f"<= {leverage_target:.1f}x",
                explanation="Dette totale ou EBITDA absent : exclu sans pénalité.",
            )
        )
    elif ebitda <= ZERO:
        criteria.append(
            CriterionResult(
                pillar="risk",
                key="debt_to_ebitda",
                label="Levier Dette / EBITDA",
                status="failed",
                score=ZERO,
                actual_value="N/A (EBITDA <= 0)",
                target_value=f"<= {leverage_target:.1f}x",
                explanation="EBITDA nul ou négatif : capacité de remboursement insuffisante.",
            )
        )
    else:
        assert debt_to_ebitda is not None
        status, score = _score_max_threshold(debt_to_ebitda, leverage_target)
        criteria.append(
            CriterionResult(
                pillar="risk",
                key="debt_to_ebitda",
                label="Levier Dette / EBITDA",
                status=status,
                score=score,
                actual_value=f"{debt_to_ebitda:.2f}x",
                target_value=f"<= {leverage_target:.1f}x",
                explanation=(
                    f"Endettement maîtrisé ({debt_to_ebitda:.2f}x EBITDA)."
                    if status == "passed"
                    else f"Endettement élevé ({debt_to_ebitda:.2f}x vs max {leverage_target:.1f}x)."
                ),
            )
        )

    if company.validation_status == "verified":
        val_status: CriterionStatus = "passed"
        val_score = HUNDRED
        val_expl = "Données vérifiées et traçables."
    elif company.validation_status == "flagged":
        val_status = "failed"
        val_score = ZERO if thesis.exclude_flagged else Decimal("30.00")
        val_expl = "Données signalées à vérifier (alerte qualité)."
    else:
        val_status = "failed" if thesis.require_verified_data else "passed"
        val_score = Decimal("50.00") if thesis.require_verified_data else Decimal("80.00")
        val_expl = "Données en attente de validation formelle."

    criteria.append(
        CriterionResult(
            pillar="risk",
            key="data_validation",
            label="Qualité et validation des données",
            status=val_status,
            score=val_score,
            actual_value=company.validation_status,
            target_value="verified" if thesis.require_verified_data else "non signalée",
            explanation=val_expl,
        )
    )

    # --- Aggregate pillar scores & overall score ---
    financial_score = _pillar_average(criteria, "financial")
    operational_score = _pillar_average(criteria, "operational")
    strategic_score = _pillar_average(criteria, "strategic")
    risk_score = _pillar_average(criteria, "risk")

    weighted_components: list[tuple[Decimal, int]] = []
    if financial_score is not None and thesis.weight_financial > 0:
        weighted_components.append((financial_score, thesis.weight_financial))
    if operational_score is not None and thesis.weight_operational > 0:
        weighted_components.append((operational_score, thesis.weight_operational))
    if strategic_score is not None and thesis.weight_strategic > 0:
        weighted_components.append((strategic_score, thesis.weight_strategic))
    if risk_score is not None and thesis.weight_risk > 0:
        weighted_components.append((risk_score, thesis.weight_risk))

    if weighted_components:
        weight_sum = sum(weight for _, weight in weighted_components)
        overall = _q(
            sum(score * Decimal(weight) for score, weight in weighted_components)
            / Decimal(weight_sum)
        )
    else:
        overall = ZERO

    evaluated_count = sum(1 for c in criteria if c.status != "missing")
    completeness = (
        _q((Decimal(evaluated_count) / Decimal(len(criteria))) * HUNDRED) if criteria else HUNDRED
    )
    reliability_level, evaluated_pillars = compute_reliability(
        data_completeness=completeness,
        financial_score=financial_score,
        operational_score=operational_score,
        strategic_score=strategic_score,
        risk_score=risk_score,
    )

    strengths = [c.explanation for c in criteria if c.status == "passed"]
    weaknesses = [
        c.explanation
        for c in sorted(
            (c for c in criteria if c.status == "failed"),
            key=lambda item: item.score if item.score is not None else ZERO,
        )
    ]

    financial_snapshot: dict[str, Any] = {
        "latest_fiscal_year": latest.fiscal_year if latest else None,
        "currency": currency,
        "revenue": str(revenue) if revenue is not None else None,
        "ebitda": str(ebitda) if ebitda is not None else None,
        "net_income": str(net_income) if net_income is not None else None,
        "ebitda_margin": str(ebitda_margin) if ebitda_margin is not None else None,
        "revenue_growth": str(revenue_growth) if revenue_growth is not None else None,
        "debt_to_ebitda": str(debt_to_ebitda) if debt_to_ebitda is not None else None,
        "total_debt": str(total_debt) if total_debt is not None else None,
        "cash": str(cash) if cash is not None else None,
    }

    return CompanyScoreResult(
        company_id=company.id,
        company_name=company.name,
        country=company.country,
        sector=company.sector,
        currency=currency,
        overall_score=overall,
        financial_score=financial_score,
        operational_score=operational_score,
        strategic_score=strategic_score,
        risk_score=risk_score,
        data_completeness=completeness,
        reliability_level=reliability_level,
        evaluated_pillars=evaluated_pillars,
        financial_snapshot=financial_snapshot,
        criteria_breakdown=criteria,
        strengths=strengths,
        weaknesses=weaknesses,
        missing_data=missing_data,
    )


def rank_evaluations(evaluations: list[CompanyScoreResult]) -> list[CompanyScoreResult]:
    ordered = sorted(
        evaluations,
        key=lambda item: (
            -item.overall_score,
            -item.data_completeness,
            item.company_name.lower(),
        ),
    )
    for idx, item in enumerate(ordered, start=1):
        item.rank = idx
    return ordered
