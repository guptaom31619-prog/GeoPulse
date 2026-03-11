# GeoPulse

Real-time geopolitical intelligence platform with a 3D globe dashboard, AI-powered trading signals, interactive maps, and ML-driven risk scoring.

## Architecture

```
GeoPulse/
├── frontend/       Next.js 14 · TypeScript · TailwindCSS · Globe.gl · Framer Motion
├── backend/        Python FastAPI · SQLAlchemy (async) · APScheduler
├── data/           PostgreSQL schema (Supabase-ready)
├── .github/        CI/CD (GitHub Actions)
├── Makefile        One-command dev, lint, build
└── docker-compose.yml
```

### Tech Stack

| Layer      | Technology                                                           |
| ---------- | -------------------------------------------------------------------- |
| Frontend   | Next.js 14, TypeScript, TailwindCSS, Three.js, globe.gl, react-simple-maps, lightweight-charts, Framer Motion |
| Backend    | FastAPI, SQLAlchemy (async), Pydantic, APScheduler, Uvicorn          |
| ML / AI    | HuggingFace Transformers (DistilBERT, BART-MNLI), LightGBM, BERTopic, Sentence Transformers |
| Database   | PostgreSQL 16 (Supabase or Docker)                                   |
| CI/CD      | GitHub Actions (lint + build + import validation)                    |
| Infra      | Docker, Docker Compose                                               |

## Features

### Earth Pulse (3D Globe)
- Interactive rotating 3D globe with country polygons colored by risk level
- Night-earth texture with severity-based altitude extrusion
- Click any country to view region-specific signals and market impact
- Real-time arc animations for military, sanctions, trade, and diplomatic events
- Floating risk legend, GTI display, and LIVE status badge

### Geo Map (2D Interactive Map)
- Full-screen 2D choropleth map with vivid risk-level coloring
- Click any country to open a financial analysis panel with:
  - Asset selector (region-aware stocks, ETFs, commodities)
  - Live candlestick chart with OHLC data
  - Sector exposure breakdown
- Bottom bar with GTI trend sparkline and live news ticker

### AI Trading Signals
- Three-column layout: filters, signal cards, detail panel
- Filter by asset class (Commodities, Equities, Forex, Crypto), direction (BUY/SELL), and geo sensitivity tags
- Search across all signals
- Signal cards show confidence %, bull/bear strength bars, volatility, R:R ratio, and triggering event
- Detail panel with 4 tabs:
  - **Trade Setup** — Entry, stop loss, target, risk/reward, ATR, max position sizing
  - **AI Reasoning** — Causal reasoning chain with colored step indicators, contribution bars, and related assets
  - **Timeline** — Event-to-market reaction timeline with typed badges (EVENT, NLP, SIGNAL, REACTION)
  - **Reliability** — Historical performance stats (accuracy, win rate, Sharpe ratio, max drawdown) + reliability score bar

### Filters & Scenarios
- Region filters (N. America, Europe, Asia Pac., Middle East, L. America, Africa)
- Asset class filters (Equities, Bonds, Commodities, Forex, Crypto)
- What-if scenario sliders (Oil Shock, Rate Change, Escalation, Supply Chain, Cyber Threat)

### ML/AI Pipeline
- **News Ingestion** — Automated RSS feed ingestion every 10 minutes
- **Sentiment Analysis** — DistilBERT-based scoring normalized to -1 → +1
- **Event Classification** — Zero-shot classification into 9 categories
- **Geopolitical Tension Index (GTI)** — Per-region risk scores recalculated every 15 minutes
- **Macro Risk Predictions** — LightGBM model for volatility spike probability, market bias, and risk level
- **Narrative Detection** — BERTopic clustering to identify emerging geopolitical narratives
- **Intelligence Summary** — Template-based NLG producing global risk briefings
- **Signal Engine** — Rule-based AI trading signals with trade setup, reasoning chains, and reliability metrics
- **Scenario Engine** — What-if simulation adjusting risk based on user-defined scenario parameters

## Quick Start

### Prerequisites

- Node.js 20+
- Python 3.11+ (3.13 recommended)
- PostgreSQL 16+ (Supabase or Docker)

### 1. Clone and install

```bash
git clone https://github.com/your-username/GeoPulse.git
cd GeoPulse
make install
```

### 2. Configure environment

```bash
cp .env.example backend/.env
# Edit backend/.env with your Supabase connection string
```

### 3. Set up the database

