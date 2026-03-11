from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import get_db
from models.schemas import SummaryResponse
from services.intelligence_summary import generate_intelligence_summary, get_latest_summary

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/summary", tags=["summary"])


@router.get("/latest", response_model=SummaryResponse)
async def latest_summary(db: AsyncSession = Depends(get_db)):
    """Return the latest AI-generated intelligence summary."""
    try:
        result = await get_latest_summary(db)
    except Exception as exc:
        logger.warning("Cannot fetch summary: %s", exc)
        raise HTTPException(status_code=503, detail="Database unavailable") from exc

    if result is None:
        logger.info("No cached summary — generating now")
        try:
            result = await generate_intelligence_summary()
        except Exception as exc:
            logger.exception("Summary generation failed")
            raise HTTPException(status_code=503, detail="Summary unavailable") from exc

    return SummaryResponse(**result)


@router.post("/generate", response_model=SummaryResponse)
async def trigger_generation():
    """Manually trigger a new intelligence summary."""
    try:
        result = await generate_intelligence_summary()
    except Exception as exc:
        logger.exception("Summary generation failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    return SummaryResponse(**result)
