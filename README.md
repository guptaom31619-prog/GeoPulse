# GeoPulse

Real-time geopolitical intelligence platform with a 3D globe dashboard, ML-powered event analysis, and automated risk scoring.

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
| Frontend   | Next.js 14, TypeScript, TailwindCSS, Three.js, globe.gl, Framer Motion |
| Backend    | FastAPI, SQLAlchemy (async), Pydantic, APScheduler, Uvicorn          |
| ML / AI    | HuggingFace Transformers (DistilBERT, BART-MNLI), LightGBM, BERTopic |
| Database   | PostgreSQL 16 (Supabase or Docker)                                   |
| CI/CD      | GitHub Actions (lint + build + import validation)                    |
| Infra      | Docker, Docker Compose                                               |

## Features

- **3D Globe Dashboard** — Interactive rotating globe with event markers, severity-based pulsing rings, and real-time data refresh
- **Live Events Feed** — Animated scrollable feed of geopolitical events with risk-level indicators
- **News Ingestion Pipeline** — Automated RSS feed ingestion every 10 minutes
- **Sentiment Analysis** — DistilBERT-based scoring normalized to -1 → +1
- **Event Classification** — Zero-shot classification into 9 categories (military conflict, economic sanctions, trade policy, elections, diplomacy, energy markets, technology policy, civil unrest, neutral)
- **Geopolitical Tension Index (GTI)** — Per-region risk scores recalculated every 15 minutes
- **Macro Risk Predictions** — LightGBM model predicting volatility spike probability, market bias, and macro risk level
- **Narrative Detection** — BERTopic clustering to identify emerging geopolitical narratives
- **Intelligence Summary** — Template-based NLG producing 3-5 sentence global risk briefings
- **Macro Risk Panel** — Animated dashboard panel showing ML prediction outputs with Framer Motion transitions

## Quick Start

### Prerequisites

- Node.js 20+
- Python 3.11+ (3.13 recommended)
- PostgreSQL 16+ (Supabase or Docker)

### 1. Clone and install

```bash
git clone https://github.com/om-gupta-30/GeoPulse.git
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
├── main.py                 FastAPI app + scheduler setup
├── config/settings.py      Pydantic environment config
├── models/
│   ├── database.py         Async SQLAlchemy engine + session
│   ├── article.py          NewsArticle ORM
│   ├── news_event.py       NewsEvent ORM (ML-processed)
│   ├── geopolitical_index.py  GeopoliticalIndex ORM (GTI)
│   ├── narrative.py        NewsNarrative ORM
│   ├── global_summary.py   GlobalSummary ORM
│   └── schemas.py          Pydantic request/response schemas
├── routers/
│   ├── health.py           /health
│   ├── news.py             /news
│   ├── events.py           /events
│   ├── risk.py             /risk
│   ├── predictions.py      /predictions
│   ├── narratives.py       /narratives
│   ├── summary.py          /summary
│   └── globe.py            /globe
├── services/
│   ├── news_pipeline.py    RSS ingestion
│   ├── ai_pipeline.py      Sentiment + classification
│   ├── tension_index.py    GTI calculation
│   ├── prediction_engine.py  LightGBM predictions
│   ├── narrative_engine.py BERTopic clustering
│   └── intelligence_summary.py  Template-based NLG
└── utils/helpers.py        Region mapping, text sanitization

frontend/src/
├── app/
│   ├── layout.tsx          Root layout
│   ├── page.tsx            Main dashboard
│   ├── globals.css         TailwindCSS + custom utilities
│   └── loading.tsx         Loading state
├── components/
│   ├── dashboard/
│   │   ├── DashboardHeader.tsx
│   │   ├── LiveEventsFeed.tsx
│   │   ├── MacroRiskPanel.tsx
│   │   └── RiskIndexPanel.tsx
│   └── globe/
│       ├── GlobeVisualization.tsx  3D globe (globe.gl + Three.js)
│       └── index.ts
└── hooks/
    ├── useEventsPolling.ts
    ├── useGlobalRisk.ts
    └── usePredictions.ts
```

## Environment Variables

| Variable           | Required | Description                                    |
| ------------------ | -------- | ---------------------------------------------- |
| `DATABASE_URL`     | Yes      | PostgreSQL connection (use `postgresql+asyncpg://` scheme) |
| `ENVIRONMENT`      | No       | `development` or `production` (default: `development`) |
| `NEXT_PUBLIC_API_URL` | No    | Frontend API base URL (default: `http://localhost:8000/api/v1`) |

## Makefile Commands

```bash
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
make docker-up      # Start full stack via Docker Compose
make docker-down    # Stop Docker services
```

## CI/CD

GitHub Actions runs on every push to `main`/`master`/`develop` and on pull requests:

- **Frontend job**: `npm ci` → `next lint` → `next build`
- **Backend job**: `pip install` → syntax check → module import validation → FastAPI app load test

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
