'use client';

import { MapPin, Clock, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';
import {
  GeoEvent,
  CATEGORY_COLORS,
  getSeverityColor,
  getSentimentColor,
} from '@/types';

interface EventCardProps {
  event: GeoEvent;
  onClick?: () => void;
  compact?: boolean;
}

export function EventCard({ event, onClick, compact = false }: EventCardProps) {
  const severityColor = getSeverityColor(event.severity);
  const sentimentColor = getSentimentColor(event.sentiment_score);
  const categoryColor = CATEGORY_COLORS[event.category];

  return (
    <div
      onClick={onClick}
      className={cn(
        'group relative rounded-lg border border-cyan-500/10 bg-gray-900/80 backdrop-blur-sm',
        'cursor-pointer transition-all duration-300',
        'hover:border-cyan-500/30 hover:scale-[1.02]',
        'hover:shadow-[0_0_20px_rgba(6,182,212,0.12)]',
        compact ? 'p-2.5 space-y-1.5' : 'p-3.5 space-y-2.5',
      )}
    >
      {/* Top row: category + severity */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <span
            className="h-2 w-2 rounded-full shrink-0"
            style={{
              backgroundColor: categoryColor,
              boxShadow: `0 0 6px ${categoryColor}80`,
            }}
          />
          <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
            {event.category}
          </span>
        </div>

        <span
          className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded"
          style={{
            color: severityColor,
            backgroundColor: `${severityColor}15`,
            border: `1px solid ${severityColor}30`,
          }}
        >
          {event.severity}/10
        </span>
      </div>

      {/* Title */}
      <h3
        className={cn(
          'text-sm font-semibold text-gray-100 leading-tight',
          compact && 'line-clamp-1',
        )}
      >
        {event.title}
      </h3>

      {/* Sentiment bar */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1 rounded-full bg-gray-800 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${Math.min(Math.abs(event.sentiment_score) * 100, 100)}%`,
              backgroundColor: sentimentColor,
              boxShadow: `0 0 4px ${sentimentColor}60`,
            }}
          />
        </div>
        {event.sentiment_score > 0.1 ? (
          <TrendingUp size={12} className="text-green-400 shrink-0" />
        ) : event.sentiment_score < -0.1 ? (
          <TrendingDown size={12} className="text-red-400 shrink-0" />
        ) : null}
      </div>

      {/* Meta row */}
      <div className="flex items-center gap-3 text-[11px] text-gray-500">
        <span className="flex items-center gap-1 truncate">
          <MapPin size={11} className="shrink-0" />
          {event.country}
        </span>
        <span className="flex items-center gap-1 shrink-0">
          <Clock size={11} />
          {formatRelativeTime(event.event_date)}
        </span>
        {event.severity >= 8 && (
          <span className="flex items-center gap-1 text-red-400 shrink-0">
            <AlertTriangle size={11} />
            Critical
          </span>
        )}
      </div>
    </div>
  );
}
