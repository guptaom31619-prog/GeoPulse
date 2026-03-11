from __future__ import annotations

import logging
import threading
from typing import Any

from transformers import pipeline, Pipeline

logger = logging.getLogger(__name__)

DEFAULT_LABELS: list[str] = [
    "conflict",
    "diplomacy",
    "economy",
    "environment",
    "politics",
    "humanitarian",
    "technology",
    "health",
]


class EventClassifier:
    """Thread-safe zero-shot event classifier with lazy model loading."""

    def __init__(self, model_name: str = "facebook/bart-large-mnli") -> None:
        self._model_name = model_name
        self._pipeline: Pipeline | None = None
        self._lock = threading.Lock()

    def _load_model(self) -> Pipeline:
        if self._pipeline is None:
            with self._lock:
                if self._pipeline is None:
                    logger.info("Loading classifier model: %s", self._model_name)
                    self._pipeline = pipeline(
                        "zero-shot-classification",
                        model=self._model_name,
                        truncation=True,
                    )
                    logger.info("Classifier model loaded successfully")
        return self._pipeline

    def classify(self, text: str, candidate_labels: list[str] | None = None) -> dict[str, Any]:
        labels = candidate_labels or DEFAULT_LABELS

        if not text or not text.strip():
            return {
                "category": "unknown",
                "confidence": 0.0,
                "all_scores": {lbl: 0.0 for lbl in labels},
            }

        try:
            pipe = self._load_model()
            result = pipe(text, candidate_labels=labels)

            all_scores = {
                label: round(score, 4)
                for label, score in zip(result["labels"], result["scores"])
            }
            top_label = result["labels"][0]
            top_score = round(result["scores"][0], 4)

            return {
                "category": top_label,
                "confidence": top_score,
                "all_scores": all_scores,
            }
        except Exception:
            logger.exception("Classification failed for text: %.100s", text)
            return {
                "category": "unknown",
                "confidence": 0.0,
                "all_scores": {lbl: 0.0 for lbl in labels},
            }

    def classify_batch(
        self, texts: list[str], candidate_labels: list[str] | None = None
    ) -> list[dict[str, Any]]:
        labels = candidate_labels or DEFAULT_LABELS

        if not texts:
            return []

        try:
            pipe = self._load_model()
            results = pipe(texts, candidate_labels=labels)

            if isinstance(results, dict):
                results = [results]

            output: list[dict[str, Any]] = []
            for result in results:
                all_scores = {
                    label: round(score, 4)
                    for label, score in zip(result["labels"], result["scores"])
                }
                output.append({
                    "category": result["labels"][0],
                    "confidence": round(result["scores"][0], 4),
                    "all_scores": all_scores,
                })
            return output
        except Exception:
            logger.exception("Batch classification failed")
            return [
                {"category": "unknown", "confidence": 0.0, "all_scores": {lbl: 0.0 for lbl in labels}}
                for _ in texts
            ]
