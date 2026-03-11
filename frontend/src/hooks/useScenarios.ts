'use client';

import { useState, useCallback, useRef, useEffect } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/v1';

export interface ScenarioInputs {
  oil_shock: number;
  rate_change: number;
  escalation: number;
  supply_chain: number;
  cyber_threat: number;
}

export interface ScenarioRegion {
  region: string;
  original_gti: number;
  adjusted_gti: number;
  delta: number;
}

export interface ScenarioResult {
  original_global_gti: number;
  adjusted_global_gti: number;
  regions: ScenarioRegion[];
  sector_impact: Record<string, number>;
  scenarios_applied: Record<string, number>;
}

const DEFAULT_INPUTS: ScenarioInputs = {
  oil_shock: 0,
  rate_change: 0,
  escalation: 0.5,
  supply_chain: 0.3,
  cyber_threat: 0.4,
};

export function useScenarios() {
  const [inputs, setInputs] = useState<ScenarioInputs>(DEFAULT_INPUTS);
  const [result, setResult] = useState<ScenarioResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const runScenario = useCallback(async (params: ScenarioInputs) => {
    setIsLoading(true);
    try {
      const res = await fetch(`${API_URL}/market/scenario`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: ScenarioResult = await res.json();
      setResult(data);
    } catch {
      /* keep existing */
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateInput = useCallback((key: keyof ScenarioInputs, value: number) => {
    setInputs(prev => {
      const next = { ...prev, [key]: value };
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => runScenario(next), 500);
      return next;
    });
  }, [runScenario]);

  useEffect(() => {
    runScenario(DEFAULT_INPUTS);
  }, [runScenario]);

  return { inputs, result, isLoading, updateInput };
}
