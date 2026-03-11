from __future__ import annotations

import logging
from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.event import GeopoliticalEvent
from models.schemas import EventCreate

logger = logging.getLogger(__name__)

# In production, replace with calls to NewsAPI, GDELT, ACLED, or similar provider.
MOCK_NEWS: list[dict] = [
    {
        "title": "NATO Expands Military Presence in Eastern Europe Amid Rising Tensions",
        "description": "NATO allies agreed to deploy additional troops and equipment to Eastern European member states, citing increased military activity near borders.",
        "source_url": "https://example.com/nato-expansion",
        "source_name": "Reuters",
        "latitude": 52.2297,
        "longitude": 21.0122,
        "country": "Poland",
        "region": "Europe",
        "category": "conflict",
    },
    {
        "title": "US-China Trade Negotiations Resume in Geneva",
        "description": "Senior trade officials from the United States and China met in Geneva to discuss tariff reductions and market access, signaling a potential thaw in economic relations.",
        "source_url": "https://example.com/us-china-trade",
        "source_name": "Bloomberg",
        "latitude": 46.2044,
        "longitude": 6.1432,
        "country": "Switzerland",
        "region": "Europe",
        "category": "diplomacy",
    },
    {
        "title": "Massive Flooding Displaces Thousands in Bangladesh",
        "description": "Seasonal monsoon rains caused severe flooding across southern Bangladesh, displacing over 50,000 people and damaging critical infrastructure.",
        "source_url": "https://example.com/bangladesh-floods",
        "source_name": "Al Jazeera",
        "latitude": 23.685,
        "longitude": 90.3563,
        "country": "Bangladesh",
        "region": "South Asia",
        "category": "environment",
    },
    {
        "title": "African Union Brokers Ceasefire in Eastern Congo",
        "description": "The African Union successfully mediated a ceasefire agreement between government forces and rebel groups in eastern Democratic Republic of Congo.",
        "source_url": "https://example.com/congo-ceasefire",
        "source_name": "BBC",
        "latitude": -1.6741,
        "longitude": 29.2339,
        "country": "DR Congo",
        "region": "Africa",
        "category": "conflict",
    },
    {
        "title": "Brazil Announces Major Renewable Energy Initiative",
        "description": "The Brazilian government unveiled a $12 billion plan to expand solar and wind energy capacity, aiming to reduce dependence on hydroelectric power.",
        "source_url": "https://example.com/brazil-energy",
        "source_name": "Financial Times",
        "latitude": -15.7975,
        "longitude": -47.8919,
        "country": "Brazil",
        "region": "South America",
        "category": "economy",
    },
]


class NewsService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def fetch_news(self, region: str | None = None) -> list[dict]:
        if region:
            return [n for n in MOCK_NEWS if n.get("region", "").lower() == region.lower()]
        return MOCK_NEWS

    async def ingest_event(
        self,
        event_data: EventCreate,
        sentiment_result: dict,
        classification_result: dict,
        severity: int,
    ) -> GeopoliticalEvent:
        event = GeopoliticalEvent(
            title=event_data.title,
            description=event_data.description,
            source_url=event_data.source_url,
            source_name=event_data.source_name,
            latitude=event_data.latitude,
            longitude=event_data.longitude,
            country=event_data.country,
            region=event_data.region,
            category=classification_result.get("category", event_data.category),
            sentiment_score=sentiment_result.get("score", 0.0),
            sentiment_label=sentiment_result.get("label", "NEUTRAL"),
            severity=severity,
            tension_score=self._derive_tension(sentiment_result, severity),
            event_date=datetime.now(timezone.utc),
            is_active=True,
        )
        self.db.add(event)
        await self.db.flush()
        await self.db.refresh(event)
        logger.info("Ingested event: %s (id=%s)", event.title[:60], event.id)
        return event

    async def get_events(
        self,
        page: int = 1,
        per_page: int = 50,
        region: str | None = None,
        category: str | None = None,
    ) -> tuple[list[GeopoliticalEvent], int]:
        query = select(GeopoliticalEvent).where(GeopoliticalEvent.is_active.is_(True))

        if region:
            query = query.where(GeopoliticalEvent.region.ilike(f"%{region}%"))
        if category:
            query = query.where(GeopoliticalEvent.category.ilike(f"%{category}%"))

        count_query = select(func.count()).select_from(query.subquery())
        total_result = await self.db.execute(count_query)
        total = total_result.scalar() or 0

        query = (
            query.order_by(GeopoliticalEvent.created_at.desc())
            .offset((page - 1) * per_page)
            .limit(per_page)
        )
        result = await self.db.execute(query)
        events = list(result.scalars().all())

        return events, total

    async def get_event_by_id(self, event_id: UUID) -> GeopoliticalEvent | None:
        result = await self.db.execute(
            select(GeopoliticalEvent).where(GeopoliticalEvent.id == event_id)
        )
        return result.scalar_one_or_none()

    async def get_recent_events(self, hours: int = 24) -> list[GeopoliticalEvent]:
        cutoff = datetime.now(timezone.utc).replace(
            hour=datetime.now(timezone.utc).hour - min(hours, datetime.now(timezone.utc).hour),
        )
        from sqlalchemy import text as sa_text

        result = await self.db.execute(
            select(GeopoliticalEvent)
            .where(
                GeopoliticalEvent.is_active.is_(True),
                GeopoliticalEvent.created_at >= func.now() - sa_text(f"interval '{hours} hours'"),
            )
            .order_by(GeopoliticalEvent.created_at.desc())
        )
        return list(result.scalars().all())

    @staticmethod
    def _derive_tension(sentiment_result: dict, severity: int) -> float:
        negativity = max(0.0, -sentiment_result.get("score", 0.0))
        return round(min(100.0, (negativity * 50.0) + (severity * 5.0)), 2)
