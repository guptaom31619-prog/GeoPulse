from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import get_db
from models.schemas import NarrativeListResponse, NarrativeResponse
from services.narrative_engine import detect_narratives, get_latest_narratives

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/narratives", tags=["narratives"])


@router.get("/latest", response_model=NarrativeListResponse)
async def latest_narratives(db: AsyncSession = Depends(get_db)):
    """Return the latest detected geopolitical narratives."""
    try:
        rows = await get_latest_narratives(db)
    except Exception as exc:
        logger.warning("Cannot fetch narratives: %s", exc)
        raise HTTPException(status_code=503, detail="Database unavailable") from exc

    return NarrativeListResponse(
        narratives=[NarrativeResponse(**r) for r in rows],
    )


@router.post("/detect", response_model=dict)
async def trigger_detection():
    """Manually trigger narrative detection."""
    try:
        result = await detect_narratives()
    except Exception as exc:
        logger.exception("Narrative detection failed")
        raise HTTPException(status_code=500, detail=str(exc)) from exc
    return result
