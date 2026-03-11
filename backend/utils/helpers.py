from __future__ import annotations

import re
from datetime import datetime, timezone

REGION_BOUNDING_BOXES: list[tuple[str, float, float, float, float]] = [
    # (region, lat_min, lat_max, lng_min, lng_max)
    ("North America", 15.0, 72.0, -170.0, -50.0),
    ("South America", -56.0, 15.0, -82.0, -34.0),
    ("Europe", 35.0, 72.0, -25.0, 45.0),
    ("Middle East", 12.0, 42.0, 25.0, 63.0),
    ("Africa", -35.0, 37.0, -18.0, 52.0),
    ("Central Asia", 35.0, 55.0, 45.0, 87.0),
    ("East Asia", 18.0, 55.0, 100.0, 150.0),
    ("South Asia", 5.0, 38.0, 60.0, 98.0),
    ("Southeast Asia", -11.0, 28.0, 92.0, 153.0),
    ("Oceania", -50.0, 0.0, 110.0, 180.0),
]


def coordinates_to_region(lat: float, lng: float) -> str:
    for region, lat_min, lat_max, lng_min, lng_max in REGION_BOUNDING_BOXES:
        if lat_min <= lat <= lat_max and lng_min <= lng <= lng_max:
            return region
    return "Unknown"


def calculate_tension_from_events(events: list) -> float:
    if not events:
        return 0.0

    now = datetime.now(timezone.utc)
    total_weight = 0.0
    weighted_score = 0.0

    for event in events:
        severity = getattr(event, "severity", 5) or 5
        sentiment = getattr(event, "sentiment_score", 0.0) or 0.0
        negativity = max(0.0, -sentiment)

        created = getattr(event, "created_at", None)
        if created:
            hours_ago = max(1, (now - created).total_seconds() / 3600)
            recency_weight = 1.0 / (1.0 + (hours_ago / 24.0))
        else:
            recency_weight = 0.5

        event_tension = (negativity * 60.0) + (severity * 4.0)
        weight = recency_weight * (severity / 10.0)
        weighted_score += event_tension * weight
        total_weight += weight

    if total_weight == 0.0:
        return 0.0
    return min(100.0, round(weighted_score / total_weight, 2))


def sanitize_text(text: str) -> str:
    text = text.strip()
    text = re.sub(r"<[^>]+>", "", text)
    text = re.sub(r"http\S+|www\.\S+", "", text)
    text = re.sub(r"\s+", " ", text)
    return text.strip()
