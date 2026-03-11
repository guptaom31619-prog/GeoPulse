from __future__ import annotations

import logging
import threading

from config.settings import settings

logger = logging.getLogger(__name__)

CATEGORY_SEVERITY_WEIGHTS: dict[str, float] = {
    "conflict": 1.0,
    "humanitarian": 0.9,
    "politics": 0.6,
    "environment": 0.55,
    "economy": 0.5,
    "health": 0.5,
    "diplomacy": 0.35,
    "technology": 0.25,
}

NEGATIVE_KEYWORDS = [
    "war", "attack", "killed", "bomb", "crisis", "threat", "invasion",
    "sanctions", "collapse", "terror", "missile", "casualties", "coup",
]


class MLService:
    _instance: MLService | None = None
    _lock = threading.Lock()

    def __new__(cls) -> MLService:
        with cls._lock:
            if cls._instance is None:
                cls._instance = super().__new__(cls)
                cls._instance._initialized = False
            return cls._instance

    def __init__(self) -> None:
        if self._initialized:
            return
        self._initialized = True
        self._sentiment_pipeline = None
        self._classification_pipeline = None
        logger.info("MLService initialized (models will load on first inference)")

    def _load_sentiment_model(self):
        if self._sentiment_pipeline is not None:
            return
        try:
            from transformers import pipeline
            self._sentiment_pipeline = pipeline(
                "sentiment-analysis",
                model=settings.ML_MODEL_NAME,
                truncation=True,
                max_length=512,
            )
            logger.info("Sentiment model loaded: %s", settings.ML_MODEL_NAME)
        except Exception:
            logger.exception("Failed to load sentiment model")
            raise

    def _load_classification_model(self):
        if self._classification_pipeline is not None:
            return
        try:
            from transformers import pipeline
            self._classification_pipeline = pipeline(
                "zero-shot-classification",
                model=settings.CLASSIFICATION_MODEL,
                truncation=True,
                max_length=512,
            )
            logger.info("Classification model loaded: %s", settings.CLASSIFICATION_MODEL)
        except Exception:
            logger.exception("Failed to load classification model")
            raise

    def analyze_sentiment(self, text: str) -> dict:
        self._load_sentiment_model()
        result = self._sentiment_pipeline(text[:512])[0]
        raw_label = result["label"].upper()
        raw_score = result["score"]

        if raw_label == "POSITIVE":
            score = raw_score
        elif raw_label == "NEGATIVE":
            score = -raw_score
        else:
            score = 0.0

        if abs(score) < 0.1:
            label = "NEUTRAL"
        elif score > 0:
            label = "POSITIVE"
        else:
            label = "NEGATIVE"

        return {"label": label, "score": round(score, 4), "raw_score": round(raw_score, 4)}

    def classify_event(
        self,
        text: str,
        candidate_labels: list[str] | None = None,
    ) -> dict:
        self._load_classification_model()
        if candidate_labels is None:
            candidate_labels = [
                "conflict", "diplomacy", "economy", "environment",
                "politics", "humanitarian", "technology", "health",
            ]

        result = self._classification_pipeline(text[:512], candidate_labels)
        scores = dict(zip(result["labels"], result["scores"]))
        top_label = result["labels"][0]
        top_score = result["scores"][0]

        return {
            "category": top_label,
            "confidence": round(top_score, 4),
            "all_scores": {k: round(v, 4) for k, v in scores.items()},
        }

    def estimate_severity(self, sentiment_score: float, category: str, text: str) -> int:
        category_weight = CATEGORY_SEVERITY_WEIGHTS.get(category, 0.5)
        negativity = max(0.0, -sentiment_score)
        base = negativity * 6.0 + category_weight * 4.0

        keyword_hits = sum(1 for kw in NEGATIVE_KEYWORDS if kw in text.lower())
        keyword_boost = min(keyword_hits * 0.3, 2.0)

        severity = int(round(min(10.0, max(1.0, base + keyword_boost))))
        return severity

    def process_news_item(self, text: str, title: str = "") -> dict:
        combined = f"{title}. {text}".strip() if title else text

        sentiment = self.analyze_sentiment(combined)
        classification = self.classify_event(combined)
        severity = self.estimate_severity(
            sentiment["score"],
            classification["category"],
            combined,
        )

        return {
            "sentiment": sentiment,
            "classification": classification,
            "severity": severity,
        }


ml_service = MLService()
