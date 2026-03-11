from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import async_session
from models.geopolitical_index import GeopoliticalIndex
from models.global_summary import GlobalSummary
from models.narrative import NewsNarrative
from models.news_event import NewsEvent
from services.prediction_engine import get_latest_prediction

logger = logging.getLogger(__name__)


async def _fetch_gti_scores() -> list[dict[str, Any]]:
    async with async_session() as session:
        result = await session.execute(
            select(GeopoliticalIndex).order_by(GeopoliticalIndex.gti_score.desc())
        )
        return [
            {"region": r.region, "gti_score": round(r.gti_score, 1)}
            for r in result.scalars().all()
        ]


async def _fetch_narratives(limit: int = 5) -> list[dict[str, Any]]:
    async with async_session() as session:
        result = await session.execute(
            select(NewsNarrative)
            .order_by(desc(NewsNarrative.article_count))
            .limit(limit)
        )
        return [
            {"title": n.title, "article_count": n.article_count}
            for n in result.scalars().all()
        ]


async def _fetch_high_risk_events(limit: int = 8) -> list[dict[str, Any]]:
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)
    async with async_session() as session:
        result = await session.execute(
            select(NewsEvent)
            .where(NewsEvent.risk_score >= 0.7)
            .where(NewsEvent.created_at >= cutoff)
            .order_by(desc(NewsEvent.risk_score))
            .limit(limit)
        )
        return [
            {
                "event_type": e.event_type,
                "region": e.region or "Unknown",
                "risk_score": round(e.risk_score, 2),
            }
            for e in result.scalars().all()
        ]


def _risk_label(score: float) -> str:
    if score >= 70:
        return "critical"
    if score >= 50:
        return "elevated"
    if score >= 30:
        return "moderate"
    return "low"


def _generate_summary(
    gti_scores: list[dict],
    narratives: list[dict],
    prediction: dict | None,
    high_risk_events: list[dict],
) -> str:
    """Generate a 3-5 sentence intelligence summary from structured data."""
    sentences: list[str] = []

    if gti_scores:
        top = gti_scores[0]
        label = _risk_label(top["gti_score"])
        regions_above_50 = [s for s in gti_scores if s["gti_score"] >= 50]
        if regions_above_50:
            names = ", ".join(s["region"] for s in regions_above_50)
            sentences.append(
                f"Global tension is {label}, with {names} showing elevated risk scores "
                f"(highest: {top['region']} at {top['gti_score']:.0f}/100)."
            )
        else:
            sentences.append(
                f"Global tension levels remain {label}, with {top['region']} "
                f"leading at {top['gti_score']:.0f}/100."
            )
    else:
        sentences.append("Insufficient tension data is available for assessment.")

    if high_risk_events:
        event_types = list({e["event_type"].replace("_", " ") for e in high_risk_events})
        regions = list({e["region"] for e in high_risk_events})
        sentences.append(
            f"{len(high_risk_events)} high-risk events detected in the past 24 hours, "
            f"primarily involving {', '.join(event_types[:3])} "
            f"across {', '.join(regions[:3])}."
        )

    if narratives:
        top_titles = [n["title"] for n in narratives[:3]]
        sentences.append(
            f"Dominant narratives include {', '.join(top_titles)}, "
            f"spanning {sum(n['article_count'] for n in narratives)} articles."
        )

    if prediction:
        vol = prediction.get("volatility_spike_probability", 0)
        bias = prediction.get("market_bias", "neutral")
        risk = prediction.get("macro_risk_level", "medium")
        vol_desc = "high" if vol > 0.6 else "moderate" if vol > 0.3 else "low"
        sentences.append(
            f"ML models indicate {vol_desc} volatility risk ({vol * 100:.0f}%), "
            f"{bias} market bias, and {risk} macro risk."
        )

    if not sentences:
        return "Insufficient data for intelligence summary generation."

    return " ".join(sentences)


async def generate_intelligence_summary() -> dict[str, Any]:
    """Full pipeline: aggregate data → generate summary → persist."""
    gti_scores = await _fetch_gti_scores()
    narratives = await _fetch_narratives()
    prediction = get_latest_prediction()
    high_risk_events = await _fetch_high_risk_events()

    summary_text = _generate_summary(gti_scores, narratives, prediction, high_risk_events)
    logger.info("Generated intelligence summary: %s", summary_text[:120])

    async with async_session() as session:
        session.add(GlobalSummary(summary_text=summary_text))
        await session.commit()

    return {
        "summary_text": summary_text,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }


async def get_latest_summary(session: AsyncSession) -> dict[str, Any] | None:
    """Return the most recent intelligence summary."""
    result = await session.execute(
        select(GlobalSummary).order_by(desc(GlobalSummary.created_at)).limit(1)
    )
    row = result.scalars().first()
    if row is None:
        return None
    return {
        "summary_text": row.summary_text,
        "created_at": row.created_at.isoformat() if row.created_at else None,
    }