Run the SQL in `data/supabase_setup.sql` in your Supabase SQL editor, or if using Docker:

```bash
make dev-db
```

### 4. Start development

```bash
make dev
```

| Service  | URL                              |
| -------- | -------------------------------- |
| Frontend | http://localhost:3000             |
| Backend  | http://localhost:8000             |
| API Docs | http://localhost:8000/docs        |

### Docker Compose (full stack)

```bash
docker compose up --build
```

## API Endpoints

All endpoints are prefixed with `/api/v1`.

| Method | Endpoint                | Description                                |
| ------ | ----------------------- | ------------------------------------------ |
| GET    | `/health`               | Health check                               |
| GET    | `/news/latest`          | Latest ingested articles                   |
| POST   | `/news/ingest`          | Trigger manual news ingestion              |
| GET    | `/events/latest`        | Latest ML-processed events                 |
| POST   | `/events/process`       | Trigger AI pipeline on unprocessed articles |
| GET    | `/events/`              | List events (paginated)                    |
| GET    | `/events/recent/`       | Recent events (last N hours)               |
| GET    | `/events/{id}`          | Single event by ID                         |
| POST   | `/events/ingest`        | Ingest raw text → ML pipeline → store      |
| GET    | `/risk/global`          | Global + regional GTI scores               |
| POST   | `/risk/recalculate`     | Trigger GTI recalculation                  |
| GET    | `/predictions/latest`   | Latest macro risk predictions              |
| POST   | `/predictions/run`      | Trigger prediction engine                  |
| GET    | `/narratives/latest`    | Latest detected narratives                 |
| POST   | `/narratives/detect`    | Trigger narrative detection                |
| GET    | `/summary/latest`       | Latest intelligence summary                |
| POST   | `/summary/generate`     | Trigger summary generation                 |
| GET    | `/market/prices`        | Live market prices (yfinance)              |
| GET    | `/market/candles/{sym}` | Candlestick OHLC data for a symbol         |
| GET    | `/market/signals`       | AI trading signals                         |
| POST   | `/market/scenario`      | What-if scenario simulation                |
| GET    | `/globe/data`           | Globe visualization data (events + tensions) |
| GET    | `/globe/regions`        | Regional tension list                      |
| GET    | `/globe/regions/{name}` | Region detail                              |

## Scheduled Jobs

| Job                    | Interval | Description                                   |
| ---------------------- | -------- | --------------------------------------------- |
| News Ingestion         | 10 min   | Fetch articles from RSS feeds                 |
| AI Processing          | 10 min   | Sentiment + classification on new articles    |
| GTI Recalculation      | 15 min   | Recompute regional tension indices            |
| Prediction Engine      | 30 min   | LightGBM macro risk predictions               |
| Narrative Detection    | 30 min   | BERTopic clustering on recent articles        |
| Intelligence Summary   | 30 min   | Generate NLG global risk briefing             |

## Project Structure

