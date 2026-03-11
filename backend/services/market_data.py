from __future__ import annotations

import asyncio
import logging
import time
from typing import Any

import yfinance as yf
import pandas as pd

logger = logging.getLogger(__name__)

TRACKED_ASSETS: dict[str, dict[str, str]] = {
    "CL=F":     {"name": "Oil",     "class": "commodities", "symbol_display": "USOIL"},
    "GC=F":     {"name": "Gold",    "class": "commodities", "symbol_display": "XAU/USD"},
    "NG=F":     {"name": "Gas",     "class": "commodities", "symbol_display": "NGAS"},
    "^GSPC":    {"name": "S&P 500", "class": "equities",    "symbol_display": "SPX"},
    "^DJI":     {"name": "Dow",     "class": "equities",    "symbol_display": "DJI"},
    "EURUSD=X": {"name": "EUR/USD", "class": "forex",       "symbol_display": "EUR/USD"},
    "GBPUSD=X": {"name": "GBP/USD", "class": "forex",       "symbol_display": "GBP/USD"},
    "BTC-USD":  {"name": "Bitcoin", "class": "crypto",      "symbol_display": "BTC"},
    "ETH-USD":  {"name": "Ethereum","class": "crypto",      "symbol_display": "ETH"},
}

CACHE_TTL = 300  # 5 minutes

_price_cache: dict[str, Any] = {}
_price_cache_ts: float = 0.0
_candle_cache: dict[str, tuple[float, list[dict]]] = {}


def _fetch_prices_sync() -> dict[str, dict[str, Any]]:
    """Fetch current prices for all tracked assets (synchronous)."""
    results: dict[str, dict[str, Any]] = {}
    symbols = list(TRACKED_ASSETS.keys())
    try:
        tickers = yf.Tickers(" ".join(symbols))
        for sym in symbols:
            meta = TRACKED_ASSETS[sym]
            try:
                info = tickers.tickers[sym].fast_info
                price = float(info.get("lastPrice", 0) or info.get("last_price", 0))
                prev = float(info.get("previousClose", price) or info.get("previous_close", price))
                change = ((price - prev) / prev * 100) if prev else 0.0
                results[sym] = {
                    "symbol": sym,
                    "display": meta["symbol_display"],
                    "name": meta["name"],
                    "asset_class": meta["class"],
                    "price": round(price, 2),
                    "change_pct": round(change, 2),
                }
            except Exception as exc:
                logger.debug("Price fetch error for %s: %s", sym, exc)
    except Exception as exc:
        logger.warning("Batch price fetch failed: %s", exc)
    return results


async def get_prices() -> dict[str, dict[str, Any]]:
    """Return cached prices or fetch fresh from yfinance."""
    global _price_cache, _price_cache_ts
    if _price_cache and (time.time() - _price_cache_ts) < CACHE_TTL:
        return _price_cache
    try:
        data = await asyncio.to_thread(_fetch_prices_sync)
        if data:
            _price_cache = data
            _price_cache_ts = time.time()
            logger.info("Market prices refreshed (%d assets)", len(data))
        return _price_cache
    except Exception as exc:
        logger.warning("Price refresh failed: %s", exc)
        return _price_cache


def _fetch_candles_sync(symbol: str, period: str, interval: str) -> list[dict[str, Any]]:
    """Fetch OHLCV candle data for a single asset (synchronous)."""
    ticker = yf.Ticker(symbol)
    df: pd.DataFrame = ticker.history(period=period, interval=interval)
    if df.empty:
        return []
    candles: list[dict[str, Any]] = []
    for ts, row in df.iterrows():
        candles.append({
            "time": int(pd.Timestamp(ts).timestamp()),
            "open": round(float(row["Open"]), 4),
            "high": round(float(row["High"]), 4),
            "low": round(float(row["Low"]), 4),
            "close": round(float(row["Close"]), 4),
            "volume": int(row.get("Volume", 0)),
        })
    return candles


async def get_candles(
    symbol: str,
    period: str = "5d",
    interval: str = "15m",
) -> list[dict[str, Any]]:
    """Return candle data with cache."""
    cache_key = f"{symbol}:{period}:{interval}"
    cached = _candle_cache.get(cache_key)
    if cached and (time.time() - cached[0]) < CACHE_TTL:
        return cached[1]
    try:
        data = await asyncio.to_thread(_fetch_candles_sync, symbol, period, interval)
        if data:
            _candle_cache[cache_key] = (time.time(), data)
        return data
    except Exception as exc:
        logger.warning("Candle fetch for %s failed: %s", symbol, exc)
        return cached[1] if cached else []


async def refresh_cache() -> None:
    """Called by scheduler to keep prices warm."""
    await get_prices()
