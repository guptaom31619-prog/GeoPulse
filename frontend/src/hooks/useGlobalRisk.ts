'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
const POLL_INTERVAL = 30_000;

export interface RegionGTI {
  region: string;
  gti_score: number;
  event_count: number;
}

const FALLBACK: RegionGTI[] = [
  { region: 'Middle East', gti_score: 74, event_count: 12 },
  { region: 'East Asia', gti_score: 58, event_count: 8 },
  { region: 'Europe', gti_score: 42, event_count: 6 },
  { region: 'North America', gti_score: 28, event_count: 4 },
  { region: 'South Asia', gti_score: 35, event_count: 3 },
];

export function useGlobalRisk() {
  const [regions, setRegions] = useState<RegionGTI[]>(FALLBACK);
  const [isLoading, setIsLoading] = useState(true);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetch_ = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/risk/global`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data.regions && data.regions.length > 0) {
        setRegions(data.regions);
      }
    } catch {
      /* keep fallback */
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetch_();
    intervalRef.current = setInterval(fetch_, POLL_INTERVAL);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [fetch_]);

  return { regions, isLoading };
}
