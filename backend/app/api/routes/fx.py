import logging
from datetime import UTC, datetime, timedelta

import httpx
from fastapi import APIRouter
from pydantic import BaseModel

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/fx", tags=["fx"])

SUPPORTED_CURRENCIES = ("USD", "EUR", "XOF", "GHS")
FALLBACK_RATES: dict[str, float] = {
    "USD": 1.0,
    "EUR": 0.92,
    "XOF": 605.0,
    "GHS": 15.5,
}
CACHE_TTL = timedelta(hours=12)
FX_API_URL = "https://open.er-api.com/v6/latest/USD"

_cached_rates: dict[str, float] | None = None
_cached_at: datetime | None = None
_cached_source: str = "fallback"


class FxRatesResponse(BaseModel):
    base: str
    rates: dict[str, float]
    source: str
    updated_at: datetime


async def fetch_live_rates() -> dict[str, float] | None:
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            resp = await client.get(FX_API_URL)
            resp.raise_for_status()
            data = resp.json()
        raw_rates = data.get("rates")
        if not isinstance(raw_rates, dict):
            return None
        extracted = {
            code: float(raw_rates[code])
            for code in SUPPORTED_CURRENCIES
            if code in raw_rates and isinstance(raw_rates[code], int | float)
        }
        if len(extracted) == len(SUPPORTED_CURRENCIES):
            return extracted
    except Exception as exc:
        logger.warning("FX live rate fetch failed (%s): using fallback", type(exc).__name__)
    return None


@router.get("/rates", response_model=FxRatesResponse)
async def get_fx_rates() -> FxRatesResponse:
    global _cached_rates, _cached_at, _cached_source

    now = datetime.now(UTC)
    if _cached_rates is not None and _cached_at is not None and now - _cached_at < CACHE_TTL:
        return FxRatesResponse(
            base="USD",
            rates=_cached_rates,
            source=_cached_source,
            updated_at=_cached_at,
        )

    live = await fetch_live_rates()
    if live is not None:
        _cached_rates = live
        _cached_source = "live"
    else:
        _cached_rates = dict(FALLBACK_RATES)
        _cached_source = "fallback"
    _cached_at = now

    return FxRatesResponse(
        base="USD",
        rates=_cached_rates,
        source=_cached_source,
        updated_at=_cached_at,
    )
