from __future__ import annotations

import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from apscheduler.schedulers.asyncio import AsyncIOScheduler

from config.settings import settings
from models.database import init_db
from routers.events import router as events_router
from routers.globe import router as globe_router
from routers.health import router as health_router
from routers.news import router as news_router
from routers.risk import router as risk_router
from routers.predictions import router as predictions_router
from routers.narratives import router as narratives_router
from routers.summary import router as summary_router
from services.news_pipeline import run_ingestion
from services.ai_pipeline import process_unprocessed_articles
from services.tension_index import recalculate_gti
from services.prediction_engine import run_prediction
from services.narrative_engine import detect_narratives
from services.intelligence_summary import generate_intelligence_summary

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)


scheduler = AsyncIOScheduler()


async def _scheduled_ingestion():
    try:
        await run_ingestion()
    except Exception:
        logger.exception("Scheduled news ingestion failed")


async def _scheduled_ai_processing():
    try:
        await process_unprocessed_articles()
    except Exception:
        logger.exception("Scheduled AI processing failed")


async def _scheduled_gti_recalculation():
    try:
        await recalculate_gti()
    except Exception:
        logger.exception("Scheduled GTI recalculation failed")


async def _scheduled_prediction():
    try:
        await run_prediction()
    except Exception:
        logger.exception("Scheduled prediction failed")


async def _scheduled_narrative_detection():
    try:
        await detect_narratives()
    except Exception:
        logger.exception("Scheduled narrative detection failed")


async def _scheduled_intelligence_summary():
    try:
        await generate_intelligence_summary()
    except Exception:
        logger.exception("Scheduled intelligence summary failed")


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting GeoPulse API [%s]", settings.ENVIRONMENT)
    db_available = False
    try:
        await init_db()
        logger.info("Database connected")
        db_available = True
    except Exception as exc:
        logger.warning("Database unavailable — running without persistence: %s", exc)

    if db_available:
        scheduler.add_job(_scheduled_ingestion, "interval", minutes=10, id="news_ingestion")
        scheduler.add_job(
            _scheduled_ai_processing, "interval", minutes=10, id="ai_processing",
            misfire_grace_time=120,
        )
        scheduler.add_job(
            _scheduled_gti_recalculation, "interval", minutes=15, id="gti_recalculation",
            misfire_grace_time=120,
        )
        scheduler.add_job(
            _scheduled_prediction, "interval", minutes=30, id="prediction_engine",
            misfire_grace_time=120,
        )
        scheduler.add_job(
            _scheduled_narrative_detection, "interval", minutes=30, id="narrative_detection",
            misfire_grace_time=180,
        )
        scheduler.add_job(
            _scheduled_intelligence_summary, "interval", minutes=30, id="intelligence_summary",
            misfire_grace_time=180,
        )
        scheduler.start()
        logger.info("Schedulers started (ingestion 10m, AI 10m, GTI 15m, predictions 30m, narratives 30m, summary 30m)")
        asyncio.create_task(run_ingestion())

    yield

    if scheduler.running:
        scheduler.shutdown(wait=False)
    logger.info("Shutting down GeoPulse API")


app = FastAPI(
    title="GeoPulse API",
    description="Geopolitical analysis platform — real-time event tracking, ML-powered sentiment analysis, and global tension indices.",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix=settings.API_PREFIX)
app.include_router(events_router, prefix=settings.API_PREFIX)
app.include_router(globe_router, prefix=settings.API_PREFIX)
app.include_router(news_router, prefix=settings.API_PREFIX)
app.include_router(risk_router, prefix=settings.API_PREFIX)
app.include_router(predictions_router, prefix=settings.API_PREFIX)
app.include_router(narratives_router, prefix=settings.API_PREFIX)
app.include_router(summary_router, prefix=settings.API_PREFIX)


@app.get("/")
async def root():
    return {"message": "GeoPulse API", "docs": "/docs"}
