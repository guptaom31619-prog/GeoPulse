'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
const POLL_INTERVAL = 60_000;

export interface Signal {
  symbol: string;
  display: string;
  name: string;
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
