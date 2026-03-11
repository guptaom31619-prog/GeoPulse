from __future__ import annotations

import logging
from datetime import datetime, timezone

from sqlalchemy import distinct, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.event import GeopoliticalEvent
from models.tension_index import TensionIndex

logger = logging.getLogger(__name__)

REGIONS = [
    "North America",
    "South America",
    "Europe",
    "Middle East",
    "Africa",
    "Central Asia",
    "East Asia",
    "South Asia",
    "Southeast Asia",
    "Oceania",
]


class TensionService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def calculate_tension_index(self, region: str) -> TensionIndex:
        events_result = await self.db.execute(
            select(GeopoliticalEvent).where(
                GeopoliticalEvent.region.ilike(f"%{region}%"),
                GeopoliticalEvent.is_active.is_(True),
            )
        )
        events = list(events_result.scalars().all())

        score = self._compute_score(events)
        contributing_factors = self._extract_factors(events)

        previous = await self._get_latest_index(region)
        previous_score = previous.score if previous else None
        change_pct = (
            round(((score - previous_score) / max(previous_score, 0.01)) * 100, 2)
            if previous_score is not None
            else None
        )

        tension = TensionIndex(
            region=region,
            score=round(score, 2),
            previous_score=previous_score,
            change_percentage=change_pct,
            contributing_factors=contributing_factors,
            calculated_at=datetime.now(timezone.utc),
            period="daily",
        )
        self.db.add(tension)
        await self.db.flush()
        await self.db.refresh(tension)

        logger.info("Tension index calculated for %s: %.2f", region, score)
        return tension

    async def get_tension_indices(self) -> list[TensionIndex]:
        subq = (
            select(
                TensionIndex.region,
                func.max(TensionIndex.calculated_at).label("latest"),
            )
            .group_by(TensionIndex.region)
            .subquery()
        )

        result = await self.db.execute(
            select(TensionIndex).join(
                subq,
                (TensionIndex.region == subq.c.region)
                & (TensionIndex.calculated_at == subq.c.latest),
            )
        )
        return list(result.scalars().all())

    async def get_global_tension_score(self) -> float:
        indices = await self.get_tension_indices()
        if not indices:
            return 0.0
        return round(sum(i.score for i in indices) / len(indices), 2)

    async def refresh_all_indices(self) -> list[TensionIndex]:
        results: list[TensionIndex] = []
        for region in REGIONS:
            index = await self.calculate_tension_index(region)
            results.append(index)
        logger.info("Refreshed tension indices for all %d regions", len(REGIONS))
        return results

    async def _get_latest_index(self, region: str) -> TensionIndex | None:
        result = await self.db.execute(
            select(TensionIndex)
            .where(TensionIndex.region == region)
            .order_by(TensionIndex.calculated_at.desc())
            .limit(1)
        )
        return result.scalar_one_or_none()

    @staticmethod
    def _compute_score(events: list[GeopoliticalEvent]) -> float:
        if not events:
            return 0.0

        total_weight = 0.0
        weighted_sum = 0.0

        for event in events:
            severity = event.severity or 5
            sentiment = event.sentiment_score or 0.0
            negativity = max(0.0, -sentiment)

            weight = severity / 10.0
            contribution = (negativity * 60.0) + (severity * 4.0)
            weighted_sum += contribution * weight
            total_weight += weight

        if total_weight == 0.0:
            return 0.0
        return min(100.0, weighted_sum / total_weight)

    @staticmethod
    def _extract_factors(events: list[GeopoliticalEvent]) -> list[str]:
        factors: list[str] = []
        categories = {}
        for e in events:
            cat = e.category or "unknown"
            categories[cat] = categories.get(cat, 0) + 1

        for cat, count in sorted(categories.items(), key=lambda x: -x[1])[:5]:
            factors.append(f"{count} {cat} event(s)")

        high_severity = [e for e in events if (e.severity or 0) >= 7]
        if high_severity:
            factors.append(f"{len(high_severity)} high-severity event(s)")

        return factors
