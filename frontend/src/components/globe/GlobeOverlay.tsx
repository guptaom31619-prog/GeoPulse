'use client';

import { type GeoEvent, CATEGORY_COLORS, type EventCategory } from '@/types';

interface GlobeOverlayProps {
  globalTension: number;
  selectedEvent: GeoEvent | null;
  recentEventCount: number;
}

const LEGEND_ITEMS: { label: string; key: EventCategory }[] = [
  { label: 'Conflict', key: 'conflict' },
  { label: 'Diplomacy', key: 'diplomacy' },
  { label: 'Economy', key: 'economy' },
  { label: 'Environment', key: 'environment' },
  { label: 'Politics', key: 'politics' },
  { label: 'Humanitarian', key: 'humanitarian' },
  { label: 'Technology', key: 'technology' },
  { label: 'Health', key: 'health' },
];

function getTensionLevel(score: number): { label: string; ring: string; text: string } {
  if (score <= 3) return { label: 'Low', ring: 'ring-emerald-500', text: 'text-emerald-400' };
  if (score <= 6) return { label: 'Moderate', ring: 'ring-amber-500', text: 'text-amber-400' };
  if (score <= 8) return { label: 'High', ring: 'ring-orange-500', text: 'text-orange-400' };
  return { label: 'Critical', ring: 'ring-red-500', text: 'text-red-400' };
}

export default function GlobeOverlay({
  globalTension,
  selectedEvent,
  recentEventCount,
}: GlobeOverlayProps) {
  const tension = getTensionLevel(globalTension);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* Top-right: Global tension gauge */}
      <div className="pointer-events-auto absolute right-4 top-4">
        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-slate-900/70 px-4 py-3 backdrop-blur-md">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-full ring-2 ${tension.ring} bg-slate-800/80`}
          >
            <span className={`text-lg font-bold ${tension.text}`}>
              {globalTension.toFixed(1)}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] uppercase tracking-wider text-slate-400">
              Global Tension
            </span>
            <span className={`text-sm font-semibold ${tension.text}`}>
              {tension.label}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom-left: Category legend */}
      <div className="pointer-events-auto absolute bottom-4 left-4">
        <div className="rounded-xl border border-white/10 bg-slate-900/70 px-4 py-3 backdrop-blur-md">
          <span className="mb-2 block text-[11px] uppercase tracking-wider text-slate-400">
            Categories
          </span>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
            {LEGEND_ITEMS.map(({ label, key }) => (
              <div key={key} className="flex items-center gap-2">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: CATEGORY_COLORS[key] }}
                />
                <span className="text-xs text-slate-300">{label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom-right: Event count badge */}
      <div className="pointer-events-auto absolute bottom-4 right-4">
        <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-slate-900/70 px-4 py-3 backdrop-blur-md">
          <div className="relative flex h-3 w-3 items-center justify-center">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan-400 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-cyan-500" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-bold leading-tight text-white">
              {recentEventCount}
            </span>
            <span className="text-[11px] text-slate-400">Active Events</span>
          </div>
        </div>
      </div>

      {/* Top-left: Selected event info (shown when an event is selected) */}
      {selectedEvent && (
        <div className="pointer-events-auto absolute left-4 top-4 max-w-xs">
          <div className="rounded-xl border border-white/10 bg-slate-900/70 px-4 py-3 backdrop-blur-md">
            <div className="mb-1 flex items-center gap-2">
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: CATEGORY_COLORS[selectedEvent.category] }}
              />
              <span className="text-xs capitalize text-slate-400">
                {selectedEvent.category}
              </span>
            </div>
            <h3 className="mb-1 text-sm font-semibold leading-snug text-white">
              {selectedEvent.title}
            </h3>
            <p className="line-clamp-2 text-xs leading-relaxed text-slate-400">
              {selectedEvent.description}
            </p>
            <div className="mt-2 flex items-center gap-3 text-[11px] text-slate-500">
              <span>{selectedEvent.country}</span>
              <span>•</span>
              <span>Severity {selectedEvent.severity}/10</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
