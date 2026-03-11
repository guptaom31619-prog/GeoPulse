.PHONY: dev dev-frontend dev-backend dev-db setup install stop clean \
       lint lint-backend lint-frontend build build-frontend \
       test-imports check docker-up docker-down docker-build docker-logs db-reset help

PYTHON := $(shell command -v python3.13 2>/dev/null || command -v python3.12 2>/dev/null || command -v python3.11 2>/dev/null || echo python3)
VENV   := ./venv/bin

# ─── Default ──────────────────────────────────────────────
help: ## Show this help
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | \
		awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-20s\033[0m %s\n", $$1, $$2}'

# ─── One-command dev ──────────────────────────────────────
dev: ## Run backend + frontend (tries DB first)
	@echo "\n\033[36m[GeoPulse]\033[0m Starting services...\n"
	@if docker info >/dev/null 2>&1; then \
		echo "\033[36m[GeoPulse]\033[0m Docker detected — starting PostgreSQL..."; \
		docker compose up db -d --wait 2>/dev/null || true; \
	else \
		echo "\033[33m[GeoPulse]\033[0m Docker not running — using external DB"; \
	fi
	@trap 'kill 0' INT TERM; \
	(cd backend && ./venv/bin/python -m uvicorn main:app --reload --port 8000) & \
	(cd frontend && npm run dev) & \
	wait

dev-frontend: ## Start Next.js frontend only
	cd frontend && npm run dev

dev-backend: ## Start FastAPI backend only
	cd backend && ./venv/bin/python -m uvicorn main:app --reload --port 8000

dev-db: ## Start PostgreSQL via Docker
	docker compose up db -d --wait

# ─── Setup / Install ─────────────────────────────────────
install: ## Install all dependencies (Python venv + npm)
	@echo "\033[36m[GeoPulse]\033[0m Installing backend deps ($(PYTHON))..."
	cd backend && $(PYTHON) -m venv venv && \
		./venv/bin/pip install --upgrade pip -q && \
		./venv/bin/pip install -q -r requirements.txt
	@echo "\033[36m[GeoPulse]\033[0m Installing frontend deps..."
	cd frontend && npm install --legacy-peer-deps
	@echo "\n\033[32m✓ All dependencies installed.\033[0m"

setup: install ## Full first-time setup (install + optional DB)
	@if docker info >/dev/null 2>&1; then \
		echo "\033[36m[GeoPulse]\033[0m Starting PostgreSQL..."; \
		docker compose up db -d --wait; \
	else \
		echo "\033[33m[GeoPulse]\033[0m Docker not running — skip DB."; \
	fi
	@echo "\n\033[32m✓ Setup complete. Run 'make dev' to start.\033[0m"

# ─── Lint / Type-check ───────────────────────────────────
lint: lint-backend lint-frontend ## Run all linters

lint-backend: ## Lint backend Python (import check + syntax)
	@echo "\033[36m[Lint]\033[0m Backend..."
	cd backend && $(VENV)/python -m py_compile main.py
	cd backend && $(VENV)/python -c "import models; import routers; import services; print('  ✓ All backend modules import cleanly')"

lint-frontend: ## Lint frontend TypeScript
	@echo "\033[36m[Lint]\033[0m Frontend..."
	cd frontend && npx next lint

# ─── Build ────────────────────────────────────────────────
build: build-frontend ## Build all artifacts

build-frontend: ## Production build of Next.js frontend
	@echo "\033[36m[Build]\033[0m Frontend..."
	cd frontend && npx next build

# ─── Validation (CI-friendly) ────────────────────────────
test-imports: ## Verify all backend modules import without error
	cd backend && $(VENV)/python -c "\
from models.database import Base;\
from models.article import NewsArticle;\
from models.event import GeopoliticalEvent;\
from models.news_event import NewsEvent;\
from models.geopolitical_index import GeopoliticalIndex;\
from models.narrative import NewsNarrative;\
from models.global_summary import GlobalSummary;\
from models.tension_index import TensionIndex;\
from models.schemas import NarrativeListResponse, NarrativeResponse, SummaryResponse, PredictionResponse, GlobalRiskResponse, RegionGTIResponse;\
from routers.health import router;\
from routers.events import router;\
from routers.news import router;\
from routers.risk import router;\
from routers.predictions import router;\
from routers.narratives import router;\
from routers.summary import router;\
from routers.market import router;\
from routers.globe import router;\
from services.market_data import get_prices, get_candles;\
from services.signal_engine import generate_signals, get_cached_signals;\
from services.scenario_engine import run_scenario;\
from services.intelligence_summary import generate_intelligence_summary, get_latest_summary;\
from services.narrative_engine import detect_narratives, get_latest_narratives;\
from services.prediction_engine import run_prediction, get_latest_prediction;\
from services.tension_index import recalculate_gti, get_global_risk;\
from services.ai_pipeline import process_unprocessed_articles;\
from services.news_pipeline import run_ingestion;\
from services.ml_service import MLService;\
from services.news_service import NewsService;\
from services.tension_service import TensionService;\
print('All 9 routers, 12 services, 8 models, schemas — OK')"

check: test-imports lint-frontend ## Full CI check (imports + lint + build)
	@$(MAKE) build-frontend
	@echo "\n\033[32m✓ All checks passed.\033[0m"

# ─── Docker (full stack) ─────────────────────────────────
docker-up: ## Start all services via Docker Compose
	docker compose up --build -d

docker-down: ## Stop all Docker services
	docker compose down

docker-build: ## Rebuild Docker images
	docker compose build --no-cache

docker-logs: ## Tail Docker logs
	docker compose logs -f

# ─── Database ─────────────────────────────────────────────
db-reset: ## Reset DB (drop volume, re-init schema)
	docker compose down -v
	docker compose up db -d --wait
	@echo "\033[32m✓ Database reset.\033[0m"

# ─── Utilities ────────────────────────────────────────────
stop: ## Stop all local dev processes
	-@docker compose down 2>/dev/null
	-@pkill -f "uvicorn main:app" 2>/dev/null
	-@pkill -f "next dev" 2>/dev/null
	@echo "\033[32m✓ Stopped.\033[0m"

clean: stop ## Stop + remove node_modules, venv, caches
	rm -rf frontend/node_modules frontend/.next
	rm -rf backend/venv backend/__pycache__ backend/**/__pycache__
	docker compose down -v 2>/dev/null || true
	@echo "\033[32m✓ Cleaned.\033[0m"

kill-ports: ## Kill processes on ports 3000 and 8000
	-@lsof -ti:3000 | xargs kill -9 2>/dev/null
	-@lsof -ti:8000 | xargs kill -9 2>/dev/null
	@echo "\033[32m✓ Ports 3000 and 8000 freed.\033[0m"
