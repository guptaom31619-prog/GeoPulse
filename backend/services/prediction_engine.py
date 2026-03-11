from __future__ import annotations

import logging
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import joblib
import lightgbm as lgb
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sqlalchemy import func, select

from models.database import async_session
from models.geopolitical_index import GeopoliticalIndex
from models.news_event import NewsEvent

logger = logging.getLogger(__name__)

MODEL_DIR = Path(__file__).resolve().parent.parent / "ml_models"
MODEL_PATH = MODEL_DIR / "macro_risk_model.joblib"

FEATURE_COLS = [
    "gti_middle_east",
    "gti_asia",
    "gti_europe",
    "gti_north_america",
    "event_count",
    "avg_sentiment",
    "high_risk_events",
    "military_events",
    "sanction_events",
]

REGION_GTI_MAP = {
    "gti_middle_east": ["Middle East"],
    "gti_asia": ["East Asia", "South Asia", "Southeast Asia", "Central Asia", "China"],
    "gti_europe": ["Europe"],
    "gti_north_america": ["North America", "USA"],
}

_cached_model: dict | None = None


# ── Synthetic training data ───────────────────────────────────────────────────

def _generate_training_data(n_samples: int = 5000, seed: int = 42) -> dict[str, np.ndarray]:
    rng = np.random.RandomState(seed)

    gti_me = rng.beta(2.5, 2.0, n_samples) * 100
    gti_asia = rng.beta(2.0, 3.0, n_samples) * 100
    gti_eu = rng.beta(2.0, 3.5, n_samples) * 100
    gti_na = rng.beta(1.5, 4.0, n_samples) * 100
    event_count = rng.poisson(15, n_samples).astype(float)
    avg_sentiment = rng.normal(-0.3, 0.25, n_samples).clip(-1.0, 1.0)
    high_risk = (rng.poisson(4, n_samples) * (gti_me / 100 + 0.3)).clip(0, 30).astype(float)
    military = (rng.poisson(2, n_samples) * (gti_me / 80 + 0.2)).clip(0, 20).astype(float)
    sanctions = (rng.poisson(1.5, n_samples) * (gti_asia / 90 + 0.15)).clip(0, 15).astype(float)

    X = np.column_stack([
        gti_me, gti_asia, gti_eu, gti_na,
        event_count, avg_sentiment,
        high_risk, military, sanctions,
    ])

    weighted_risk = (
        0.30 * gti_me / 100
        + 0.20 * gti_asia / 100
        + 0.15 * gti_eu / 100
        + 0.05 * gti_na / 100
        + 0.10 * np.clip(event_count / 30, 0, 1)
        + 0.08 * np.abs(avg_sentiment)
        + 0.07 * np.clip(high_risk / 10, 0, 1)
        + 0.03 * np.clip(military / 8, 0, 1)
        + 0.02 * np.clip(sanctions / 5, 0, 1)
    )
    noise = rng.normal(0, 0.04, n_samples)
    vol_prob = np.clip(weighted_risk + noise, 0, 1)

    bias_score = (
        -0.5 * weighted_risk
        + 0.3 * avg_sentiment
        + rng.normal(0, 0.08, n_samples)
    ).clip(-1.0, 1.0)

    risk_level_raw = (weighted_risk * 3 + rng.normal(0, 0.15, n_samples)).clip(0, 3)
    risk_level = np.floor(risk_level_raw).clip(0, 2).astype(int)

    return {
        "X": X,
        "vol_prob": vol_prob,
        "bias_score": bias_score,
        "risk_level": risk_level,
    }


# ── Training ──────────────────────────────────────────────────────────────────

def train_model(force: bool = False) -> Path:
    if MODEL_PATH.exists() and not force:
        logger.info("Model already exists at %s — skipping training (use force=True to retrain)", MODEL_PATH)
        return MODEL_PATH

    logger.info("Generating synthetic training data...")
    data = _generate_training_data()
    X, vol_prob, bias_score, risk_level = data["X"], data["vol_prob"], data["bias_score"], data["risk_level"]

    X_train, X_val, vol_train, vol_val = train_test_split(X, vol_prob, test_size=0.2, random_state=42)
    _, _, bias_train, bias_val = train_test_split(X, bias_score, test_size=0.2, random_state=42)
    _, _, risk_train, risk_val = train_test_split(X, risk_level, test_size=0.2, random_state=42)

    lgb_params = {
        "n_estimators": 300,
        "max_depth": 6,
        "learning_rate": 0.05,
        "subsample": 0.8,
        "colsample_bytree": 0.8,
        "random_state": 42,
        "verbose": -1,
    }

    logger.info("Training volatility spike model...")
    vol_model = lgb.LGBMRegressor(**lgb_params)
    vol_model.fit(X_train, vol_train, eval_set=[(X_val, vol_val)])

    logger.info("Training market bias model...")
    bias_model = lgb.LGBMRegressor(**lgb_params)
    bias_model.fit(X_train, bias_train, eval_set=[(X_val, bias_val)])

    logger.info("Training macro risk level model...")
    risk_model = lgb.LGBMClassifier(
        **{**lgb_params, "num_class": 3, "objective": "multiclass"},
    )
    risk_model.fit(X_train, risk_train, eval_set=[(X_val, risk_val)])

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    bundle = {
        "vol_model": vol_model,
        "bias_model": bias_model,
        "risk_model": risk_model,
        "feature_cols": FEATURE_COLS,
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }
    joblib.dump(bundle, MODEL_PATH)
    logger.info("Models saved to %s", MODEL_PATH)
    return MODEL_PATH


