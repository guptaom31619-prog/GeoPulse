from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException

from models.schemas import PredictionResponse
from services.prediction_engine import get_latest_prediction, run_prediction

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/predictions", tags=["predictions"])


@router.get("/latest", response_model=PredictionResponse)
async def latest_prediction():
    """Return the most recent macro market risk prediction."""
    prediction = get_latest_prediction()
    if prediction is None:
        logger.info("No cached prediction — running prediction now")
        try:
            prediction = await run_prediction()
        except Exception as exc:
            logger.warning("Prediction failed: %s", exc)
            raise HTTPException(status_code=503, detail="Prediction unavailable") from exc

    return PredictionResponse(**prediction)


@router.post("/run", response_model=PredictionResponse)
async def trigger_prediction():
    """Manually trigger a new prediction."""
    try:
        prediction = await run_prediction()
    except Exception as exc:
        logger.warning("Prediction failed: %s", exc)
        raise HTTPException(status_code=503, detail="Prediction failed") from exc

    return PredictionResponse(**prediction)
