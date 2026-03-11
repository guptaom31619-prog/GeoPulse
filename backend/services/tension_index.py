from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import async_session
from models.geopolitical_index import GeopoliticalIndex
from models.news_event import NewsEvent

logger = logging.getLogger(__name__)

MAX_EVENT_COUNT_NORM = 30


def _normalize_gti(raw: float) -> float:
    """Clamp raw GTI to [0, 100] range."""
    return round(max(0.0, min(100.0, raw)), 2)


def compute_gti(
    avg_risk: float,
    event_count: int,
    avg_negative_sentiment: float,
) -> float:
    """
    GTI = (avg_risk * 0.6) + (event_count * 0.3) + (|avg_negative_sentiment| * 0.1)

    avg_risk is [0, 1] — scaled to [0, 100].
    event_count is capped at MAX_EVENT_COUNT_NORM for normalization.
    avg_negative_sentiment absolute value is [0, 1] — scaled to [0, 100].
    """
    risk_component = avg_risk * 100 * 0.6
    count_component = min(event_count / MAX_EVENT_COUNT_NORM, 1.0) * 100 * 0.3
    sentiment_component = abs(avg_negative_sentiment) * 100 * 0.1
    return _normalize_gti(risk_component + count_component + sentiment_component)


async def recalculate_gti() -> dict[str, int | float]:
    """Load events from last 24h, compute per-region GTI, upsert into DB."""
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)

    async with async_session() as session:
        rows = (
            await session.execute(
                select(
                    NewsEvent.region,
                    func.avg(NewsEvent.risk_score).label("avg_risk"),
                    func.count(NewsEvent.id).label("event_count"),
                    func.avg(
                        func.least(NewsEvent.sentiment_score, 0.0)
                    ).label("avg_neg_sentiment"),
                )
                .where(NewsEvent.created_at >= cutoff)
                .where(NewsEvent.region.isnot(None))
                .group_by(NewsEvent.region)
            )
        ).all()

        if not rows:
            logger.info("No events in last 24h — skipping GTI recalculation")
            return {"regions_updated": 0}

        upsert_values = []
        for row in rows:
            gti = compute_gti(
                avg_risk=float(row.avg_risk),
                event_count=int(row.event_count),
                avg_negative_sentiment=float(row.avg_neg_sentiment),
            )
            upsert_values.append(
                {
                    "region": row.region,
                    "gti_score": gti,
                    "event_count": int(row.event_count),
                }
            )

        stmt = pg_insert(GeopoliticalIndex).values(upsert_values)
        stmt = stmt.on_conflict_do_update(
            index_elements=["region"],
            set_={
                "gti_score": stmt.excluded.gti_score,
                "event_count": stmt.excluded.event_count,
                "updated_at": func.now(),
            },
        )
        await session.execute(stmt)
        await session.commit()

        logger.info(
            "GTI recalculated for %d regions: %s",
            len(upsert_values),
            ", ".join(f"{v['region']}={v['gti_score']:.1f}" for v in upsert_values),
        )
        return {"regions_updated": len(upsert_values)}


async def get_global_risk(session: AsyncSession) -> list[dict]:
    """Return all regions ordered by GTI descending."""
    result = await session.execute(
        select(GeopoliticalIndex)
        .order_by(GeopoliticalIndex.gti_score.desc())
    )
    return [
        {
            "region": row.region,
            "gti_score": row.gti_score,
            "event_count": row.event_count,
        }
        for row in result.scalars().all()
    ]
