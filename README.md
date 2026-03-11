# GeoPulse — Global Geopolitical Intelligence Platform

Real-time geopolitical event tracking with 3D globe visualization, ML-powered sentiment analysis, and global tension indices.

## Architecture

```
GeoPulse/
├── frontend/          Next.js 14 + TypeScript + TailwindCSS + Three.js + Globe.gl
├── backend/           Python FastAPI + SQLAlchemy (async) + Pydantic
├── ml/                HuggingFace Transformers (Sentiment + Zero-Shot Classification)
├── data/              PostgreSQL schema + seed data
└── docker-compose.yml Full-stack orchestration
```

### Tech Stack

| Layer    | Technology                                           |
|----------|------------------------------------------------------|
| Frontend | Next.js 14, TypeScript, TailwindCSS, Three.js, globe.gl |
| Backend  | FastAPI, SQLAlchemy (async), Pydantic, Uvicorn       |
| ML/AI    | HuggingFace Transformers, DistilBERT, BART-MNLI     |
| Database | PostgreSQL 16                                        |
| Infra    | Docker, Docker Compose                               |

## Features

- **3D Globe Visualization** — Interactive rotating globe with event markers, severity-based ring pulses, and camera fly-to
- **Clickable Regions** — Regional tension panel with drill-down
- **Event Markers** — Color-coded by category (conflict, diplomacy, economy, etc.) with severity-scaled size
- **News Ingestion Pipeline** — POST raw text → ML pipeline → classified + scored event stored in DB
- **Sentiment Analysis** — DistilBERT-based sentiment scoring with normalized -1 to +1 scale
- **Event Classification** — Zero-shot classification into 8 geopolitical categories via BART-MNLI
- **Geopolitical Tension Score** — Per-region and global tension indices with trend tracking
- **REST API** — Full CRUD + globe data endpoints at `/api/v1`

## Quick Start

### Option 1: Docker Compose (Recommended)

```bash
# Clone and enter project
cd GeoPulse

# Start all services (PostgreSQL + Backend + Frontend)
docker compose up --build

# Services:
#   Frontend:  http://localhost:3000
#   Backend:   http://localhost:8000
#   API Docs:  http://localhost:8000/docs
#   Database:  localhost:5432
```

### Option 2: Manual Setup

#### Prerequisites

- Node.js 20+
- Python 3.11+
- PostgreSQL 16+

#### 1. Database

```bash
# Start PostgreSQL (or use Docker for just the DB)
docker compose up db -d

# Or manually create the database and run schema:
createdb geopulse
psql -d geopulse -f data/schema.sql
psql -d geopulse -f data/seeds/sample_events.sql
```

#### 2. Backend

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your database URL if needed

# Start server
uvicorn main:app --reload --port 8000
```

The API will be available at `http://localhost:8000` with interactive docs at `/docs`.

#### 3. ML Models (Optional — downloads on first use)

```bash
cd ml
pip install -r requirements.txt
```

Models (~500MB total) download automatically on first inference call. To pre-download:

```python
from transformers import pipeline
pipeline("sentiment-analysis", model="distilbert-base-uncased-finetuned-sst-2-english")
pipeline("zero-shot-classification", model="facebook/bart-large-mnli")
```

#### 4. Frontend

```bash
cd frontend

# Install dependencies
npm install --legacy-peer-deps

# Configure environment
echo "NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1" > .env.local

# Start dev server
npm run dev
```

Open `http://localhost:3000` to view the app.

## API Endpoints

| Method | Endpoint                    | Description                              |
|--------|-----------------------------|------------------------------------------|
| GET    | `/api/v1/health`            | Health check                             |
| GET    | `/api/v1/events/`           | List events (paginated, filterable)      |
| GET    | `/api/v1/events/recent/`    | Recent events (last N hours)             |
| GET    | `/api/v1/events/{id}`       | Get single event                         |
| POST   | `/api/v1/events/ingest`     | Ingest news → ML pipeline → store        |
| GET    | `/api/v1/globe/data`        | All globe data (events + tensions)       |
| GET    | `/api/v1/globe/regions`     | Regional tension scores                  |
| GET    | `/api/v1/globe/regions/{r}` | Region detail (events + tension)         |

