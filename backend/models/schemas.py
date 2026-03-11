from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field


class EventBase(BaseModel):
    title: str
    description: str | None = None
    source_url: str | None = None
    source_name: str | None = None
    latitude: float
    longitude: float
    country: str | None = None
    region: str | None = None
    category: str | None = None


class EventCreate(EventBase):
    pass


class EventResponse(EventBase):
    id: uuid.UUID
    sentiment_score: float | None = None
    sentiment_label: str | None = None
    severity: int | None = None
    tension_score: float | None = None
    event_date: datetime | None = None
    created_at: datetime | None = None
    is_active: bool = True

    model_config = ConfigDict(from_attributes=True)


class EventListResponse(BaseModel):
    events: list[EventResponse]
    total: int
    page: int
    per_page: int


class TensionIndexResponse(BaseModel):
    id: uuid.UUID
    region: str
    score: float
    previous_score: float | None = None
    change_percentage: float | None = None
    contributing_factors: list[str] | None = None
    calculated_at: datetime | None = None
    period: str | None = None

    model_config = ConfigDict(from_attributes=True)


class GlobeDataResponse(BaseModel):
    events: list[EventResponse]
    tension_indices: list[TensionIndexResponse]
    global_tension_score: float


class HealthResponse(BaseModel):
    status: str
    version: str
    environment: str


class NewsIngestionRequest(BaseModel):
    url: str | None = None
    text: str
    source_name: str


class NewsIngestionResponse(BaseModel):
    event: EventResponse
    processing_time_ms: float


class ArticleResponse(BaseModel):
    id: uuid.UUID
    title: str
    summary: str | None = None
    source: str
    published_at: datetime | None = None
    url: str
    processed: bool = False
    created_at: datetime | None = None

    model_config = ConfigDict(from_attributes=True)


class ArticleListResponse(BaseModel):
    articles: list[ArticleResponse]
    total: int


class NewsEventResponse(BaseModel):
    id: uuid.UUID
    article_id: uuid.UUID
    event_type: str
    sentiment_score: float
    risk_score: float
    region: str | None = None
    created_at: datetime | None = None
    title: str | None = None
    summary: str | None = None
    source: str | None = None
    url: str | None = None

    model_config = ConfigDict(from_attributes=True)


class NewsEventListResponse(BaseModel):
    events: list[NewsEventResponse]
    total: int


class RegionGTIResponse(BaseModel):
    region: str
    gti_score: float
    event_count: int

    model_config = ConfigDict(from_attributes=True)


class GlobalRiskResponse(BaseModel):
    regions: list[RegionGTIResponse]


class PredictionResponse(BaseModel):
    volatility_spike_probability: float
    market_bias: str
    macro_risk_level: str
    raw_bias_score: float | None = None
    features: dict[str, float] | None = None
    model_trained_at: str | None = None
    predicted_at: str | None = None


class NarrativeResponse(BaseModel):
    title: str
    article_count: int
    avg_sentiment: float | None = None
    avg_risk_score: float
    created_at: str | None = None

    model_config = ConfigDict(from_attributes=True)


class NarrativeListResponse(BaseModel):
    narratives: list[NarrativeResponse]


class SummaryResponse(BaseModel):
    summary_text: str
    created_at: str | None = None

    model_config = ConfigDict(from_attributes=True)
