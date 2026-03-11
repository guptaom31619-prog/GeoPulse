'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';
const POLL_INTERVAL = 30_000;

export interface ApiNewsEvent {
  id: string;
  article_id: string;
  event_type: string;
  sentiment_score: number;
  risk_score: number;
  region: string | null;
  created_at: string | null;
  title: string | null;
  summary: string | null;
  source: string | null;
  url: string | null;
}

interface ApiResponse {
  events: ApiNewsEvent[];
  total: number;
}

interface UseEventsPollingReturn {
  events: ApiNewsEvent[];
  total: number;
  isLoading: boolean;
  error: string | null;
  lastUpdated: Date | null;
  refetch: () => void;
}

export function useEventsPolling(limit = 50): UseEventsPollingReturn {
  const [events, setEvents] = useState<ApiNewsEvent[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchEvents = useCallback(async () => {
    try {
      const res = await fetch(`${API_URL}/events/latest?limit=${limit}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: ApiResponse = await res.json();
      setEvents(data.events);
      setTotal(data.total);
      setError(null);
      setLastUpdated(new Date());
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to fetch events';
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    fetchEvents();
    intervalRef.current = setInterval(fetchEvents, POLL_INTERVAL);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchEvents]);

  return { events, total, isLoading, error, lastUpdated, refetch: fetchEvents };
}
