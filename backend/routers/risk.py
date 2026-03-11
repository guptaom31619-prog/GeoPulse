from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import get_db
from models.schemas import GlobalRiskResponse, RegionGTIResponse
from services.tension_index import get_global_risk, recalculate_gti

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/risk", tags=["risk"])


@router.get("/global", response_model=GlobalRiskResponse)
async def global_risk(db: AsyncSession = Depends(get_db)):
    """Return the current Geopolitical Tension Index for all tracked regions."""
    try:
        rows = await get_global_risk(db)
    except Exception as exc:
        logger.warning("Cannot fetch GTI: %s", exc)
        raise HTTPException(status_code=503, detail="Database unavailable") from exc

    return GlobalRiskResponse(
        regions=[RegionGTIResponse(**r) for r in rows],
    )


@router.post("/recalculate", response_model=dict)
async def trigger_recalculation():
    """Manually trigger a GTI recalculation."""
    result = await recalculate_gti()
    return result
