'use client';

import { useState, useMemo } from 'react';
import { Search, Filter, ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { GeoEvent, EventCategory, CATEGORY_COLORS } from '@/types';
import { EventCard } from './EventCard';

interface EventPanelProps {
  events: GeoEvent[];
  selectedEvent: GeoEvent | null;
  onSelectEvent: (event: GeoEvent) => void;
  isLoading: boolean;
}

const CATEGORIES: EventCategory[] = [
  'conflict',
  'diplomacy',
  'economy',
  'environment',
  'politics',
  'humanitarian',
  'technology',
  'health',
];

type SortKey = 'date' | 'severity' | 'sentiment';

export function EventPanel({
  events,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  selectedEvent,
  onSelectEvent,
  isLoading,
}: EventPanelProps) {
  const [search, setSearch] = useState('');
  const [activeCategories, setActiveCategories] = useState<Set<EventCategory>>(new Set());
  const [sortBy, setSortBy] = useState<SortKey>('date');
  const [sortOpen, setSortOpen] = useState(false);

  const toggleCategory = (cat: EventCategory) => {
    setActiveCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const filtered = useMemo(() => {
    let result = events;

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.country.toLowerCase().includes(q) ||
          e.region.toLowerCase().includes(q),
      );
    }

    if (activeCategories.size > 0) {
      result = result.filter((e) => activeCategories.has(e.category));
    }

    return [...result].sort((a, b) => {
      switch (sortBy) {
        case 'severity':
          return b.severity - a.severity;
        case 'sentiment':
          return a.sentiment_score - b.sentiment_score;
        default:
          return new Date(b.event_date).getTime() - new Date(a.event_date).getTime();
      }
    });
  }, [events, search, activeCategories, sortBy]);

  return (
    <div className="flex flex-col h-full">
      {/* Controls */}
      <div className="p-3 space-y-2 border-b border-cyan-500/10">
        {/* Search */}
        <div className="relative">
          <Search
            size={14}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-500"
          />
          <input
            type="text"
            placeholder="Search events..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={cn(
              'w-full pl-8 pr-3 py-1.5 rounded-md text-sm',
              'bg-gray-800/60 border border-cyan-500/10 text-gray-200',
              'placeholder:text-gray-600 focus:outline-none focus:border-cyan-500/40',
              'transition-colors',
            )}
          />
        </div>

        {/* Category chips */}
        <div className="flex flex-wrap gap-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => toggleCategory(cat)}
              className={cn(
                'px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider',
                'border transition-all duration-200',
                activeCategories.has(cat)
                  ? 'text-cyan-300'
                  : 'border-gray-700/50 bg-gray-800/40 text-gray-500 hover:text-gray-400',
              )}
              style={
                activeCategories.has(cat)
                  ? {
                      borderColor: `${CATEGORY_COLORS[cat]}40`,
                      backgroundColor: `${CATEGORY_COLORS[cat]}15`,
                      color: CATEGORY_COLORS[cat],
                    }
                  : undefined
              }
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Sort + count */}
        <div className="flex items-center justify-between">
          <span className="text-[11px] text-gray-500">
            <span className="font-mono text-cyan-400">{filtered.length}</span> events
          </span>
          <div className="relative">
            <button
              onClick={() => setSortOpen((prev) => !prev)}
              className={cn(
                'flex items-center gap-1 px-2 py-0.5 rounded text-[11px]',
                'text-gray-400 hover:text-gray-300',
                'bg-gray-800/40 border border-gray-700/50 transition-colors',
              )}
            >
              <Filter size={10} />
              {sortBy}
              <ChevronDown
                size={10}
                className={cn('transition-transform', sortOpen && 'rotate-180')}
              />
            </button>
            {sortOpen && (
              <div className="absolute right-0 top-full mt-1 z-50 bg-gray-800 border border-cyan-500/20 rounded-md shadow-lg overflow-hidden min-w-[100px]">
                {(['date', 'severity', 'sentiment'] as SortKey[]).map((key) => (
                  <button
                    key={key}
                    onClick={() => {
                      setSortBy(key);
                      setSortOpen(false);
                    }}
                    className={cn(
                      'block w-full px-3 py-1.5 text-left text-[11px] capitalize',
                      'hover:bg-cyan-500/10 transition-colors',
                      sortBy === key ? 'text-cyan-400' : 'text-gray-400',
                    )}
                  >
                    {key}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Event list */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {isLoading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="rounded-lg bg-gray-800/50 animate-pulse h-24" />
          ))
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-gray-600">
            <Search size={32} className="mb-2 opacity-40" />
            <p className="text-sm">No events found</p>
            <p className="text-xs mt-1">Try adjusting your filters</p>
          </div>
        ) : (
          filtered.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              compact
              onClick={() => onSelectEvent(event)}
            />
          ))
        )}
      </div>
    </div>
  );
}
