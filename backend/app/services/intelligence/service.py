import json
import logging
import uuid
from decimal import Decimal
from typing import Any

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models import AIAnalysis, Company, FinancialRecord
from app.schemas.intelligence import (
    AIAnalysisRead,
    AnalyzeCompanyRequest,
    ChatRequest,
    ChatResponse,
    SourceCitation,
)
from app.services.intelligence.provider import LLMProvider, get_live_llm_provider

logger = logging.getLogger(__name__)

COUNTRY_NAMES = {"CI": "Côte d'Ivoire", "SN": "Sénégal", "GH": "Ghana"}
SECTOR_NAMES = {
    "agro_industry": "Agro-industrie",
    "tech_telecom": "Technologies & Télécommunications",
    "manufacturing": "Industrie & Manufacturing",
    "energy": "Énergie",
    "healthcare": "Santé",
    "financial_services": "Services financiers",
    "logistics_transport": "Logistique & Transport",
}


def _fmt_money(value: Decimal | None, currency: str) -> str:
    if value is None:
        return "non renseigné"
    if abs(value) >= Decimal("1000000"):
        return f"{(value / Decimal('1000000')):.1f}M {currency}"
    return f"{value:.0f} {currency}"


def _build_sources(
    company: Company,
    records: list[FinancialRecord],
    document_title: str | None = None,
) -> list[SourceCitation]:
    sources: list[SourceCitation] = [
        SourceCitation(
            id="S1",
            label=f"Fiche entreprise — {company.name}",
            source_type=company.source_type,
            reference=f"{company.source_name} ({company.validation_status})",
        )
    ]
    for rec in records[:3]:
        sources.append(
            SourceCitation(
                id=f"S{len(sources) + 1}",
                label=f"États financiers {rec.fiscal_year}",
                source_type=rec.source_type,
                reference=f"{rec.source_name} · Devise {rec.currency}",
            )
        )
    if document_title:
        sources.append(
            SourceCitation(
                id=f"S{len(sources) + 1}",
                label=f"Document analysé — {document_title}",
                source_type="document",
                reference=document_title,
            )
        )
    return sources