```
backend/
├── main.py                    FastAPI app + scheduler setup
├── config/settings.py         Pydantic environment config
├── models/
│   ├── database.py            Async SQLAlchemy engine + session
│   ├── article.py             NewsArticle ORM
│   ├── event.py               GeopoliticalEvent ORM
│   ├── news_event.py          NewsEvent ORM (ML-processed)
│   ├── geopolitical_index.py  GeopoliticalIndex ORM (GTI)
│   ├── tension_index.py       TensionIndex ORM (historical snapshots)
│   ├── narrative.py           NewsNarrative ORM
│   ├── global_summary.py      GlobalSummary ORM
│   └── schemas.py             Pydantic request/response schemas
├── routers/
│   ├── health.py              /health
│   ├── news.py                /news
│   ├── events.py              /events
│   ├── risk.py                /risk
│   ├── predictions.py         /predictions
│   ├── narratives.py          /narratives
│   ├── summary.py             /summary
│   ├── market.py              /market (prices, candles, signals, scenarios)
│   └── globe.py               /globe (visualization data, regions)
├── services/
│   ├── news_pipeline.py       RSS ingestion
│   ├── ai_pipeline.py         Sentiment + classification
│   ├── tension_index.py       GTI calculation
│   ├── prediction_engine.py   LightGBM predictions
│   ├── narrative_engine.py    BERTopic clustering
│   ├── intelligence_summary.py  Template-based NLG
│   ├── signal_engine.py       AI trading signal generation
│   ├── scenario_engine.py     What-if scenario simulation
│   ├── market_data.py         yfinance price/candle fetching
│   ├── ml_service.py          ML model loading + inference
│   ├── news_service.py        News query service
│   └── tension_service.py     Tension query service
└── utils/helpers.py           Region mapping, text sanitization

frontend/src/
├── app/
│   ├── layout.tsx             Root layout
│   ├── page.tsx               Main dashboard (tab controller)
│   ├── globals.css            TailwindCSS + custom glass/glow utilities
│   └── loading.tsx            Loading state
├── components/
│   ├── dashboard/
│   │   ├── DashboardHeader.tsx   Header with GTI, tabs, LIVE badge
│   │   ├── LiveEventsFeed.tsx    Animated scrollable event feed
│   │   ├── MacroRiskPanel.tsx    ML prediction display
│   │   ├── NewsTicker.tsx        Bottom news ticker
│   │   └── RiskIndexPanel.tsx    Regional risk indices
│   ├── filters/
│   │   ├── FiltersPanel.tsx      Region + asset filters
│   │   └── ScenarioSliders.tsx   What-if scenario controls
│   ├── globe/
│   │   ├── GlobeVisualization.tsx  3D globe (globe.gl + Three.js)
│   │   └── index.ts
│   ├── market/
│   │   ├── AssetSelector.tsx     Region-aware asset picker
│   │   ├── CandlestickChart.tsx  OHLC candlestick chart
│   │   ├── SectorExposure.tsx    Sector exposure breakdown
│   │   ├── SignalCard.tsx        Individual signal card
│   │   ├── SignalDetailPanel.tsx  4-tab signal detail (trade/reasoning/timeline/reliability)
│   │   └── SignalsSidebar.tsx    Signals sidebar for globe/map
│   └── tabs/
│       ├── AISignalsTab.tsx      Full AI signals page
│       ├── EarthPulseTab.tsx     3D globe tab
│       └── GeoMapTab.tsx         2D map tab
├── hooks/
│   ├── useEventsPolling.ts    Live event polling
│   ├── useGlobalRisk.ts       GTI data fetching
│   ├── useMarketData.ts       Market prices + candles
│   ├── usePredictions.ts      ML prediction data
│   ├── useScenarios.ts        Scenario simulation
│   └── useSignals.ts          AI signal fetching + types
└── types/
    └── react-simple-maps.d.ts  Type declarations
```

## Environment Variables

| Variable              | Required | Where        | Description                                    |
| --------------------- | -------- | ------------ | ---------------------------------------------- |
| `DATABASE_URL`        | Yes      | `backend/.env` | PostgreSQL connection (use `postgresql+asyncpg://` scheme) |
| `ENVIRONMENT`         | No       | `backend/.env` | `development` or `production` (default: `development`) |
| `NEXT_PUBLIC_API_URL` | No       | Vercel / `.env.local` | Frontend API base URL (default: `http://localhost:8000/api/v1`) |

> **Security**: Real `.env` files are in `.gitignore`. Only `.env.example` templates are committed. Never commit credentials.

## Makefile Commands

```bash
make help           # Show all available commands
make install        # Install all dependencies (Python venv + npm)
make setup          # Full first-time setup (install + optional DB)
make dev            # Run backend + frontend (starts DB if Docker available)
make dev-backend    # Start FastAPI only
make dev-frontend   # Start Next.js only
make dev-db         # Start PostgreSQL via Docker
make lint           # Run all linters
make build          # Production build
make check          # Full CI validation (imports + lint + build)
make stop           # Stop all services
make clean          # Stop + remove node_modules, venv, caches
make kill-ports     # Free ports 3000 and 8000
make docker-up      # Start full stack via Docker Compose
make docker-down    # Stop Docker services
```

## CI/CD

GitHub Actions runs on every push to `main`/`master`/`develop` and on pull requests:

- **Frontend job**: `npm ci` → `next lint` → `next build`
- **Backend job**: `pip install` → syntax check → module import validation (9 routers, 12 services, 8 models) → FastAPI app load test

## Deployment

### Vercel (Frontend)

1. Import the repository in Vercel
2. Set root directory to `frontend`
3. Add environment variable: `NEXT_PUBLIC_API_URL` = your backend URL

### GCP / Railway / Render (Backend)

1. Deploy `backend/` with the provided `Dockerfile`
2. Set `DATABASE_URL` to your Supabase connection string
3. Set `ENVIRONMENT=production`

## License

MIT
