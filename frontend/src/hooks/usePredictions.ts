'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
const POLL_INTERVAL = 30_000;

export interface PredictionData {
  volatility_spike_probability: number;
  market_bias: string;
  macro_risk_level: string;
  raw_bias_score: number | null;
  features: Record<string, number> | null;
  model_trained_at: string | null;
  predicted_at: string | null;
}

const FALLBACK: PredictionData = {
  volatility_spike_probability: 0.42,
  market_bias: 'bearish',
  macro_risk_level: 'medium',
  raw_bias_score: -0.23,
  features: null,
  model_trained_at: null,
  predicted_at: null,
};

export function usePredictions() {
  const [prediction, setPrediction] = useState<PredictionData>(FALLBACK);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetch_ = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/predictions/latest`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: PredictionData = await res.json();
      setPrediction(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch_();
    intervalRef.current = setInterval(fetch_, POLL_INTERVAL);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [fetch_]);

  return { prediction, isLoading, error };
}
