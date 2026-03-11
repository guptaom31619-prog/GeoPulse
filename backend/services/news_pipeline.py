from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any

import feedparser
from dateutil import parser as dateparser
from sqlalchemy import select, func
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.ext.asyncio import AsyncSession

from models.article import NewsArticle
from models.database import async_session

logger = logging.getLogger(__name__)

RSS_FEEDS: list[dict[str, str]] = [
    {
        "name": "Reuters",
        "url": "https://news.google.com/rss/search?q=site:reuters.com+world&hl=en-US&gl=US&ceid=US:en",
    },
    {
        "name": "BBC World",
        "url": "http://feeds.bbci.co.uk/news/world/rss.xml",
    },
    {
        "name": "Al Jazeera",
        "url": "https://www.aljazeera.com/xml/rss/all.xml",
    },
]


def _parse_date(entry: dict[str, Any]) -> datetime | None:
    for field in ("published", "updated", "created"):
        raw = entry.get(field)
        if raw:
            try:
                return dateparser.parse(raw).astimezone(timezone.utc)
            except (ValueError, TypeError):
                continue
    return None


def _extract_summary(entry: dict[str, Any]) -> str | None:
    summary = entry.get("summary") or entry.get("description") or ""
    if not summary:
        return None
    cleaned = summary.strip()
    if len(cleaned) > 5000:
        cleaned = cleaned[:5000]
    return cleaned or None


def fetch_feed(feed_url: str, source_name: str) -> list[dict[str, Any]]:
    """Parse a single RSS feed and return normalized article dicts."""
    try:
        parsed = feedparser.parse(feed_url)
    except Exception:
        logger.exception("Failed to fetch feed: %s", feed_url)
        return []

    if parsed.bozo and not parsed.entries:
        logger.warning("Feed returned no entries: %s (%s)", source_name, feed_url)
        return []

    articles: list[dict[str, Any]] = []
    for entry in parsed.entries:
        link = entry.get("link")
        title = entry.get("title")
        if not link or not title:
            continue

        articles.append({
            "title": title.strip()[:1000],
            "summary": _extract_summary(entry),
            "source": source_name,
            "published_at": _parse_date(entry),
            "url": link.strip()[:2000],
        })

    return articles


def fetch_all_feeds() -> list[dict[str, Any]]:
    """Fetch articles from all configured RSS feeds."""
    all_articles: list[dict[str, Any]] = []
    for feed in RSS_FEEDS:
        articles = fetch_feed(feed["url"], feed["name"])
        logger.info("Fetched %d articles from %s", len(articles), feed["name"])
        all_articles.extend(articles)
    return all_articles


async def store_articles(articles: list[dict[str, Any]]) -> int:
    """
    Upsert articles into the database. Skips duplicates based on URL.
    Returns the count of newly inserted rows.
    """
    if not articles:
        return 0

    async with async_session() as session:
        inserted = 0
        for article in articles:
            stmt = (
                pg_insert(NewsArticle)
                .values(**article)
                .on_conflict_do_nothing(index_elements=["url"])
            )
            result = await session.execute(stmt)
            inserted += result.rowcount
        await session.commit()

    logger.info("Stored %d new articles (%d total fetched)", inserted, len(articles))
    return inserted


async def run_ingestion() -> dict[str, int]:
    """Full pipeline: fetch all feeds → deduplicate → store."""
    logger.info("Starting news ingestion run")
    articles = fetch_all_feeds()
    new_count = await store_articles(articles)
    logger.info("Ingestion complete: %d new, %d total fetched", new_count, len(articles))
    return {"fetched": len(articles), "new": new_count}


async def get_latest_articles(
    session: AsyncSession,
    limit: int = 20,
    offset: int = 0,
) -> tuple[list[NewsArticle], int]:
    """Return the most recent articles and total count."""
    count_result = await session.execute(
        select(func.count()).select_from(NewsArticle)
    )
    total = count_result.scalar_one()

    result = await session.execute(
        select(NewsArticle)
        .order_by(NewsArticle.published_at.desc().nullslast(), NewsArticle.created_at.desc())
        .limit(limit)
        .offset(offset)
    )
    return list(result.scalars().all()), total
