from __future__ import annotations

import logging
import time
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import get_db
from models.schemas import (
    EventCreate,
    EventListResponse,
    EventResponse,
    NewsEventListResponse,
    NewsEventResponse,
    NewsIngestionRequest,
    NewsIngestionResponse,
)
from services.ai_pipeline import get_latest_events, process_unprocessed_articles
from services.ml_service import ml_service
from services.news_service import NewsService
from utils.helpers import coordinates_to_region, sanitize_text

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/events", tags=["events"])


@router.get("/", response_model=EventListResponse)
async def list_events(
    page: int = Query(1, ge=1),
    per_page: int = Query(50, ge=1, le=200),
    region: str | None = Query(None),
    category: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    service = NewsService(db)
    events, total = await service.get_events(
        page=page, per_page=per_page, region=region, category=category
    )
    return EventListResponse(
        events=[EventResponse.model_validate(e) for e in events],
        total=total,
        page=page,
        per_page=per_page,
    )


@router.get("/latest", response_model=NewsEventListResponse)
async def latest_processed_events(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    event_type: str | None = Query(None),
    region: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
):
    """Return latest AI-processed news events with article metadata."""
    try:
        events, total = await get_latest_events(
            db, limit=limit, offset=offset, event_type=event_type, region=region,
        )
    except Exception as exc:
        logger.warning("Cannot fetch events: %s", exc)
        raise HTTPException(status_code=503, detail="Database unavailable") from exc
    return NewsEventListResponse(
        events=[NewsEventResponse(**e) for e in events],
        total=total,
    )


@router.post("/process", response_model=dict)
async def trigger_ai_processing(
    batch_size: int = Query(50, ge=1, le=200),
):
    """Manually trigger the AI pipeline on unprocessed articles."""
    result = await process_unprocessed_articles(batch_size=batch_size)
    return result


@router.get("/recent/", response_model=list[EventResponse])
async def recent_events(
    hours: int = Query(24, ge=1, le=720),
    db: AsyncSession = Depends(get_db),
):
    service = NewsService(db)
    events = await service.get_recent_events(hours=hours)
    return [EventResponse.model_validate(e) for e in events]


@router.get("/{event_id}", response_model=EventResponse)
async def get_event(
    event_id: UUID,
    db: AsyncSession = Depends(get_db),
):
    service = NewsService(db)
    event = await service.get_event_by_id(event_id)
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    return EventResponse.model_validate(event)


@router.post("/ingest", response_model=NewsIngestionResponse, status_code=201)
async def ingest_news(
    request: NewsIngestionRequest,
    db: AsyncSession = Depends(get_db),
):
    start = time.perf_counter()

    cleaned_text = sanitize_text(request.text)
    if not cleaned_text:
        raise HTTPException(status_code=422, detail="Text is empty after sanitization")

    try:
        ml_result = ml_service.process_news_item(cleaned_text)
    except Exception as exc:
        logger.exception("ML processing failed")
        raise HTTPException(status_code=500, detail=f"ML processing error: {exc}") from exc

    region = coordinates_to_region(0.0, 0.0)

    event_data = EventCreate(
        title=cleaned_text[:200],
        description=cleaned_text,
        source_url=request.url,
        source_name=request.source_name,
        latitude=0.0,
        longitude=0.0,
        region=region,
        category=ml_result["classification"]["category"],
    )

    service = NewsService(db)
    event = await service.ingest_event(
        event_data=event_data,
        sentiment_result=ml_result["sentiment"],
        classification_result=ml_result["classification"],
        severity=ml_result["severity"],
    )

    elapsed_ms = round((time.perf_counter() - start) * 1000, 2)
    return NewsIngestionResponse(
        event=EventResponse.model_validate(event),
        processing_time_ms=elapsed_ms,
    )