# ── Model loading ─────────────────────────────────────────────────────────────

def _load_model() -> dict:
    global _cached_model
    if _cached_model is not None:
        return _cached_model

    if not MODEL_PATH.exists():
        train_model()

    _cached_model = joblib.load(MODEL_PATH)
    logger.info("Prediction models loaded (trained %s)", _cached_model.get("trained_at", "unknown"))
    return _cached_model


# ── Feature extraction from live DB ───────────────────────────────────────────

async def _build_feature_vector() -> np.ndarray:
    cutoff = datetime.now(timezone.utc) - timedelta(hours=24)

    async with async_session() as session:
        gti_rows = (await session.execute(
            select(GeopoliticalIndex.region, GeopoliticalIndex.gti_score)
        )).all()
        gti_map: dict[str, float] = {r.region: r.gti_score for r in gti_rows}

        stats = (await session.execute(
            select(
                func.count(NewsEvent.id).label("event_count"),
                func.avg(NewsEvent.sentiment_score).label("avg_sentiment"),
                func.count(NewsEvent.id).filter(NewsEvent.risk_score > 0.7).label("high_risk"),
                func.count(NewsEvent.id).filter(NewsEvent.event_type == "military_conflict").label("military"),
                func.count(NewsEvent.id).filter(NewsEvent.event_type == "economic_sanctions").label("sanctions"),
            ).where(NewsEvent.created_at >= cutoff)
        )).one()

    def _resolve_gti(region_keys: list[str]) -> float:
        scores = [gti_map.get(k, 0.0) for k in region_keys]
        return max(scores) if scores else 0.0

    features = pd.DataFrame([[
        _resolve_gti(REGION_GTI_MAP["gti_middle_east"]),
        _resolve_gti(REGION_GTI_MAP["gti_asia"]),
        _resolve_gti(REGION_GTI_MAP["gti_europe"]),
        _resolve_gti(REGION_GTI_MAP["gti_north_america"]),
        float(stats.event_count or 0),
        float(stats.avg_sentiment or -0.3),
        float(stats.high_risk or 0),
        float(stats.military or 0),
        float(stats.sanctions or 0),
    ]], columns=FEATURE_COLS)
    return features


# ── Prediction ────────────────────────────────────────────────────────────────

RISK_LABELS = {0: "low", 1: "medium", 2: "high"}
BIAS_LABELS = {-1: "bearish", 0: "neutral", 1: "bullish"}

_latest_prediction: dict[str, Any] | None = None


def _classify_bias(score: float) -> str:
    if score < -0.15:
        return "bearish"
    if score > 0.15:
        return "bullish"
    return "neutral"


async def run_prediction() -> dict[str, Any]:
    global _latest_prediction

    bundle = _load_model()
    features = await _build_feature_vector()

    vol_pred = float(np.clip(bundle["vol_model"].predict(features)[0], 0, 1))
    bias_pred = float(bundle["bias_model"].predict(features)[0])
    risk_pred = int(bundle["risk_model"].predict(features)[0])

    prediction = {
        "volatility_spike_probability": round(vol_pred, 4),
        "market_bias": _classify_bias(bias_pred),
        "macro_risk_level": RISK_LABELS.get(risk_pred, "medium"),
        "raw_bias_score": round(bias_pred, 4),
        "features": dict(zip(FEATURE_COLS, features.iloc[0].tolist())),
        "model_trained_at": bundle.get("trained_at"),
        "predicted_at": datetime.now(timezone.utc).isoformat(),
    }

    _latest_prediction = prediction
    logger.info(
        "Prediction: vol=%.2f bias=%s risk=%s",
        vol_pred, prediction["market_bias"], prediction["macro_risk_level"],
    )
    return prediction


def get_latest_prediction() -> dict[str, Any] | None:
    return _latest_prediction
