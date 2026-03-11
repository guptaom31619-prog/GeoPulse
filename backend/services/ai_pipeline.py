from __future__ import annotations

import asyncio
import logging
import re
import threading
import time
from typing import Any

from sqlalchemy import select, update, func
from sqlalchemy.ext.asyncio import AsyncSession

from config.settings import settings
from models.article import NewsArticle
from models.database import async_session
from models.news_event import NewsEvent

logger = logging.getLogger(__name__)

EVENT_CATEGORIES = [
    "military_conflict",
    "economic_sanctions",
    "trade_policy",
    "elections",
    "diplomacy",
    "energy_markets",
    "technology_policy",
    "civil_unrest",
    "neutral",
]

EVENT_SEVERITY: dict[str, float] = {
    "military_conflict": 1.0,
    "economic_sanctions": 0.8,
    "civil_unrest": 0.7,
    "trade_policy": 0.5,
    "energy_markets": 0.5,
    "technology_policy": 0.4,
    "diplomacy": 0.3,
    "elections": 0.2,
    "neutral": 0.1,
}

REGION_KEYWORDS: dict[str, list[str]] = {
    "North America": ["united states", "usa", "canada", "mexico", "washington", "pentagon"],
    "South America": ["brazil", "argentina", "colombia", "venezuela", "chile", "peru"],
    "Europe": ["eu", "european", "nato", "germany", "france", "uk", "britain", "poland", "ukraine"],
    "Middle East": ["iran", "iraq", "syria", "israel", "gaza", "saudi", "yemen", "houthi", "lebanon", "jordan"],
    "Africa": ["africa", "nigeria", "ethiopia", "congo", "sudan", "kenya", "somalia", "sahel"],
    "Central Asia": ["kazakhstan", "uzbekistan", "afghanistan", "turkmenistan", "tajikistan"],
    "East Asia": ["china", "japan", "korea", "taiwan", "beijing", "pyongyang"],
    "South Asia": ["india", "pakistan", "bangladesh", "sri lanka", "kashmir"],
    "Southeast Asia": ["indonesia", "philippines", "vietnam", "myanmar", "thailand", "singapore"],
    "Oceania": ["australia", "new zealand", "pacific island", "fiji"],
}


class AIPipeline:
    """Singleton that lazy-loads HuggingFace models and runs inference."""

    _instance: AIPipeline | None = None
    _lock = threading.Lock()

    def __new__(cls) -> AIPipeline:
        with cls._lock:
            if cls._instance is None:
                cls._instance = super().__new__(cls)
                cls._instance._initialized = False
            return cls._instance

    def __init__(self) -> None:
        if self._initialized:
            return
        self._initialized = True
        self._sentiment_pipeline: Any = None
        self._classification_pipeline: Any = None
        logger.info("AIPipeline created (models load on first call)")

    def _ensure_sentiment(self) -> None:
        if self._sentiment_pipeline is not None:
            return
        from transformers import pipeline
        self._sentiment_pipeline = pipeline(
            "sentiment-analysis",
            model=settings.ML_MODEL_NAME,
            truncation=True,
            max_length=512,
        )
        logger.info("Sentiment model loaded: %s", settings.ML_MODEL_NAME)

    def _ensure_classifier(self) -> None:
        if self._classification_pipeline is not None:
            return
        from transformers import pipeline
        self._classification_pipeline = pipeline(
            "zero-shot-classification",
            model=settings.CLASSIFICATION_MODEL,
            truncation=True,
            max_length=512,
        )
        logger.info("Classification model loaded: %s", settings.CLASSIFICATION_MODEL)

    def analyze_sentiment(self, text: str) -> float:
        """Return sentiment as a float in [-1.0, 1.0]."""
        self._ensure_sentiment()
        result = self._sentiment_pipeline(text[:512])[0]
        label = result["label"].upper()
        score = result["score"]
        return -score if label == "NEGATIVE" else score

    def classify_event(self, text: str) -> tuple[str, float]:
        """Return (event_type, confidence)."""
        self._ensure_classifier()
        result = self._classification_pipeline(text[:512], EVENT_CATEGORIES)
        return result["labels"][0], round(result["scores"][0], 4)

    @staticmethod
    def compute_risk_score(sentiment_score: float, event_type: str) -> float:
        negative_sentiment = max(0.0, -sentiment_score)
        severity = EVENT_SEVERITY.get(event_type, 0.1)
        return round(0.6 * negative_sentiment + 0.4 * severity, 4)

    @staticmethod
    def detect_region(text: str) -> str | None:
        lower = text.lower()
        best_region: str | None = None
        best_hits = 0
        for region, keywords in REGION_KEYWORDS.items():
            hits = sum(1 for kw in keywords if kw in lower)
            if hits > best_hits:
                best_hits = hits
                best_region = region
        return best_region

    def process_article(self, title: str, summary: str | None) -> dict[str, Any]:
        """Full pipeline for a single article."""
        text = title
        if summary:
            cleaned = re.sub(r"<[^>]+>", "", summary).strip()
            text = f"{title}. {cleaned}"

        sentiment_score = self.analyze_sentiment(text)
        event_type, confidence = self.classify_event(text)
        risk_score = self.compute_risk_score(sentiment_score, event_type)
        region = self.detect_region(text)

        return {
            "event_type": event_type,
            "sentiment_score": round(sentiment_score, 4),
            "risk_score": risk_score,
            "confidence": confidence,
            "region": region,
        }


