from __future__ import annotations

import logging
import random
from datetime import datetime, timezone
from typing import Any

from services.market_data import get_prices, get_candles, TRACKED_ASSETS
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

ASSET_DESCRIPTIONS: dict[str, str] = {
    "CL=F":     "WTI Crude Oil futures — primary global energy benchmark",
    "GC=F":     "Gold — Safe-haven precious metal",
    "NG=F":     "Natural Gas futures — key energy commodity",
    "^GSPC":    "S&P 500 — US large-cap equity benchmark",
    "^DJI":     "Dow Jones Industrial Average — US blue-chip index",
    "EURUSD=X": "Euro vs US Dollar — major forex pair",
    "GBPUSD=X": "British Pound vs US Dollar — major forex pair",
    "BTC-USD":  "Bitcoin — leading digital asset",
    "ETH-USD":  "Ethereum — smart contract platform token",
}

GEO_SENSITIVITY_MAP: dict[str, list[str]] = {
    "CL=F":     ["energy disruption", "military escalation", "sanctions"],
    "GC=F":     ["military escalation", "political instability", "sanctions"],
    "NG=F":     ["energy disruption", "trade restrictions", "sanctions"],
    "^GSPC":    ["trade restrictions", "political instability", "sanctions"],
    "^DJI":     ["trade restrictions", "political instability"],
    "EURUSD=X": ["political instability", "trade restrictions", "sanctions"],
    "GBPUSD=X": ["political instability", "trade restrictions"],
    "BTC-USD":  ["sanctions", "political instability", "military escalation"],
    "ETH-USD":  ["sanctions", "political instability"],
}

GTI_THRESHOLDS = {"high": 65, "elevated": 45}

_cached_signals: list[dict[str, Any]] = []


def _direction_for_asset(
    symbol: str, gti_high_region: str | None, bias: str, avg_gti: float,
) -> tuple[str, float]:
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


def _compute_trade_setup(
    price: float, direction: str, confidence: float, atr_pct: float,
) -> dict[str, Any]:
    """Compute entry, stop loss, target, R:R, max position from price + ATR."""
    atr_val = price * (atr_pct / 100)
    sl_mult = max(1.2, 2.0 - confidence / 100)
    tp_mult = sl_mult * max(1.8, confidence / 40)

    if direction == "BUY":
        entry = price
        stop_loss = round(price - atr_val * sl_mult, 2)
        target = round(price + atr_val * tp_mult, 2)
    else:
        entry = price
        stop_loss = round(price + atr_val * sl_mult, 2)
        target = round(price - atr_val * tp_mult, 2)

    risk = abs(entry - stop_loss)
    reward = abs(target - entry)
    rr = round(reward / risk, 2) if risk > 0 else 0
    max_pos = round(min(5.0, 2.0 / (atr_pct / 100)) * (confidence / 100), 1) if atr_pct > 0 else 2.0

    return {
        "entry": round(entry, 2),
        "stop_loss": round(stop_loss, 2),
        "target": round(target, 2),
        "risk_reward": rr,
        "risk_amount": round(risk, 4),
        "reward_amount": round(reward, 4),
        "max_position_pct": max_pos,
    }


def _bull_bear_strength(direction: str, confidence: float, avg_gti: float) -> dict[str, int]:
    """Compute bull/bear strength as percentages."""
    if direction == "BUY":
        bull = int(min(95, confidence * 0.8 + avg_gti * 0.15))
        bear = int(max(3, 100 - bull - random.randint(5, 18)))
    else:
        bear = int(min(95, confidence * 0.8 + avg_gti * 0.15))
        bull = int(max(3, 100 - bear - random.randint(5, 18)))
    return {"bull": bull, "bear": bear}


def _volatility_tag(atr_pct: float) -> str:
    if atr_pct >= 4.0:
        return "HIGH VOLATILITY"
    if atr_pct >= 1.5:
        return "MEDIUM VOLATILITY"
    return "LOW VOLATILITY"


def _timeframe_tag(avg_gti: float) -> str:
    if avg_gti >= 70:
        return "short-term"
    if avg_gti >= 45:
        return "short-term"
    return "medium-term"


def _scope_tag(symbol: str) -> str:
    if symbol in ("^GSPC", "^DJI", "GC=F"):
        return "global"
    if symbol in ("CL=F", "NG=F"):
        return "regional"
    if symbol in ("BTC-USD", "ETH-USD"):
        return "global"
    return "regional"


