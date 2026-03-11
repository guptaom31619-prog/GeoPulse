from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any

import numpy as np
from sqlalchemy import delete, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from models.article import NewsArticle
from models.database import async_session
from models.narrative import NewsNarrative
from models.news_event import NewsEvent

logger = logging.getLogger(__name__)

MIN_ARTICLES_FOR_CLUSTERING = 10
MIN_CLUSTER_SIZE = 2

_embedding_model = None
_topic_model = None


def _get_embedding_model():
    global _embedding_model
    if _embedding_model is None:
        from sentence_transformers import SentenceTransformer
        logger.info("Loading sentence-transformer model (all-MiniLM-L6-v2)...")
        _embedding_model = SentenceTransformer("all-MiniLM-L6-v2")
        logger.info("Sentence-transformer loaded")
    return _embedding_model


def _get_topic_model(n_docs: int):
    """Build a fresh BERTopic instance tuned for the current batch size."""
    from bertopic import BERTopic
    from sklearn.cluster import HDBSCAN
    from sklearn.feature_extraction.text import CountVectorizer

    min_cluster = max(MIN_CLUSTER_SIZE, n_docs // 20)
    min_samples = max(1, min_cluster // 2)

    hdbscan = HDBSCAN(
        min_cluster_size=min_cluster,
        min_samples=min_samples,
        metric="euclidean",
        cluster_selection_method="eom",
    )

    vectorizer = CountVectorizer(
        stop_words="english",
        ngram_range=(1, 2),
        max_features=5000,
    )

    return BERTopic(
        hdbscan_model=hdbscan,
        vectorizer_model=vectorizer,
        top_n_words=5,
        nr_topics="auto",
        verbose=False,
    )


def _extract_narrative_title(topic_words: list[tuple[str, float]]) -> str:
    """Build a readable title from the top keywords of a BERTopic cluster."""
    keywords = [w for w, _ in topic_words[:4]]
    return " ".join(keywords).title()


async def _load_articles_with_scores(limit: int = 200) -> list[dict[str, Any]]:
    """Load latest articles joined with their AI event scores."""
    async with async_session() as session:
        stmt = (
            select(
                NewsArticle.id,
                NewsArticle.title,
                NewsArticle.summary,
                NewsEvent.sentiment_score,
                NewsEvent.risk_score,
            )
            .outerjoin(NewsEvent, NewsEvent.article_id == NewsArticle.id)
            .order_by(desc(NewsArticle.created_at))
            .limit(limit)
        )
        rows = (await session.execute(stmt)).all()

    articles: list[dict[str, Any]] = []
    for row in rows:
        text = (row.title or "")
        if row.summary:
            text = f"{text}. {row.summary}"
        text = text.strip()
        if not text:
            continue
        articles.append({
            "id": row.id,
            "text": text,
            "sentiment": float(row.sentiment_score) if row.sentiment_score is not None else 0.0,
            "risk": float(row.risk_score) if row.risk_score is not None else 0.0,
        })
    return articles


def _cluster_articles(articles: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Embed texts, run BERTopic clustering, aggregate per-cluster stats."""
    texts = [a["text"] for a in articles]

    model = _get_embedding_model()
    embeddings = model.encode(texts, show_progress_bar=False, normalize_embeddings=True)

    topic_model = _get_topic_model(len(texts))
    topics, _ = topic_model.fit_transform(texts, embeddings=embeddings)

    topic_info = topic_model.get_topic_info()
    narratives: list[dict[str, Any]] = []

    for _, row in topic_info.iterrows():
        topic_id = row["Topic"]
        if topic_id == -1:
            continue

        indices = [i for i, t in enumerate(topics) if t == topic_id]
        if len(indices) < MIN_CLUSTER_SIZE:
            continue

        topic_words = topic_model.get_topic(topic_id)
        title = _extract_narrative_title(topic_words)

        sentiments = [articles[i]["sentiment"] for i in indices]
        risks = [articles[i]["risk"] for i in indices]

        narratives.append({
            "title": title,
            "article_count": len(indices),
            "avg_sentiment": round(float(np.mean(sentiments)), 4),
            "avg_risk_score": round(float(np.mean(risks)), 4),
        })

    narratives.sort(key=lambda n: n["article_count"], reverse=True)
    return narratives


async def detect_narratives() -> dict[str, Any]:
    """Full pipeline: load articles → embed → cluster → persist."""
    articles = await _load_articles_with_scores()

    if len(articles) < MIN_ARTICLES_FOR_CLUSTERING:
        logger.info(
            "Only %d articles — need %d for narrative detection, skipping",
            len(articles), MIN_ARTICLES_FOR_CLUSTERING,
        )
        return {"narratives_detected": 0, "reason": "insufficient_articles"}

    logger.info("Detecting narratives from %d articles...", len(articles))
    narratives = _cluster_articles(articles)

    if not narratives:
        logger.info("No meaningful clusters found")
        return {"narratives_detected": 0, "reason": "no_clusters"}

    async with async_session() as session:
        await session.execute(delete(NewsNarrative))

        for n in narratives:
            session.add(NewsNarrative(
                title=n["title"],
                article_count=n["article_count"],
                avg_sentiment=n["avg_sentiment"],
                avg_risk_score=n["avg_risk_score"],
            ))
        await session.commit()

    logger.info(
        "Detected %d narratives: %s",
        len(narratives),
        ", ".join(f'"{n["title"]}" ({n["article_count"]} articles)' for n in narratives[:5]),
    )
    return {"narratives_detected": len(narratives)}


async def get_latest_narratives(session: AsyncSession) -> list[dict[str, Any]]:
    """Return the most recent set of detected narratives."""
    result = await session.execute(
        select(NewsNarrative).order_by(desc(NewsNarrative.article_count))
    )
    return [
        {
            "title": row.title,
            "article_count": row.article_count,
            "avg_sentiment": row.avg_sentiment,
            "avg_risk_score": row.avg_risk_score,
            "created_at": row.created_at.isoformat() if row.created_at else None,
        }
        for row in result.scalars().all()
    ]
