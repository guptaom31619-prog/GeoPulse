'use client';

import { useState, useMemo, useCallback } from 'react';
import type { GeoEvent, EventCategory } from '@/types';

type SortField = 'date' | 'severity' | 'sentiment';
type SortOrder = 'asc' | 'desc';

interface UseEventFilterReturn {
  filteredEvents: GeoEvent[];
  selectedRegion: string | null;
  selectedCategory: EventCategory | null;
  sortBy: SortField;
  sortOrder: SortOrder;
  setSelectedRegion: (region: string | null) => void;
  setSelectedCategory: (category: EventCategory | null) => void;
  setSortBy: (field: SortField) => void;
  setSortOrder: (order: SortOrder) => void;
  reset: () => void;
}

function compareEvents(a: GeoEvent, b: GeoEvent, field: SortField): number {
  switch (field) {
    case 'date':
      return new Date(a.event_date).getTime() - new Date(b.event_date).getTime();
    case 'severity':
      return a.severity - b.severity;
    case 'sentiment':
      return a.sentiment_score - b.sentiment_score;
  }
}

export function useEventFilter(events: GeoEvent[]): UseEventFilterReturn {
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<EventCategory | null>(null);
  const [sortBy, setSortBy] = useState<SortField>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const filteredEvents = useMemo(() => {
    let result = events;

    if (selectedRegion) {
      result = result.filter((e) => e.region === selectedRegion);
    }

    if (selectedCategory) {
      result = result.filter((e) => e.category === selectedCategory);
    }

    return [...result].sort((a, b) => {
      const cmp = compareEvents(a, b, sortBy);
      return sortOrder === 'asc' ? cmp : -cmp;
    });
  }, [events, selectedRegion, selectedCategory, sortBy, sortOrder]);

  const reset = useCallback(() => {
    setSelectedRegion(null);
    setSelectedCategory(null);
    setSortBy('date');
    setSortOrder('desc');
  }, []);

  return {
    filteredEvents,
    selectedRegion,
    selectedCategory,
    sortBy,
    sortOrder,
    setSelectedRegion,
    setSelectedCategory,
    setSortBy,
    setSortOrder,
    reset,
  };
}
