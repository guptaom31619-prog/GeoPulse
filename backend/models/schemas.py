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


# ── Market / Signals / Scenarios ──────────────────────────────────────────────

class MarketPriceItem(BaseModel):
    symbol: str
    display: str
    name: str
    asset_class: str
    price: float
    change_pct: float


class MarketPricesResponse(BaseModel):
    assets: list[MarketPriceItem]


class CandleData(BaseModel):
    time: int
    open: float
    high: float
    low: float
    close: float
    volume: int = 0


class CandleResponse(BaseModel):
    symbol: str
    display: str
    candles: list[CandleData]


class TradeSetup(BaseModel):
    entry: float
    stop_loss: float
    target: float
    risk_reward: float
    risk_amount: float
    reward_amount: float
    max_position_pct: float


class TriggeringEvent(BaseModel):
    title: str
    type: str
    type_label: str | None = None
    severity: float
    region: str | None = None
    age_hours: float | None = None


class AIReasoningStep(BaseModel):
    title: str
    detail: str


class SignalItem(BaseModel):
    symbol: str
    display: str
    name: str
    description: str = ""
    asset_class: str
    direction: str
    confidence: float
    uncertainty: float
    price: float
    change_pct: float
    analysis: str
    risk_factors: list[str]
    sectors: list[str]
    generated_at: str | None = None
    bull_strength: int = 50
    bear_strength: int = 50
    trade_setup: TradeSetup | None = None
    atr_pct: float = 1.5
    triggering_event: TriggeringEvent | None = None
    tags: list[str] = []
    ai_reasoning: list[AIReasoningStep] = []
    geo_sensitivity: list[str] = []
    timeframe: str = "short-term"
    volatility: str = "MEDIUM VOLATILITY"
    reliability_score: float = 70.0


class SignalsResponse(BaseModel):
    signals: list[SignalItem]


class ScenarioRequest(BaseModel):
    oil_shock: float = Field(0.0, ge=0, le=1)
    rate_change: float = Field(0.0, ge=0, le=1)
    escalation: float = Field(0.0, ge=0, le=1)
    supply_chain: float = Field(0.0, ge=0, le=1)
    cyber_threat: float = Field(0.0, ge=0, le=1)


class ScenarioRegion(BaseModel):
    region: str
    original_gti: float
    adjusted_gti: float
    delta: float


class ScenarioResponse(BaseModel):
    original_global_gti: float
    adjusted_global_gti: float
    regions: list[ScenarioRegion]
    sector_impact: dict[str, float]
    scenarios_applied: dict[str, float]