def _grounded_analysis_payload(
    company: Company,
    records: list[FinancialRecord],
    document_title: str | None,
    document_excerpt: str | None,
    sources: list[SourceCitation],
) -> dict[str, Any]:
    country = COUNTRY_NAMES.get(company.country.upper(), company.country.upper())
    sector = SECTOR_NAMES.get(company.sector, company.sector)
    latest = records[0] if records else None
    previous = records[1] if len(records) >= 2 else None

    profile_tag = f"[{sources[0].id}]" if sources else ""
    latest_fin_tag = f"[{sources[1].id}]" if latest and len(sources) > 1 else ""
    prev_fin_tag = f"[{sources[2].id}]" if previous and len(sources) > 2 else ""
    doc_source = next((s for s in sources if s.source_type == "document"), None)
    doc_tag = f"[{doc_source.id}]" if doc_source else ""

    rec_currency = latest.currency if latest else company.currency
    rev_str = _fmt_money(latest.revenue if latest else None, rec_currency)
    ebitda_str = _fmt_money(latest.ebitda if latest else None, rec_currency)

    margin_note = "marge EBITDA non calculable faute de données complètes"
    margin_val: Decimal | None = None
    if latest and latest.revenue and latest.ebitda and latest.revenue > 0:
        margin_val = (latest.ebitda / latest.revenue) * Decimal("100")
        margin_note = f"marge EBITDA de {margin_val:.1f}%"

    growth_note: str | None = None
    if latest and previous and latest.revenue and previous.revenue and previous.revenue > 0:
        growth = ((latest.revenue - previous.revenue) / previous.revenue) * Decimal("100")
        growth_note = (
            f"croissance annuelle du CA de {growth:.1f}% "
            f"entre {previous.fiscal_year} et {latest.fiscal_year}"
        )

    fin_ref = f" {latest_fin_tag}" if latest_fin_tag else ""
    growth_ref = f" {latest_fin_tag}{prev_fin_tag}" if latest_fin_tag and prev_fin_tag else fin_ref

    summary_parts = [
        f"{company.name} opère dans le secteur {sector} en {country} {profile_tag}",
        f"avec un CA récent de {rev_str}, un EBITDA de {ebitda_str} ({margin_note}){fin_ref}.",
    ]
    if growth_note:
        summary_parts.append(f"La trajectoire montre une {growth_note}{growth_ref}.")
    if document_title:
        summary_parts.append(
            f"L'extrait documentaire « {document_title} » a été intégré à l'analyse {doc_tag}."
        )

    opportunities = [
        f"Consolidation de la position régionale ({sector}) en {country} {profile_tag}.",
    ]
    if growth_note:
        opportunities.append(
            f"Poursuite de la dynamique de croissance observée ({growth_note}){growth_ref}."
        )
    if margin_val is not None and margin_val >= Decimal("20"):
        opportunities.append(
            f"Capacité d'autofinancement élevée ({margin_note}) permettant une expansion{fin_ref}."
        )

    risks: list[str] = []
    if latest and latest.total_debt and latest.ebitda and latest.ebitda > 0:
        leverage = latest.total_debt / latest.ebitda
        if leverage > Decimal("3"):
            risks.append(
                f"Levier financier élevé ({leverage:.2f}x EBITDA) "
                f"à encadrer en structuration{fin_ref}."
            )
    if company.validation_status != "verified":
        risks.append(
            f"Statut de validation des données « {company.validation_status} » : "
            f"audit requis {profile_tag}."
        )
    if not latest or latest.net_income is None or latest.ebitda is None:
        risks.append(
            f"Certaines métriques financières restent manquantes et nécessitent une revue{fin_ref}."
        )
    if not risks:
        risks.append(
            f"Exposition macroéconomique régionale et dépendance aux clients clés {profile_tag}."
        )

    signals = [
        f"Base de données : {len(records)} exercice(s) financier(s) historisé(s){fin_ref}.",
    ]
    if company.employee_count is not None:
        signals.append(
            f"Organisation structurée ({company.employee_count} collaborateurs) {profile_tag}."
        )
    if document_excerpt:
        excerpt_preview = document_excerpt.strip().replace("\n", " ")[:160]
        signals.append(f"Extrait documentaire relevé : « {excerpt_preview}... » {doc_tag}".strip())

    return {
        "summary": " ".join(summary_parts),
        "business_model": (
            f"{company.description} {profile_tag}"
            if company.description
            else f"Acteur du secteur {sector} implanté en {country} {profile_tag}."
        ),
        "competitive_position": (
            f"Positionnement dans le secteur {sector} ({country}) {profile_tag} "
            f"soutenu par {margin_note} sur le dernier exercice disponible{fin_ref}."
        ),
        "growth_opportunities": opportunities,
        "operational_risks": risks,
        "strategic_signals": signals,
    }


