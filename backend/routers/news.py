from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import get_db
from models.schemas import ArticleListResponse, ArticleResponse
from services.news_pipeline import get_latest_articles, run_ingestion

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/news", tags=["news"])


@router.get("/latest", response_model=ArticleListResponse)
async def latest_news(
    limit: int = Query(20, ge=1, le=100),
    offset: int = Query(0, ge=0),
    db: AsyncSession = Depends(get_db),
):
    articles, total = await get_latest_articles(db, limit=limit, offset=offset)
    return ArticleListResponse(
        articles=[ArticleResponse.model_validate(a) for a in articles],
        total=total,
    )


@router.post("/ingest", response_model=dict)
async def trigger_ingestion():
    """Manually trigger an RSS ingestion run."""
    result = await run_ingestion()
    return result