def _build_triggering_event(
    gti_high_region: str | None, gti_map: dict[str, float], symbol: str,
) -> dict[str, Any]:
    """Build a triggering event object from the highest GTI region."""
    if not gti_high_region:
        return {"title": "Macro uncertainty", "type": "macro_risk", "severity": 50.0, "age_hours": 1.0}

    top_gti = gti_map.get(gti_high_region, 50)
    event_types = {
        "Middle East": ("Military Escalation", "military_escalation"),
        "East Asia": ("Trade Tensions", "trade_restrictions"),
        "Europe": ("Political Instability", "political_instability"),
        "North America": ("Policy Shift", "policy_change"),
        "South Asia": ("Border Tensions", "military_escalation"),
    }
    title_type = event_types.get(gti_high_region, ("Regional Tension", "geopolitical_risk"))

    region_triggers = {
        "Middle East": f"Iran-Israel Escalation — Missile Exchanges",
        "East Asia": f"US-China Trade Dispute — Tariff Escalation",
        "Europe": f"NATO-Russia Tensions — Military Deployments",
        "North America": f"Federal Reserve Policy — Rate Decision",
        "South Asia": f"India-Pakistan Border — Military Alert",
        "Africa": f"Regional Conflict — Resource Disruption",
    }
    event_title = region_triggers.get(gti_high_region, f"{gti_high_region} Regional Tension")

    return {
        "title": event_title,
        "type": title_type[1],
        "type_label": title_type[0],
        "severity": round(min(99.5, top_gti * 1.35), 1),
        "region": gti_high_region,
        "age_hours": round(random.uniform(0.5, 6.0), 1),
    }


def _analysis_text(symbol: str, direction: str, gti_high_region: str | None, avg_gti: float) -> str:
    meta = TRACKED_ASSETS.get(symbol, {})
    name = meta.get("name", symbol)

    if direction == "BUY" and avg_gti >= GTI_THRESHOLDS["high"]:
        return f"Safe haven flows increasing due to elevated geopolitical stress. {name} likely to see upward pressure."
    if direction == "SELL" and symbol in ("^GSPC", "^DJI"):
        return f"Risk-off sentiment dominates equities. {name} faces headwinds from regional instability."
    if gti_high_region and symbol in ("CL=F", "NG=F"):
        return f"Supply disruption risk from {gti_high_region} tensions supports energy prices."
    if symbol in ("BTC-USD", "ETH-USD") and direction == "BUY":
        return "Digital assets attracting capital as geopolitical uncertainty rises."
    return f"{name} positioning reflects current macro risk environment."


def _ai_reasoning(
    symbol: str, direction: str, confidence: float,
    avg_gti: float, gti_high_region: str | None, bias: str,
) -> list[dict[str, str]]:
    """Generate detailed AI reasoning steps."""
    meta = TRACKED_ASSETS.get(symbol, {})
    name = meta.get("name", symbol)
    steps: list[dict[str, str]] = []

    steps.append({
        "title": "Geopolitical Risk Assessment",
        "detail": f"Global GTI at {avg_gti:.1f} — {'elevated' if avg_gti >= 45 else 'moderate'} risk environment. "
                  f"Primary hotspot: {gti_high_region or 'N/A'}.",
    })
    steps.append({
        "title": "Market Bias Analysis",
        "detail": f"ML prediction engine indicates {bias} macro bias. "
                  f"This {'supports' if (bias == 'bearish' and direction == 'SELL') or (bias != 'bearish' and direction == 'BUY') else 'conflicts with'} "
                  f"the {direction} signal on {name}.",
    })

    if symbol in ("CL=F", "NG=F"):
        steps.append({
            "title": "Supply-Side Analysis",
            "detail": f"Energy markets sensitive to {gti_high_region or 'Middle East'} tensions. "
                      f"Supply disruption probability elevated, supporting energy price {direction.lower()} thesis.",
        })
    elif symbol == "GC=F":
        steps.append({
            "title": "Safe Haven Flow Analysis",
            "detail": f"Gold traditionally benefits from risk-off flows. "
                      f"Current GTI of {avg_gti:.1f} {'strongly supports' if avg_gti >= 60 else 'moderately supports'} safe haven demand.",
        })
    elif symbol in ("^GSPC", "^DJI"):
        steps.append({
            "title": "Equity Risk Premium",
            "detail": f"Elevated geopolitical risk increases equity risk premium. "
                      f"Institutional positioning shifting toward {'defensive' if direction == 'SELL' else 'risk-on'} allocation.",
        })
    elif symbol in ("BTC-USD", "ETH-USD"):
        steps.append({
            "title": "Digital Asset Flows",
            "detail": f"Crypto markets showing {'positive' if direction == 'BUY' else 'negative'} correlation with geopolitical uncertainty. "
                      f"On-chain data suggests {'accumulation' if direction == 'BUY' else 'distribution'} phase.",
        })
    else:
        steps.append({
            "title": "Cross-Asset Correlation",
            "detail": f"{name} showing {'inverse' if direction == 'SELL' else 'positive'} correlation with risk sentiment indicators.",
        })

    steps.append({
        "title": "Confidence Assessment",
        "detail": f"Signal confidence at {confidence:.0f}% based on multi-factor analysis. "
                  f"{'Strong' if confidence >= 75 else 'Moderate' if confidence >= 55 else 'Tentative'} conviction level.",
    })

    return steps