class IntelligenceService:
    def __init__(self, provider: LLMProvider | None = None) -> None:
        self._explicit_provider = provider

    def _resolve_provider(self) -> LLMProvider | None:
        return self._explicit_provider or get_live_llm_provider()

    async def _load_company(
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

    async def analyze_company(
        self,
        session: AsyncSession,
        payload: AnalyzeCompanyRequest,
        *,
        organization_id: str = "default",
    ) -> AIAnalysisRead | None:
        company = await self._load_company(
            session, payload.company_id, organization_id=organization_id
        )
        if company is None:
            return None

        records = sorted(company.financial_records, key=lambda r: r.fiscal_year, reverse=True)
        sources = _build_sources(company, records, payload.document_title)
        analysis_type = "document" if payload.document_excerpt else "qualitative"

        provider = self._resolve_provider()
        provider_name = "grounded-engine"
        model_name = "dealflow-grounded-v1"
        structured = _grounded_analysis_payload(
            company, records, payload.document_title, payload.document_excerpt, sources
        )

        if provider is not None:
            lang_instruction = (
                "in clear institutional English"
                if payload.language == "en"
                else "en français institutionnel"
            )
            system_prompt = (
                f"You are a senior Private Equity analyst. Respond ONLY in valid JSON "
                f"{lang_instruction} with keys: summary, business_model, competitive_position, "
                "growth_opportunities, operational_risks, strategic_signals. "
                "Cite the exact source IDs inline (e.g. [S1], [S2]) next to every financial "
                "figure or key factual claim, using ONLY the provided source IDs. "
                "NEVER invent any financial figure or source."
            )
            context = {
                "sources": [s.model_dump() for s in sources],
                "company": {
                    "name": company.name,
                    "country": company.country,
                    "sector": company.sector,
                    "description": company.description,
                    "founded_year": company.founded_year,
                    "employee_count": company.employee_count,
                    "validation_status": company.validation_status,
                },
                "financials": [
                    {
                        "fiscal_year": r.fiscal_year,
                        "currency": r.currency,
                        "revenue": str(r.revenue) if r.revenue is not None else None,
                        "ebitda": str(r.ebitda) if r.ebitda is not None else None,
                        "net_income": str(r.net_income) if r.net_income is not None else None,
                        "total_debt": str(r.total_debt) if r.total_debt is not None else None,
                    }
                    for r in records[:3]
                ],
                "document_title": payload.document_title,
                "document_excerpt": payload.document_excerpt,
            }
            try:
                llm_res = await provider.complete(
                    system_prompt=system_prompt,
                    user_prompt=json.dumps(context, ensure_ascii=False),
                    json_mode=True,
                )
                parsed = json.loads(llm_res.content)
                if isinstance(parsed, dict) and "summary" in parsed:
                    structured = {
                        "summary": str(parsed.get("summary", structured["summary"])),
                        "business_model": str(
                            parsed.get("business_model", structured["business_model"])
                        ),
                        "competitive_position": str(
                            parsed.get("competitive_position", structured["competitive_position"])
                        ),
                        "growth_opportunities": list(
                            parsed.get("growth_opportunities", structured["growth_opportunities"])
                        ),
                        "operational_risks": list(
                            parsed.get("operational_risks", structured["operational_risks"])
                        ),
                        "strategic_signals": list(
                            parsed.get("strategic_signals", structured["strategic_signals"])
                        ),
                    }
                    provider_name = llm_res.provider_name
                    model_name = llm_res.model_name
            except Exception as exc:
                logger.warning("LLM analyze fallback triggered: %s", type(exc).__name__)

        record = AIAnalysis(
            company_id=company.id,
            analysis_type=analysis_type,
            provider_name=provider_name,
            model_name=model_name,
            summary=structured["summary"],
            business_model=structured["business_model"],
            competitive_position=structured["competitive_position"],
            growth_opportunities=structured["growth_opportunities"],
            operational_risks=structured["operational_risks"],
            strategic_signals=structured["strategic_signals"],
            sources=[source.model_dump() for source in sources],
        )
        session.add(record)
        await session.commit()
        await session.refresh(record)
        return AIAnalysisRead.model_validate(record)

    async def list_company_analyses(
        self,
        session: AsyncSession,
        company_id: uuid.UUID,
        *,
        organization_id: str = "default",
    ) -> list[AIAnalysisRead]:
        stmt = (
            select(AIAnalysis)
            .join(Company, AIAnalysis.company_id == Company.id)
            .where(
                AIAnalysis.company_id == company_id,
                Company.organization_id == organization_id,
            )
            .order_by(AIAnalysis.created_at.desc())
        )
        rows = list((await session.execute(stmt)).scalars().all())
        return [AIAnalysisRead.model_validate(item) for item in rows]

    async def chat(
        self,
        session: AsyncSession,
        payload: ChatRequest,
        *,
        organization_id: str = "default",
    ) -> ChatResponse:
        citations: list[SourceCitation] = []
        context_lines: list[str] = []

        if payload.company_id is not None:
            company = await self._load_company(
                session, payload.company_id, organization_id=organization_id
            )
            if company is not None:
                records = sorted(
                    company.financial_records, key=lambda r: r.fiscal_year, reverse=True
                )
                citations = _build_sources(company, records)
                context_lines.append(
                    f"[S1] Entreprise : {company.name} ({company.country}, {company.sector}), "
                    f"statut {company.validation_status}."
                )
                if company.description:
                    context_lines.append(f"[S1] Activité : {company.description}")
                for idx, rec in enumerate(records[:3], start=2):
                    context_lines.append(
                        f"[S{idx}] Exercice {rec.fiscal_year} ({rec.currency}) : "
                        f"CA {_fmt_money(rec.revenue, rec.currency)}, "
                        f"EBITDA {_fmt_money(rec.ebitda, rec.currency)}, "
                        f"Résultat net {_fmt_money(rec.net_income, rec.currency)}, "
                        f"Dette {_fmt_money(rec.total_debt, rec.currency)}."
                    )
        else:
            stmt = (
                select(Company)
                .where(Company.organization_id == organization_id)
                .options(selectinload(Company.financial_records))
                .limit(15)
            )
            companies = list((await session.execute(stmt)).scalars().all())
            for idx, comp in enumerate(companies, start=1):
                recs = sorted(comp.financial_records, key=lambda r: r.fiscal_year, reverse=True)
                latest = recs[0] if recs else None
                rec_currency = latest.currency if latest else comp.currency
                source_id = f"S{idx}"
                citations.append(
                    SourceCitation(
                        id=source_id,
                        label=f"{comp.name} ({comp.country})",
                        source_type=comp.source_type,
                        reference=(
                            f"Exercice {latest.fiscal_year} · {latest.source_name}"
                            if latest
                            else comp.source_name
                        ),
                    )
                )
                context_lines.append(
                    f"[{source_id}] {comp.name} ({comp.country}, {comp.sector}) : "
                    f"CA {_fmt_money(latest.revenue if latest else None, rec_currency)}, "
                    f"EBITDA {_fmt_money(latest.ebitda if latest else None, rec_currency)}, "
                    f"Dette {_fmt_money(latest.total_debt if latest else None, rec_currency)}"
                )

        provider = self._resolve_provider()
        if provider is not None:
            lang_instruction = (
                "in concise institutional English"
                if payload.language == "en"
                else "en français de façon concise et factuelle"
            )
            system_prompt = (
                f"You are the DEALFLOW investment assistant for Private Equity teams. "
                f"Respond {lang_instruction}, grounded strictly in the provided context. "
                "Cite the corresponding source IDs inline (e.g. [S1], [S2]) next to every "
                "financial figure or key factual claim. Never invent figures or sources."
            )
            try:
                llm_res = await provider.complete(
                    system_prompt=system_prompt,
                    user_prompt=(
                        f"Contexte disponible :\n{chr(10).join(context_lines)}\n\n"
                        f"Question de l'analyste : {payload.question}"
                    ),
                )
                return ChatResponse(
                    answer=llm_res.content,
                    citations=citations,
                    provider_name=llm_res.provider_name,
                    model_name=llm_res.model_name,
                )
            except Exception as exc:
                logger.warning("LLM chat fallback triggered (%s): %s", type(exc).__name__, exc)

        fallback_note = (
            "Le fournisseur LLM configuré n'a pas répondu (vérifiez les logs backend, "
            "le nom du modèle ou le quota)."
            if provider is not None
            else "Configurez LLM_API_KEY côté backend pour activer un LLM en direct."
        )
        fallback_answer = (
            f"Synthèse basée exclusivement sur les données disponibles pour votre question "
            f"« {payload.question} » :\n\n"
            + ("\n".join(context_lines) if context_lines else "Aucune donnée enregistrée.")
            + f"\n\nNote : {fallback_note}"
        )
        return ChatResponse(
            answer=fallback_answer,
            citations=citations,
            provider_name="grounded-engine",
            model_name="dealflow-grounded-v1",
        )
