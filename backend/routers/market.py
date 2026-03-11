from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException, Query

from models.schemas import (
    CandleResponse,
    MarketPriceItem,
    MarketPricesResponse,
    ScenarioRequest,
    ScenarioResponse,
    SignalItem,
    SignalsResponse,
)
from services.market_data import TRACKED_ASSETS, get_candles, get_prices
from services.scenario_engine import run_scenario
from services.signal_engine import generate_signals, get_cached_signals

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/market", tags=["market"])


@router.get("/prices", response_model=MarketPricesResponse)
async def market_prices():
    """Return current prices for all tracked assets."""
    data = await get_prices()
    if not data:
        raise HTTPException(status_code=503, detail="Market data unavailable")
    return MarketPricesResponse(
        assets=[MarketPriceItem(**v) for v in data.values()],
    )


@router.get("/candles/{symbol}", response_model=CandleResponse)
async def market_candles(
    symbol: str,
    period: str = Query("5d", pattern=r"^(1d|5d|1mo|3mo)$"),
    interval: str = Query("15m", pattern=r"^(1m|5m|15m|1h|1d)$"),
):
    """Return OHLCV candle data for a specific symbol."""
    if symbol not in TRACKED_ASSETS:
        raise HTTPException(status_code=404, detail=f"Symbol {symbol} not tracked")
    candles = await get_candles(symbol, period=period, interval=interval)
    meta = TRACKED_ASSETS[symbol]
    return CandleResponse(
        symbol=symbol,
        display=meta["symbol_display"],
        candles=candles,
    )


@router.get("/signals", response_model=SignalsResponse)
async def market_signals():
    """Return latest AI-generated trading signals."""
    signals = get_cached_signals()
    if not signals:
        try:
            signals = await generate_signals()
        except Exception as exc:
            logger.warning("Signal generation failed: %s", exc)
            raise HTTPException(status_code=503, detail="Signals unavailable") from exc
    return SignalsResponse(signals=[SignalItem(**s) for s in signals])


@router.post("/scenario", response_model=ScenarioResponse)
async def what_if_scenario(req: ScenarioRequest):
    """Run a what-if scenario and return adjusted risk landscape."""
    try:
        result = await run_scenario(
            oil_shock=req.oil_shock,
            rate_change=req.rate_change,
            escalation=req.escalation,
            supply_chain=req.supply_chain,
            cyber_threat=req.cyber_threat,
        )
    except Exception as exc:
        logger.warning("Scenario failed: %s", exc)
        raise HTTPException(status_code=503, detail="Scenario engine unavailable") from exc
    return ScenarioResponse(**result)
