from __future__ import annotations

import logging
from typing import Any

from models.database import async_session
from services.tension_index import get_global_risk

logger = logging.getLogger(__name__)

SCENARIO_WEIGHTS: dict[str, dict[str, float]] = {
    "oil_shock": {
        "Middle East": 0.40,
        "Africa": 0.15,
        "Europe": 0.15,
        "North America": 0.10,
    },
    "rate_change": {
        "North America": 0.30,
        "Europe": 0.25,
        "East Asia": 0.15,
    },
    "escalation": {
        "Middle East": 0.35,
        "South Asia": 0.25,
        "East Asia": 0.20,
        "Europe": 0.10,
    },
    "supply_chain": {
        "East Asia": 0.35,
        "Southeast Asia": 0.25,
        "Europe": 0.15,
        "North America": 0.10,
    },
    "cyber_threat": {
        "North America": 0.30,
        "Europe": 0.25,
        "East Asia": 0.20,
    },
}

SCENARIO_SECTOR_IMPACT: dict[str, dict[str, float]] = {
    "oil_shock":     {"Energy": 0.8, "Defense": 0.4, "Industrials": -0.3, "Technology": -0.2},
    "rate_change":   {"Equities": -0.5, "Forex": 0.4, "Commodities": -0.3, "Crypto": -0.4},
    "escalation":    {"Defense": 0.7, "Energy": 0.5, "Equities": -0.6, "Safe Haven": 0.6},
    "supply_chain":  {"Industrials": -0.5, "Technology": -0.4, "Energy": 0.3, "Commodities": 0.4},
    "cyber_threat":  {"Technology": -0.5, "Crypto": -0.3, "Defense": 0.4, "Equities": -0.2},
}


async def run_scenario(
    oil_shock: float = 0.0,
    rate_change: float = 0.0,
    escalation: float = 0.0,
    supply_chain: float = 0.0,
    cyber_threat: float = 0.0,
) -> dict[str, Any]:
    """
    Apply scenario adjustments to current GTI and return modified risk landscape.
    All inputs are 0.0-1.0 (0% to 100%).
    """
    async with async_session() as session:
        gti_rows = await get_global_risk(session)

    gti_map = {r["region"]: r["gti_score"] for r in gti_rows}

    scenarios = {
        "oil_shock": oil_shock,
        "rate_change": rate_change,
        "escalation": escalation,
        "supply_chain": supply_chain,
        "cyber_threat": cyber_threat,
    }

    adjusted_gti: dict[str, float] = dict(gti_map)
    for scenario_name, intensity in scenarios.items():
        if intensity <= 0:
            continue
        weights = SCENARIO_WEIGHTS.get(scenario_name, {})
        for region, weight in weights.items():
            if region in adjusted_gti:
                boost = intensity * weight * 30
                adjusted_gti[region] = min(100, adjusted_gti[region] + boost)

    sector_impact: dict[str, float] = {}
    for scenario_name, intensity in scenarios.items():
        if intensity <= 0:
            continue
        impacts = SCENARIO_SECTOR_IMPACT.get(scenario_name, {})
        for sector, impact in impacts.items():
            sector_impact[sector] = sector_impact.get(sector, 0) + impact * intensity

    for k in sector_impact:
        sector_impact[k] = round(max(-1, min(1, sector_impact[k])) * 100, 1)

    original_avg = sum(gti_map.values()) / max(len(gti_map), 1)
    adjusted_avg = sum(adjusted_gti.values()) / max(len(adjusted_gti), 1)

    regions_output = []
    for region in sorted(adjusted_gti, key=adjusted_gti.get, reverse=True):
        original = gti_map.get(region, 0)
        adjusted = round(adjusted_gti[region], 1)
        regions_output.append({
            "region": region,
            "original_gti": round(original, 1),
            "adjusted_gti": adjusted,
            "delta": round(adjusted - original, 1),
        })

    return {
        "original_global_gti": round(original_avg, 1),
        "adjusted_global_gti": round(adjusted_avg, 1),
        "regions": regions_output,
        "sector_impact": sector_impact,
        "scenarios_applied": {k: v for k, v in scenarios.items() if v > 0},
    }
