from __future__ import annotations

import logging
import threading
from typing import Any

from transformers import pipeline, Pipeline

logger = logging.getLogger(__name__)

NEUTRAL_THRESHOLD = 0.6


class SentimentAnalyzer:
    """Thread-safe sentiment analyzer with lazy model loading."""

    def __init__(self, model_name: str = "distilbert-base-uncased-finetuned-sst-2-english") -> None:
        self._model_name = model_name
        self._pipeline: Pipeline | None = None
        self._lock = threading.Lock()

    def _load_model(self) -> Pipeline:
        if self._pipeline is None:
            with self._lock:
                if self._pipeline is None:
                    logger.info("Loading sentiment model: %s", self._model_name)
                    self._pipeline = pipeline(
                        "sentiment-analysis",
                        model=self._model_name,
                        top_k=None,
                        truncation=True,
                    )
                    logger.info("Sentiment model loaded successfully")
        return self._pipeline

    def analyze(self, text: str) -> dict[str, Any]:
        if not text or not text.strip():
            return {"label": "NEUTRAL", "score": 0.0, "raw_scores": {}}

        try:
            pipe = self._load_model()
            results: list[dict[str, Any]] = pipe(text)[0]

            raw_scores = {r["label"]: round(r["score"], 4) for r in results}
            top = max(results, key=lambda r: r["score"])
            label = top["label"]
            score = top["score"]

            if score < NEUTRAL_THRESHOLD:
                label = "NEUTRAL"
                score = 1.0 - score

            return {
                "label": label,
                "score": round(score, 4),
                "raw_scores": raw_scores,
            }
        except Exception:
            logger.exception("Sentiment analysis failed for text: %.100s", text)
            return {"label": "NEUTRAL", "score": 0.0, "raw_scores": {}}

    def analyze_batch(self, texts: list[str]) -> list[dict[str, Any]]:
        if not texts:
            return []

        try:
            pipe = self._load_model()
            batch_results: list[list[dict[str, Any]]] = pipe(texts, truncation=True)

            output: list[dict[str, Any]] = []
            for result_set in batch_results:
                raw_scores = {r["label"]: round(r["score"], 4) for r in result_set}
                top = max(result_set, key=lambda r: r["score"])
                label = top["label"]
                score = top["score"]

                if score < NEUTRAL_THRESHOLD:
                    label = "NEUTRAL"
                    score = 1.0 - score

                output.append({
                    "label": label,
                    "score": round(score, 4),
                    "raw_scores": raw_scores,
                })
            return output
        except Exception:
            logger.exception("Batch sentiment analysis failed")
            return [{"label": "NEUTRAL", "score": 0.0, "raw_scores": {}} for _ in texts]

    @staticmethod
    def _normalize_score(label: str, score: float) -> float:
        """Convert label+score to a -1.0 to 1.0 scale.

        NEGATIVE -> -1.0 end, NEUTRAL -> 0.0, POSITIVE -> +1.0 end.
        """
        label_upper = label.upper()
        if label_upper == "POSITIVE":
            return round(score, 4)
        if label_upper == "NEGATIVE":
            return round(-score, 4)
        return 0.0
