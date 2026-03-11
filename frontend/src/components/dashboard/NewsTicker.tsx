'use client';

import type { ApiNewsEvent } from '@/hooks/useEventsPolling';

interface NewsTickerProps {
  events: ApiNewsEvent[];
}

function riskDotColor(risk: number): string {
  if (risk >= 0.7) return '#ef4444';
  if (risk >= 0.4) return '#f59e0b';
  return '#3b82f6';
}

function riskLabel(risk: number): string {
  if (risk >= 0.7) return 'CRITICAL';
  if (risk >= 0.4) return 'HIGH';
  return 'LOW';
}

export default function NewsTicker({ events }: NewsTickerProps) {
  const items = events.slice(0, 20);
  if (items.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <span className="text-[9px] font-mono text-slate-700 tracking-wider">Waiting for events...</span>
      </div>
    );
  }

  const doubled = [...items, ...items];

  return (
    <div className="relative overflow-hidden whitespace-nowrap h-full flex items-center">
      <div className="inline-flex animate-ticker">
        {doubled.map((event, i) => {
          const color = riskDotColor(event.risk_score);
          return (
            <div key={`${event.id}-${i}`} className="inline-flex items-center gap-2 mx-6">
              <span
                className="h-1.5 w-1.5 rounded-full flex-shrink-0"
                style={{ backgroundColor: color, boxShadow: `0 0 4px ${color}80` }}
              />
              <span className="text-[10px] font-mono text-slate-400 max-w-[300px] truncate">
                {event.title ?? event.event_type.replace(/_/g, ' ')}
              </span>
              <span
                className="text-[8px] font-bold font-mono px-1 py-0.5 rounded"
                style={{ color, backgroundColor: `${color}12`, border: `1px solid ${color}25` }}
              >
                {riskLabel(event.risk_score)}
              </span>
              <span className="text-[9px] font-mono text-slate-600">{event.region ?? '—'}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
