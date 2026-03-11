from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any

from services.market_data import get_prices, TRACKED_ASSETS
from services.tension_index import get_global_risk
from services.prediction_engine import get_latest_prediction
from models.database import async_session

logger = logging.getLogger(__name__)

REGION_ASSET_MAP: dict[str, list[str]] = {
    "Middle East":    ["CL=F", "GC=F", "NG=F"],
    "East Asia":      ["^GSPC", "BTC-USD", "ETH-USD"],
    "South Asia":     ["GC=F", "CL=F"],
    "Southeast Asia":  ["^GSPC", "ETH-USD"],
    "Europe":         ["EURUSD=X", "^GSPC", "NG=F"],
    "North America":  ["^GSPC", "^DJI", "BTC-USD"],
    "South America":  ["CL=F", "GC=F"],
    "Africa":         ["CL=F", "GC=F"],
    "Central Asia":   ["NG=F", "CL=F"],
}

ASSET_SECTOR_MAP: dict[str, list[str]] = {
    "CL=F":     ["Energy"],
    "GC=F":     ["Safe Haven", "Commodities"],
    "NG=F":     ["Energy", "Utilities"],
    "^GSPC":    ["Equities", "Technology"],
    "^DJI":     ["Equities", "Industrials"],
    "EURUSD=X": ["Forex"],
    "GBPUSD=X": ["Forex"],
    "BTC-USD":  ["Crypto", "Technology"],
    "ETH-USD":  ["Crypto", "Technology"],
}

GTI_THRESHOLDS = {"high": 65, "elevated": 45}

_cached_signals: list[dict[str, Any]] = []


def _direction_for_asset(symbol: str, gti_high_region: str | None, bias: str, avg_gti: float) -> tuple[str, float]:
    """Determine BUY/SELL direction and base confidence for an asset given geopolitical context."""
    conf = 50.0

    if symbol in ("GC=F",):
        direction = "BUY" if avg_gti >= GTI_THRESHOLDS["elevated"] else "SELL"
        conf += min(avg_gti - 30, 40)
    elif symbol in ("CL=F", "NG=F"):
        if gti_high_region in ("Middle East", "Europe"):
            direction = "BUY"
            conf += 20
        else:
            direction = "SELL" if bias == "bullish" else "BUY"
    elif symbol in ("^GSPC", "^DJI"):
        direction = "SELL" if bias == "bearish" else "BUY"
        conf += abs(avg_gti - 50) * 0.5
    elif symbol in ("BTC-USD", "ETH-USD"):
        direction = "BUY" if avg_gti >= 60 else ("SELL" if bias == "bearish" else "BUY")
        conf += 10 if avg_gti >= 60 else 0
    elif symbol in ("EURUSD=X", "GBPUSD=X"):
        direction = "SELL" if avg_gti >= GTI_THRESHOLDS["high"] else "BUY"
    else:
        direction = "BUY"

    conf = max(20, min(95, conf))
    return direction, round(conf, 1)


def _analysis_text(symbol: str, direction: str, gti_high_region: str | None, avg_gti: float) -> str:
    """Generate a short AI analysis sentence."""
    meta = TRACKED_ASSETS.get(symbol, {})
    name = meta.get("name", symbol)

    if direction == "BUY" and avg_gti >= GTI_THRESHOLDS["high"]:
        return f"Safe haven flows increasing due to elevated geopolitical stress. {name} likely to see upward pressure."
    if direction == "SELL" and symbol in ("^GSPC", "^DJI"):
        return f"Risk-off sentiment dominates equities. {name} faces headwinds from regional instability."
    if gti_high_region and symbol in ("CL=F", "NG=F"):
        return f"Supply disruption risk from {gti_high_region} tensions supports energy prices."
    if symbol in ("BTC-USD", "ETH-USD") and direction == "BUY":
        return f"Digital assets attracting capital as geopolitical uncertainty rises."
    return f"{name} positioning reflects current macro risk environment."


def _risk_factors(symbol: str, gti_high_region: str | None, avg_gti: float) -> list[str]:
    """List 2-3 risk factors for the signal."""
    factors: list[str] = []
    if avg_gti >= GTI_THRESHOLDS["high"]:
        factors.append("Sudden de-escalation")
    if avg_gti < GTI_THRESHOLDS["elevated"]:
        factors.append("Unexpected escalation")
    if symbol in ("CL=F", "NG=F"):
        factors.append("OPEC+ production surprise")
    if symbol in ("^GSPC", "^DJI"):
        factors.append("Strong USD data")
        factors.append("Central bank policy shift")
    if symbol in ("GC=F",):
        factors.append("Strong USD data")
        factors.append("Risk appetite recovery")
    if symbol in ("BTC-USD", "ETH-USD"):
        factors.append("Regulatory crackdown")
    if symbol in ("EURUSD=X", "GBPUSD=X"):
        factors.append("ECB policy divergence")
    return factors[:3]


async def generate_signals() -> list[dict[str, Any]]:
    """Generate trading signals based on current GTI + predictions + prices."""
    global _cached_signals

    prices = await get_prices()
    prediction = get_latest_prediction()

    async with async_session() as session:
        gti_rows = await get_global_risk(session)

    gti_map = {r["region"]: r["gti_score"] for r in gti_rows}
    avg_gti = sum(gti_map.values()) / max(len(gti_map), 1)

    high_region = max(gti_map, key=gti_map.get) if gti_map else None
    bias = prediction.get("market_bias", "neutral") if prediction else "neutral"

    signals: list[dict[str, Any]] = []
    for sym, meta in TRACKED_ASSETS.items():
        price_data = prices.get(sym)
        if not price_data:
            continue

        direction, confidence = _direction_for_asset(sym, high_region, bias, avg_gti)
        uncertainty = round(100 - confidence, 1)

        signals.append({
            "symbol": sym,
            "display": meta["symbol_display"],
            "name": meta["name"],
            "asset_class": meta["class"],
            "direction": direction,
            "confidence": confidence,
            "uncertainty": uncertainty,
            "price": price_data["price"],
            "change_pct": price_data["change_pct"],
            "analysis": _analysis_text(sym, direction, high_region, avg_gti),
            "risk_factors": _risk_factors(sym, high_region, avg_gti),
            "sectors": ASSET_SECTOR_MAP.get(sym, []),
            "generated_at": datetime.now(timezone.utc).isoformat(),
        })

    _cached_signals = signals
    logger.info("Generated %d trading signals (avg GTI=%.1f, bias=%s)", len(signals), avg_gti, bias)
    return signals


def get_cached_signals() -> list[dict[str, Any]]:
    return _cached_signals
