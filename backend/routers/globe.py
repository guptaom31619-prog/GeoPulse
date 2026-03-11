from __future__ import annotations

import logging

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.ext.asyncio import AsyncSession

from models.database import get_db
from models.schemas import EventResponse, GlobeDataResponse, TensionIndexResponse
from services.news_service import NewsService
from services.tension_service import REGIONS, TensionService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/globe", tags=["globe"])


@router.get("/data", response_model=GlobeDataResponse)
async def globe_data(db: AsyncSession = Depends(get_db)):
    news_svc = NewsService(db)
    tension_svc = TensionService(db)

    events, _ = await news_svc.get_events(page=1, per_page=500)
    indices = await tension_svc.get_tension_indices()
    global_score = await tension_svc.get_global_tension_score()

    return GlobeDataResponse(
        events=[EventResponse.model_validate(e) for e in events],
        tension_indices=[TensionIndexResponse.model_validate(i) for i in indices],
        global_tension_score=global_score,
    )


@router.get("/regions", response_model=list[dict])
async def list_regions(db: AsyncSession = Depends(get_db)):
    tension_svc = TensionService(db)
    indices = await tension_svc.get_tension_indices()
    index_map = {i.region: i for i in indices}

    result = []
    for region in REGIONS:
        idx = index_map.get(region)
        result.append({
            "region": region,
            "tension_score": idx.score if idx else 0.0,
            "change_percentage": idx.change_percentage if idx else None,
        })
    return result


@router.get("/regions/{region}")
async def region_detail(
    region: str,
    db: AsyncSession = Depends(get_db),
):
    if region not in REGIONS:
        close = [r for r in REGIONS if region.lower() in r.lower()]
        if not close:
            raise HTTPException(status_code=404, detail=f"Region '{region}' not found")
        region = close[0]

    news_svc = NewsService(db)
    tension_svc = TensionService(db)

    events, total = await news_svc.get_events(region=region, per_page=100)
    indices = await tension_svc.get_tension_indices()
    region_index = next((i for i in indices if i.region == region), None)

    return {
        "region": region,
        "events": [EventResponse.model_validate(e) for e in events],
        "total_events": total,
        "tension_index": (
            TensionIndexResponse.model_validate(region_index)
            if region_index
            else None
        ),
    }
