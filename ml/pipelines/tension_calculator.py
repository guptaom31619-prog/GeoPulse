from __future__ import annotations

import logging
import math
from datetime import datetime, timezone
from typing import Any

logger = logging.getLogger(__name__)

DECAY_HALF_LIFE_DAYS = 7.0
HIGH_WEIGHT_CATEGORIES = frozenset({"conflict", "humanitarian"})
CATEGORY_MULTIPLIER = 1.5
MAX_TENSION = 100.0
MAX_CONTRIBUTING_FACTORS = 5


class TensionCalculator:
    """Calculates regional and global tension scores from processed events."""

    def calculate_regional_tension(self, events: list[dict[str, Any]]) -> dict[str, Any]:
        if not events:
            return {
                "score": 0.0,
                "trend": "stable",
                "contributing_factors": [],
                "event_count": 0,
                "avg_severity": 0.0,
            }

        now = datetime.now(timezone.utc)
        weighted_scores: list[float] = []
        total_weight = 0.0
        severities: list[float] = []

        for event in events:
            severity = event.get("severity", 5)
            severities.append(severity)

            age_days = self._event_age_days(event, now)
            time_weight = math.exp(-math.log(2) * age_days / DECAY_HALF_LIFE_DAYS)

            severity_weight = severity / 10.0

            category = event.get("category", "")
            category_weight = CATEGORY_MULTIPLIER if category in HIGH_WEIGHT_CATEGORIES else 1.0

            weight = time_weight * severity_weight * category_weight
            total_weight += weight
            weighted_scores.append(severity * weight)

        if total_weight > 0:
            raw_score = sum(weighted_scores) / total_weight
        else:
            raw_score = 0.0

        event_volume_factor = min(len(events) / 10.0, 2.0)
        tension_score = min(raw_score * event_volume_factor * 10.0, MAX_TENSION)
        tension_score = round(tension_score, 2)

        avg_severity = round(sum(severities) / len(severities), 2) if severities else 0.0
        trend = self._calculate_trend(events, now)
        contributing_factors = self._extract_contributing_factors(events)

        return {
            "score": tension_score,
            "trend": trend,
            "contributing_factors": contributing_factors,
            "event_count": len(events),
            "avg_severity": avg_severity,
        }

    def calculate_global_tension(self, regional_scores: dict[str, float]) -> float:
        if not regional_scores:
            return 0.0

        total = sum(regional_scores.values())
        if total == 0:
            return 0.0

        weighted_sum = sum(score ** 2 for score in regional_scores.values())
        return round(weighted_sum / total, 2)

    def _extract_contributing_factors(self, events: list[dict[str, Any]]) -> list[str]:
        category_severity: dict[str, float] = {}

        for event in events:
            category = event.get("category", "unknown")
            severity = event.get("severity", 5)
            category_severity[category] = category_severity.get(category, 0.0) + severity

        sorted_categories = sorted(
            category_severity.items(), key=lambda x: x[1], reverse=True
        )
        return [cat for cat, _ in sorted_categories[:MAX_CONTRIBUTING_FACTORS]]

    @staticmethod
    def _event_age_days(event: dict[str, Any], now: datetime) -> float:
        event_date = event.get("event_date")
        if event_date is None:
            return 0.0

        if isinstance(event_date, str):
            try:
                event_date = datetime.fromisoformat(event_date)
            except (ValueError, TypeError):
                return 0.0

        if event_date.tzinfo is None:
            event_date = event_date.replace(tzinfo=timezone.utc)

        delta = now - event_date
        return max(delta.total_seconds() / 86400.0, 0.0)

    @staticmethod
    def _calculate_trend(events: list[dict[str, Any]], now: datetime) -> str:
        if len(events) < 2:
            return "stable"

        recent_cutoff_days = 3.0
        recent_severities: list[float] = []
        older_severities: list[float] = []

        for event in events:
            age = TensionCalculator._event_age_days(event, now)
            severity = event.get("severity", 5)
            if age <= recent_cutoff_days:
                recent_severities.append(severity)
            else:
                older_severities.append(severity)

        if not recent_severities or not older_severities:
            return "stable"

        recent_avg = sum(recent_severities) / len(recent_severities)
        older_avg = sum(older_severities) / len(older_severities)

        diff = recent_avg - older_avg
        if diff > 1.0:
            return "rising"
        if diff < -1.0:
            return "falling"
        return "stable"