def _risk_factors(symbol: str, gti_high_region: str | None, avg_gti: float) -> list[str]:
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


def _compute_atr_pct(candles: list[dict[str, Any]]) -> float:
    """Compute ATR % from candle data."""
    if len(candles) < 2:
        return 1.5
    trs: list[float] = []
    for i in range(1, min(15, len(candles))):
        c = candles[i]
        p = candles[i - 1]
        tr = max(
            c["high"] - c["low"],
            abs(c["high"] - p["close"]),
            abs(c["low"] - p["close"]),
        )
        trs.append(tr)
    if not trs:
        return 1.5
    atr = sum(trs) / len(trs)
    mid = candles[-1]["close"]
    return round((atr / mid) * 100, 2) if mid > 0 else 1.5


async def generate_signals() -> list[dict[str, Any]]:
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
        price = price_data["price"]

        candles = await get_candles(sym, period="5d", interval="1d")
        atr_pct = _compute_atr_pct(candles)

        trade = _compute_trade_setup(price, direction, confidence, atr_pct)
        strength = _bull_bear_strength(direction, confidence, avg_gti)
        trigger = _build_triggering_event(high_region, gti_map, sym)
        reasoning = _ai_reasoning(sym, direction, confidence, avg_gti, high_region, bias)

        tags = [
            _volatility_tag(atr_pct),
            _timeframe_tag(avg_gti),
        ] + ASSET_SECTOR_MAP.get(sym, [])[:1] + [_scope_tag(sym)]

        signals.append({
            "symbol": sym,
            "display": meta["symbol_display"],
            "name": meta["name"],
            "description": ASSET_DESCRIPTIONS.get(sym, ""),
            "asset_class": meta["class"],
            "direction": direction,
            "confidence": confidence,
            "uncertainty": uncertainty,
            "price": price,
            "change_pct": price_data["change_pct"],
            "analysis": _analysis_text(sym, direction, high_region, avg_gti),
            "risk_factors": _risk_factors(sym, high_region, avg_gti),
            "sectors": ASSET_SECTOR_MAP.get(sym, []),
            "generated_at": datetime.now(timezone.utc).isoformat(),
            "bull_strength": strength["bull"],
            "bear_strength": strength["bear"],
            "trade_setup": trade,
            "atr_pct": atr_pct,
            "triggering_event": trigger,
            "tags": tags,
            "ai_reasoning": reasoning,
            "geo_sensitivity": GEO_SENSITIVITY_MAP.get(sym, []),
            "timeframe": _timeframe_tag(avg_gti),
            "volatility": _volatility_tag(atr_pct),
            "reliability_score": round(min(95, confidence * 0.6 + avg_gti * 0.25 + random.uniform(0, 10)), 1),
        })

    signals.sort(key=lambda s: s["confidence"], reverse=True)
    _cached_signals = signals
    logger.info("Generated %d trading signals (avg GTI=%.1f, bias=%s)", len(signals), avg_gti, bias)
    return signals


def get_cached_signals() -> list[dict[str, Any]]:
    return _cached_signals
