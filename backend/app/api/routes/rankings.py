import csv
import io
import uuid
from decimal import Decimal
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query, status
from fastapi.responses import Response
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser, get_current_user
from app.core.database import get_db
from app.models.enums import Sector
from app.repositories.screening import ScreeningRepository
from app.schemas.screening import ScreeningResultRead, ScreeningRunSummary
from app.services.scoring.engine import RELIABILITY_RANK, ReliabilityLevel

router = APIRouter(prefix="/rankings", tags=["rankings"])
screening_repo = ScreeningRepository()

RELIABILITY_LABELS_FR: dict[ReliabilityLevel, str] = {
    "high": "Élevée",
    "medium": "Moyenne",
    "low": "Faible",
}


class RankingsResponse(BaseModel):
    screening_run: ScreeningRunSummary | None
    items: list[ScreeningResultRead]
    total: int


@router.get("", response_model=RankingsResponse)
async def get_rankings(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    screening_id: uuid.UUID | None = None,
    country: Annotated[str | None, Query(min_length=2, max_length=2)] = None,
    sector: Sector | None = None,
    min_score: Annotated[Decimal | None, Query(ge=0, le=100)] = None,
    min_reliability: ReliabilityLevel | None = None,
    company_ids: Annotated[list[uuid.UUID] | None, Query()] = None,
) -> RankingsResponse:
    org_id = current_user.organization_id
    if screening_id is not None:
        run = await screening_repo.get_run_by_id(db, screening_id, organization_id=org_id)
        if run is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Screening not found",
            )
    else:
        recent = await screening_repo.list_runs(db, organization_id=org_id, limit=1)
        if not recent:
            return RankingsResponse(screening_run=None, items=[], total=0)
        run = await screening_repo.get_run_by_id(db, recent[0].id, organization_id=org_id)
        if run is None:
            return RankingsResponse(screening_run=None, items=[], total=0)

    filtered = list(run.results)
    if country:
        target_country = country.strip().upper()
        filtered = [r for r in filtered if r.country_snapshot.upper() == target_country]
    if sector is not None:
        filtered = [r for r in filtered if r.sector_snapshot == sector.value]
    if min_score is not None:
        filtered = [r for r in filtered if r.overall_score >= min_score]
    if company_ids:
        allowed = set(company_ids)
        filtered = [r for r in filtered if r.company_id in allowed]

    items = [ScreeningResultRead.model_validate(r) for r in filtered]
    if min_reliability is not None:
        threshold = RELIABILITY_RANK[min_reliability]
        items = [item for item in items if RELIABILITY_RANK[item.reliability_level] >= threshold]

    return RankingsResponse(
        screening_run=ScreeningRunSummary.model_validate(run),
        items=items,
        total=len(items),
    )


EXPORT_HEADERS = [
    "Rang",
    "Entreprise",
    "Pays",
    "Secteur",
    "Devise",
    "Chiffre d'affaires",
    "EBITDA",
    "Marge EBITDA (%)",
    "Croissance CA (%)",
    "Dette / EBITDA",
    "Score global (/100)",
    "Financier",
    "Opérationnel",
    "Stratégique",
    "Risque",
    "Complétude (%)",
    "Fiabilité",
    "Points forts",
    "Points d'attention",
    "Données manquantes",
]


def _result_to_row(item: ScreeningResultRead) -> list[str]:
    snap = item.financial_snapshot
    return [
        str(item.rank),
        item.company_name_snapshot,
        item.country_snapshot,
        item.sector_snapshot,
        item.currency_snapshot,
        str(snap.get("revenue") or ""),
        str(snap.get("ebitda") or ""),
        str(snap.get("ebitda_margin") or ""),
        str(snap.get("revenue_growth") or ""),
        str(snap.get("debt_to_ebitda") or ""),
        str(item.overall_score),
        str(item.financial_score) if item.financial_score is not None else "",
        str(item.operational_score) if item.operational_score is not None else "",
        str(item.strategic_score) if item.strategic_score is not None else "",
        str(item.risk_score) if item.risk_score is not None else "",
        str(item.data_completeness),
        RELIABILITY_LABELS_FR[item.reliability_level],
        " | ".join(item.strengths),
        " | ".join(item.weaknesses),
        " | ".join(item.missing_data),
    ]


@router.get("/export")
async def export_rankings(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[CurrentUser, Depends(get_current_user)],
    format: Annotated[Literal["csv", "xlsx"], Query()] = "xlsx",
    screening_id: uuid.UUID | None = None,
    country: Annotated[str | None, Query(min_length=2, max_length=2)] = None,
    sector: Sector | None = None,
    min_score: Annotated[Decimal | None, Query(ge=0, le=100)] = None,
    min_reliability: ReliabilityLevel | None = None,
) -> Response:
    rankings = await get_rankings(
        db=db,
        current_user=current_user,
        screening_id=screening_id,
        country=country,
        sector=sector,
        min_score=min_score,
        min_reliability=min_reliability,
    )
    rows = [_result_to_row(item) for item in rankings.items]

    if format == "csv":
        buf = io.StringIO()
        writer = csv.writer(buf)
        writer.writerow(EXPORT_HEADERS)
        writer.writerows(rows)
        return Response(
            content=buf.getvalue().encode("utf-8-sig"),
            media_type="text/csv; charset=utf-8",
            headers={"Content-Disposition": 'attachment; filename="dealflow_classement.csv"'},
        )

    wb = Workbook()
    ws = wb.active
    assert ws is not None
    ws.title = "Classement DEALFLOW"
    ws.append(EXPORT_HEADERS)

    header_fill = PatternFill(start_color="242424", end_color="242424", fill_type="solid")
    header_font = Font(color="F4F1EB", bold=True)
    for cell in ws[1]:
        cell.fill = header_fill
        cell.font = header_font

    for row in rows:
        ws.append(row)

    out = io.BytesIO()
    wb.save(out)
    return Response(
        content=out.getvalue(),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="dealflow_classement.xlsx"'},
    )