### Example: Ingest a News Item

```bash
curl -X POST http://localhost:8000/api/v1/events/ingest \
  -H "Content-Type: application/json" \
  -d '{
    "text": "NATO allies agree to increase defense spending amid rising tensions on eastern border",
    "source_name": "Reuters",
    "url": "https://example.com/article"
  }'
```

## Project Structure

```
backend/
├── main.py              # FastAPI app entry point
├── config/settings.py   # Environment-based configuration
├── models/
│   ├── database.py      # Async SQLAlchemy engine + session
│   ├── event.py         # GeopoliticalEvent ORM model
│   ├── tension_index.py # TensionIndex ORM model
│   └── schemas.py       # Pydantic request/response schemas
├── routers/
│   ├── events.py        # /events CRUD + ingestion
│   ├── globe.py         # /globe data endpoints
│   └── health.py        # /health check
├── services/
│   ├── ml_service.py    # ML inference (singleton, lazy loading)
│   ├── news_service.py  # News CRUD + ingestion logic
│   └── tension_service.py # Tension score calculation
└── utils/helpers.py     # Coord→region mapping, tension calc, text sanitizer

frontend/src/
├── app/
│   ├── layout.tsx       # Root layout (Inter + JetBrains Mono fonts)
│   ├── page.tsx         # Main dashboard page
│   ├── globals.css      # TailwindCSS + custom glassmorphism utilities
│   └── loading.tsx      # Loading state
├── components/
│   ├── globe/
│   │   ├── GlobeVisualization.tsx  # 3D globe (globe.gl)
│   │   └── GlobeOverlay.tsx        # HUD overlay (legend, tension, count)
│   ├── ui/
│   │   ├── TensionGauge.tsx    # SVG circular tension gauge
│   │   ├── EventCard.tsx       # Event summary card
│   │   ├── EventPanel.tsx      # Scrollable event list + filters
│   │   ├── EventDetail.tsx     # Slide-in event detail modal
│   │   ├── RegionPanel.tsx     # Regional tension list
│   │   └── StatsBar.tsx        # Top stats bar with animated numbers
│   └── layout/
│       ├── Header.tsx          # App header with live status
│       └── Sidebar.tsx         # Collapsible left sidebar
├── hooks/
│   ├── useGlobeData.ts         # Globe data fetcher with auto-refresh
│   └── useEventFilter.ts       # Client-side event filtering/sorting
├── services/globe-service.ts   # API client wrapper
├── lib/
│   ├── api.ts                  # Axios instance
│   └── utils.ts                # Helpers + mock data generator
└── types/index.ts              # All TypeScript types

ml/
├── models/
│   ├── sentiment.py     # DistilBERT sentiment analyzer
│   └── classifier.py    # BART-MNLI zero-shot classifier
└── pipelines/
    ├── news_pipeline.py       # Full ML processing pipeline
    └── tension_calculator.py  # Regional tension score calculator
```

## Environment Variables

| Variable               | Default                                      | Description                |
|------------------------|----------------------------------------------|----------------------------|
| `DATABASE_URL`         | `postgresql+asyncpg://postgres:postgres@localhost:5432/geopulse` | PostgreSQL connection URL |
| `API_PREFIX`           | `/api/v1`                                    | API route prefix           |
| `CORS_ORIGINS`         | `["http://localhost:3000"]`                  | Allowed CORS origins       |
| `NEWS_API_KEY`         | (empty)                                      | Optional news API key      |
| `ML_MODEL_NAME`        | `distilbert-base-uncased-finetuned-sst-2-english` | Sentiment model       |
| `CLASSIFICATION_MODEL` | `facebook/bart-large-mnli`                   | Classification model       |
| `NEXT_PUBLIC_API_URL`  | `http://localhost:8000/api/v1`               | Frontend API base URL      |

## Development

```bash
# Run frontend in dev mode
cd frontend && npm run dev

# Run backend in dev mode
cd backend && uvicorn main:app --reload

# Run just the database
docker compose up db -d
```

## License

MIT
