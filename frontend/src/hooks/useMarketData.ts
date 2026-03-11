'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
const POLL_INTERVAL = 60_000;

export interface MarketAsset {
  symbol: string;
  display: string;
  name: string;
  asset_class: string;
  price: number;
  change_pct: number;
}

export interface CandlePoint {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export function useMarketPrices() {
  const [assets, setAssets] = useState<MarketAsset[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchPrices = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/market/prices`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.assets) setAssets(data.assets);
    } catch {
      /* keep existing data */
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPrices();
    intervalRef.current = setInterval(fetchPrices, POLL_INTERVAL);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [fetchPrices]);

  return { assets, isLoading };
}

export function useCandles(symbol: string | null, period = '5d', interval = '15m') {
  const [candles, setCandles] = useState<CandlePoint[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!symbol) return;
    let cancelled = false;
    setIsLoading(true);

    (async () => {
      try {
        const res = await fetch(
          `${API_URL}/market/candles/${encodeURIComponent(symbol)}?period=${period}&interval=${interval}`,
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (!cancelled && data.candles) setCandles(data.candles);
      } catch {
        /* keep empty */
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [symbol, period, interval]);

  return { candles, isLoading };
}
