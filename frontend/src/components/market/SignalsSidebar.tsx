'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Signal } from '@/hooks/useSignals';

interface SignalsSidebarProps {
  signals: Signal[];
  region?: string;
  country?: string;
  regionGTI?: number;
}

function dirColor(dir: string): string {
  return dir === 'BUY' ? '#22c55e' : '#ef4444';
}

function gtiColor(gti: number): string {
  if (gti >= 65) return '#ef4444';
  if (gti >= 40) return '#f59e0b';
  return '#10b981';
}

function SkeletonRow() {
  return (
    <div className="px-4 py-3 border-b border-white/[0.02]">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-3 w-16 rounded bg-white/[0.04] skeleton-shimmer" />
          <div className="h-3 w-8 rounded bg-white/[0.04] skeleton-shimmer" />
        </div>
        <div className="h-3 w-10 rounded bg-white/[0.04] skeleton-shimmer" />
      </div>
      <div className="flex items-center justify-between mt-2">
        <div className="h-2.5 w-12 rounded bg-white/[0.03] skeleton-shimmer" />
        <div className="h-2.5 w-14 rounded bg-white/[0.03] skeleton-shimmer" />
      </div>
    </div>
  );
}

export default function SignalsSidebar({ signals, region, country, regionGTI }: SignalsSidebarProps) {
  const [expanded, setExpanded] = useState<string | null>(signals[0]?.symbol ?? null);
  const active = signals.find(s => s.symbol === expanded);

  if (signals.length === 0) {
    return (
      <div className="flex flex-col h-full">
        <div className="px-3 py-2 border-b border-white/[0.04]">
          <span className="text-[9px] font-mono text-slate-600 tracking-wider">SIGNALS</span>
        </div>
        {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
        <div className="flex-1 flex items-center justify-center">
          <span className="text-[10px] font-mono text-slate-700 tracking-wider">Waiting for signals...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* Active signal detail */}
      <AnimatePresence mode="wait">
        {active && (
          <motion.div
            key={active.symbol}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="p-4 border-b border-white/[0.04]"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">{active.display}</span>
                <span
                  className="text-[9px] font-bold px-1.5 py-0.5 rounded"
                  style={{
                    color: dirColor(active.direction),
                    backgroundColor: `${dirColor(active.direction)}15`,
                    border: `1px solid ${dirColor(active.direction)}30`,
                  }}
                >
                  {active.direction}
                </span>
              </div>
              <span className="text-base font-bold font-mono text-white tabular-nums">${active.price.toLocaleString()}</span>
            </div>

            <div className="flex items-center gap-3 mb-3 text-[10px] font-mono text-slate-500">
              <span className="capitalize">{active.asset_class} / {region ?? 'Global'}</span>
              <span style={{ color: active.change_pct >= 0 ? '#22c55e' : '#ef4444' }}>
                {active.change_pct >= 0 ? '+' : ''}{active.change_pct}%
              </span>
            </div>

            {/* Confidence / Uncertainty */}
            <div className="mb-3">
              <div className="flex justify-between text-[9px] font-mono text-slate-500 mb-1">
                <span>Confidence {active.confidence}%</span>
                <span>Uncertainty {active.uncertainty}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/[0.04] overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${active.confidence}%` }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    background: `linear-gradient(90deg, ${dirColor(active.direction)}60, ${dirColor(active.direction)})`,
                    boxShadow: `0 0 8px ${dirColor(active.direction)}40`,
                  }}
                />
              </div>
            </div>

            {/* AI Analysis */}
            <div className="mb-3">
              <span className="text-[9px] font-mono text-[#00f2ff] tracking-wider uppercase block mb-1">AI Analysis</span>
              <p className="text-[11px] text-slate-300 leading-relaxed">{active.analysis}</p>
            </div>

            {/* Risk Factors */}
            <div>
              <span className="text-[9px] font-mono text-amber-400 tracking-wider uppercase block mb-1">Risk Factors</span>
              {active.risk_factors.map((f, i) => (
                <div key={i} className="flex items-center gap-1.5 text-[10px] text-slate-400">
                  <span className="text-amber-500">→</span> {f}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Region info banner (when from globe click) */}
      {region && country && (
        <div className="px-4 py-2 border-b border-white/[0.04] bg-white/[0.01]">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-[10px] text-slate-400">{country}</span>
              <span className="text-[9px] text-slate-600">•</span>
              <span className="text-[10px] text-slate-500">{region}</span>
            </div>
            {regionGTI !== undefined && regionGTI > 0 && (
              <span className="text-[10px] font-bold font-mono" style={{ color: gtiColor(regionGTI) }}>
                GTI {regionGTI.toFixed(0)}
              </span>
            )}
          </div>
        </div>
      )}

      {/* All signals list */}
      <div className="px-3 py-2 border-b border-white/[0.04] flex items-center justify-between">
        <span className="text-[9px] font-mono text-slate-600 tracking-wider">
          ALL SIGNALS ({signals.length})
        </span>
        {region && (
          <span className="text-[8px] font-mono text-[#00f2ff]/50 tracking-wider">{region}</span>
        )}
      </div>
      <div className="flex-1 overflow-y-auto">
        {signals.map(s => {
          const color = dirColor(s.direction);
          const isActive = s.symbol === expanded;
          return (
            <button
              key={s.symbol}
              onClick={() => setExpanded(s.symbol)}
              className={`w-full text-left px-4 py-3 border-b border-white/[0.02] transition-all duration-150 ${
                isActive ? 'bg-white/[0.04] border-l-2' : 'hover:bg-white/[0.02] border-l-2 border-l-transparent'
              }`}
              style={isActive ? { borderLeftColor: color } : undefined}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[13px] font-medium text-slate-200">{s.display}</span>
                  <span
                    className="text-[8px] font-bold px-1 py-0.5 rounded"
                    style={{ color, backgroundColor: `${color}15`, border: `1px solid ${color}25` }}
                  >
                    {s.direction}
                  </span>
                </div>
                <span
                  className="text-xs font-mono font-bold tabular-nums"
                  style={{ color: s.change_pct >= 0 ? '#22c55e' : '#ef4444' }}
                >
                  {s.change_pct >= 0 ? '+' : ''}{s.change_pct}%
                </span>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-[10px] text-slate-500 capitalize">{s.asset_class}</span>
                <span className="text-[11px] font-mono text-slate-400 tabular-nums">${s.price.toLocaleString()}</span>
              </div>
              {/* Confidence mini bar */}
              <div className="mt-1.5 h-1 rounded-full bg-white/[0.03] overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${s.confidence}%`,
                    background: `linear-gradient(90deg, ${color}40, ${color})`,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
