'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { globeService } from '@/services/globe-service';
import { generateMockGlobeData } from '@/lib/utils';
import type { GlobeData } from '@/types';

const REFRESH_INTERVAL_MS = 60_000;

interface UseGlobeDataReturn {
  data: GlobeData | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useGlobeData(): UseGlobeDataReturn {
  const [data, setData] = useState<GlobeData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const globeData = await globeService.getGlobeData();
      setData(globeData);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to fetch globe data';
      setError(message);
      setData((prev) => prev ?? generateMockGlobeData());
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();

    intervalRef.current = setInterval(fetchData, REFRESH_INTERVAL_MS);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [fetchData]);

  return { data, isLoading, error, refetch: fetchData };
}
