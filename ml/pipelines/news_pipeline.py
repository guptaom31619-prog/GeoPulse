from __future__ import annotations

import logging
import time
from typing import Any

from ml.models.sentiment import SentimentAnalyzer
from ml.models.classifier import EventClassifier

logger = logging.getLogger(__name__)

CATEGORY_SEVERITY_WEIGHTS: dict[str, int] = {
    "conflict": 8,
    "humanitarian": 7,
    "politics": 6,
    "economy": 5,
    "environment": 5,
    "health": 5,
    "diplomacy": 4,
    "technology": 3,
}


class NewsPipeline:
    """Orchestrates sentiment analysis, classification, and severity estimation."""

    def __init__(
        self,
        sentiment_analyzer: SentimentAnalyzer | None = None,
        classifier: EventClassifier | None = None,
    ) -> None:
        self._sentiment_analyzer = sentiment_analyzer
        self._classifier = classifier

    @property
    def sentiment_analyzer(self) -> SentimentAnalyzer:
        if self._sentiment_analyzer is None:
            self._sentiment_analyzer = SentimentAnalyzer()
        return self._sentiment_analyzer

    @property
    def classifier(self) -> EventClassifier:
        if self._classifier is None:
            self._classifier = EventClassifier()
        return self._classifier

    def process_single(self, text: str, title: str = "") -> dict[str, Any]:
        start = time.perf_counter()

        combined = f"{title}. {text}".strip() if title else text

        try:
            sentiment_result = self.sentiment_analyzer.analyze(combined)
            classification_result = self.classifier.classify(combined)

            normalized_score = SentimentAnalyzer._normalize_score(
                sentiment_result["label"], sentiment_result["score"]
            )

            severity = self._estimate_severity(
                sentiment_score=normalized_score,
                category=classification_result["category"],
                category_confidence=classification_result["confidence"],
            )

            elapsed_ms = round((time.perf_counter() - start) * 1000, 2)

            return {
                "sentiment": {
                    "label": sentiment_result["label"],
                    "score": sentiment_result["score"],
                    "normalized_score": normalized_score,
                },
                "classification": {
                    "category": classification_result["category"],
                    "confidence": classification_result["confidence"],
                    "all_scores": classification_result["all_scores"],
                },
                "severity": severity,
                "processing_time_ms": elapsed_ms,
            }
        except Exception:
            elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
            logger.exception("Pipeline processing failed for text: %.100s", text)
            return {
                "sentiment": {"label": "NEUTRAL", "score": 0.0, "normalized_score": 0.0},
                "classification": {"category": "unknown", "confidence": 0.0, "all_scores": {}},
                "severity": 1,
                "processing_time_ms": elapsed_ms,
            }

    def process_batch(self, items: list[dict[str, Any]]) -> list[dict[str, Any]]:
        if not items:
            return []

        results: list[dict[str, Any]] = []
        for item in items:
            text = item.get("text", "")
            title = item.get("title", "")
            results.append(self.process_single(text, title))
        return results

    @staticmethod
    def _estimate_severity(
        sentiment_score: float,
        category: str,
        category_confidence: float,
    ) -> int:
        base = CATEGORY_SEVERITY_WEIGHTS.get(category, 5)

        if sentiment_score <= -0.8:
            sentiment_adj = 2
        elif sentiment_score <= -0.5:
            sentiment_adj = 1
        elif sentiment_score >= 0.5:
            sentiment_adj = -1
        else:
            sentiment_adj = 0

        if category_confidence < 0.3:
            confidence_adj = -2
        elif category_confidence < 0.5:
            confidence_adj = -1
        else:
            confidence_adj = 0

        severity = base + sentiment_adj + confidence_adj
        return max(1, min(10, severity))
