from routers.events import router as events_router
from routers.globe import router as globe_router
from routers.health import router as health_router
from routers.narratives import router as narratives_router
from routers.news import router as news_router
from routers.predictions import router as predictions_router
from routers.risk import router as risk_router
from routers.summary import router as summary_router
from routers.market import router as market_router

__all__ = [
    "events_router",
    "globe_router",
    "health_router",
    "market_router",
    "narratives_router",
    "news_router",
    "predictions_router",
    "risk_router",
    "summary_router",
]
