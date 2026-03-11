'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
const POLL_INTERVAL = 60_000;

export interface TradeSetup {
  entry: number;
  stop_loss: number;
  target: number;
  risk_reward: number;
  risk_amount: number;
  reward_amount: number;
  max_position_pct: number;
}

export interface TriggeringEvent {
  title: string;
  type: string;
  type_label?: string;
  severity: number;
  region?: string;
  age_hours?: number;
}

export interface AIReasoningStep {
  title: string;
  detail: string;
}

export interface Signal {
  symbol: string;
  display: string;
  name: string;
  description: string;
  asset_class: string;
  direction: 'BUY' | 'SELL';
  confidence: number;
  uncertainty: number;
  price: number;
  change_pct: number;
  analysis: string;
  risk_factors: string[];
  sectors: string[];
  generated_at: string | null;
  bull_strength: number;
  bear_strength: number;
  trade_setup: TradeSetup | null;
  atr_pct: number;
  triggering_event: TriggeringEvent | null;
  tags: string[];
  ai_reasoning: AIReasoningStep[];
  geo_sensitivity: string[];
  timeframe: string;
  volatility: string;
  reliability_score: number;
}

export function useSignals() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchSignals = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/market/signals`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.signals) setSignals(data.signals);
    } catch {
      /* keep existing */
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSignals();
    intervalRef.current = setInterval(fetchSignals, POLL_INTERVAL);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [fetchSignals]);

  return { signals, isLoading };
}
