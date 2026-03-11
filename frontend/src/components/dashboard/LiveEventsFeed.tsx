'use client';

import { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { ApiNewsEvent } from '@/hooks/useEventsPolling';

interface LiveEventsFeedProps {
  events: ApiNewsEvent[];
  isLoading: boolean;
}

function riskColor(risk: number): string {
  if (risk >= 0.7) return '#ef4444';
  if (risk >= 0.4) return '#f59e0b';
  return '#3b82f6';
}

function formatTime(dateStr: string | null): string {
  if (!dateStr) return '--:--';
  const d = new Date(dateStr);
  return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
}

function formatCategory(type: string): string {
  return type.replace(/_/g, ' ').toUpperCase();
}

const itemVariants = {
  hidden: { opacity: 0, x: -16, scale: 0.97 },
  visible: { opacity: 1, x: 0, scale: 1 },
  exit: { opacity: 0, x: 16, scale: 0.97 },
};

export default function LiveEventsFeed({ events, isLoading }: LiveEventsFeedProps) {
  const [utcTime, setUtcTime] = useState('');

  useEffect(() => {
    const tick = () =>
      setUtcTime(
        new Date().toLocaleTimeString('en-US', {
          hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZone: 'UTC',
        }),
      );
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const sorted = useMemo(
    () => [...events].sort((a, b) => {
      const da = a.created_at ? new Date(a.created_at).getTime() : 0;
      const db = b.created_at ? new Date(b.created_at).getTime() : 0;
      return db - da;
    }),
    [events],
  );

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.04]">
        <div className="flex items-center gap-2">
          <div className="relative h-2 w-2">
            <motion.span
              className="absolute inset-0 rounded-full bg-[#00f2ff]"
              animate={{ scale: [1, 2.5, 1], opacity: [0.6, 0, 0.6] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <span className="relative block h-2 w-2 rounded-full bg-[#00f2ff]" style={{ boxShadow: '0 0 8px rgba(0,242,255,0.6)' }} />
          </div>
          <h2 className="text-[10px] font-bold text-slate-300 tracking-[0.15em] uppercase">
            Live Events
          </h2>
          <span className="text-[9px] font-mono text-[#00f2ff]/50 bg-[#00f2ff]/5 px-1.5 py-0.5 rounded border border-[#00f2ff]/10">{sorted.length}</span>
        </div>
        <span className="text-[9px] font-mono text-slate-600 tabular-nums" suppressHydrationWarning>
          {utcTime ? `${utcTime} UTC` : ''}
        </span>
      </div>

      {/* Feed list */}
      <div className="flex-1 overflow-y-auto">
        {isLoading && events.length === 0 ? (
          Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="px-4 py-3 border-b border-white/[0.02]">
              <motion.div
                className="h-3 w-24 bg-white/[0.04] rounded mb-2"
                animate={{ opacity: [0.3, 0.6, 0.3] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.1 }}
              />
              <motion.div
                className="h-2 w-full bg-white/[0.03] rounded"
                animate={{ opacity: [0.2, 0.4, 0.2] }}
                transition={{ duration: 1.5, repeat: Infinity, delay: i * 0.1 + 0.2 }}
              />
            </div>
          ))
        ) : sorted.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-slate-600 text-xs">
            No events — waiting for data
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {sorted.map((event, i) => {
              const color = riskColor(event.risk_score);
              const isHighRisk = event.risk_score >= 0.7;
              return (
                <motion.div
                  key={event.id}
                  variants={itemVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1], delay: Math.min(i * 0.03, 0.3) }}
                  className="event-feed-item px-4 group relative"
                >
                  {/* High risk pulse indicator */}
                  {isHighRisk && (
                    <motion.div
                      className="absolute left-0 top-0 bottom-0 w-[2px]"
                      style={{ backgroundColor: color }}
                      animate={{ opacity: [0.4, 1, 0.4] }}
                      transition={{ duration: 1.5, repeat: Infinity }}
                    />
                  )}

                  <div className="flex items-start gap-3">
                    <span className="shrink-0 text-[11px] font-mono text-slate-600 pt-0.5 w-10">
                      {formatTime(event.created_at)}
                    </span>

                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] text-slate-300 leading-snug group-hover:text-white transition-colors line-clamp-2">
                        {event.title ?? event.event_type.replace(/_/g, ' ')}
                      </p>

                      <div className="flex items-center gap-2 mt-1.5">
                        <span
                          className="inline-flex text-[9px] font-bold tracking-[0.1em] uppercase px-1.5 py-0.5 rounded"
                          style={{
                            color,
                            backgroundColor: `${color}12`,
                            border: `1px solid ${color}30`,
                          }}
                        >
                          {formatCategory(event.event_type)}
                        </span>
                        <span className="text-[10px] font-mono text-slate-600">
                          {event.region ?? '—'}
                        </span>

                        {/* Risk score badge */}
                        <span
                          className="ml-auto text-[10px] font-bold font-mono px-1.5 py-0.5 rounded"
                          style={{
                            color,
                            backgroundColor: `${color}10`,
                            boxShadow: isHighRisk ? `0 0 6px ${color}30` : undefined,
                          }}
                        >
                          {(event.risk_score * 100).toFixed(0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