ai_pipeline = AIPipeline()


async def process_unprocessed_articles(batch_size: int = 50) -> dict[str, int]:
    """
    Load unprocessed articles, run AI pipeline, store results,
    and mark articles as processed. Returns processing stats.
    """
    async with async_session() as session:
        result = await session.execute(
            select(NewsArticle)
            .where(NewsArticle.processed == False)  # noqa: E712
            .order_by(NewsArticle.created_at.asc())
            .limit(batch_size)
        )
        articles = list(result.scalars().all())

    if not articles:
        logger.info("AI pipeline: no unprocessed articles")
        return {"processed": 0, "failed": 0}

    logger.info("AI pipeline: processing %d articles", len(articles))
    processed_count = 0
    failed_count = 0
    start = time.perf_counter()
    loop = asyncio.get_running_loop()

    for article in articles:
        try:
            analysis = await loop.run_in_executor(
                None, ai_pipeline.process_article, article.title, article.summary,
            )

            event = NewsEvent(
                article_id=article.id,
                event_type=analysis["event_type"],
                sentiment_score=analysis["sentiment_score"],
                risk_score=analysis["risk_score"],
                region=analysis["region"],
            )

            async with async_session() as session:
                session.add(event)
                await session.execute(
                    update(NewsArticle)
                    .where(NewsArticle.id == article.id)
                    .values(processed=True)
                )
                await session.commit()

            processed_count += 1
        except Exception:
            logger.exception("Failed to process article %s", article.id)
            failed_count += 1

    elapsed = round(time.perf_counter() - start, 2)
    logger.info(
        "AI pipeline complete: %d processed, %d failed in %.2fs",
        processed_count, failed_count, elapsed,
    )
    return {"processed": processed_count, "failed": failed_count}


async def get_latest_events(
    session: AsyncSession,
    limit: int = 20,
    offset: int = 0,
    event_type: str | None = None,
    region: str | None = None,
) -> tuple[list[dict], int]:
    """
    Return latest processed events joined with their source article.
    Each dict contains event fields + article title/summary/source/url.
    """
    base_where = []
    if event_type:
        base_where.append(NewsEvent.event_type == event_type)
    if region:
        base_where.append(NewsEvent.region == region)

    count_q = select(func.count()).select_from(NewsEvent)
    for clause in base_where:
        count_q = count_q.where(clause)
    total = (await session.execute(count_q)).scalar_one()

    query = (
        select(NewsEvent, NewsArticle)
        .join(NewsArticle, NewsEvent.article_id == NewsArticle.id)
        .order_by(NewsEvent.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    for clause in base_where:
        query = query.where(clause)

    rows = (await session.execute(query)).all()

    events: list[dict] = []
    for event, article in rows:
        events.append({
            "id": event.id,
            "article_id": event.article_id,
            "event_type": event.event_type,
            "sentiment_score": event.sentiment_score,
            "risk_score": event.risk_score,
            "region": event.region,
            "created_at": event.created_at,
            "title": article.title,
            "summary": article.summary,
            "source": article.source,
            "url": article.url,
        })

    return events, total
