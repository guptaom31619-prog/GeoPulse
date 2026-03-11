'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import LiveEventsFeed from '@/components/dashboard/LiveEventsFeed';
import RiskIndexPanel from '@/components/dashboard/RiskIndexPanel';
import MacroRiskPanel from '@/components/dashboard/MacroRiskPanel';
import SignalsSidebar from '@/components/market/SignalsSidebar';
import type { ApiNewsEvent } from '@/hooks/useEventsPolling';
import type { PredictionData } from '@/hooks/usePredictions';
import type { RegionGTI } from '@/hooks/useGlobalRisk';
import type { Signal } from '@/hooks/useSignals';

const GlobeVisualization = dynamic(
  () => import('@/components/globe/GlobeVisualization'),
  { ssr: false },
);

interface EarthPulseTabProps {
  events: ApiNewsEvent[];
  isLoading: boolean;
  prediction: PredictionData;
  regions: RegionGTI[];
  signals: Signal[];
  onCountryClick?: (country: string, region: string) => void;
}

export default function EarthPulseTab({
  events,
  isLoading,
  prediction,
  regions,
  signals,
  onCountryClick,
}: EarthPulseTabProps) {
  const [showSignals, setShowSignals] = useState(false);

  const stats = useMemo(() => {
    const regionSet = new Set(events.map((e) => e.region).filter(Boolean));
    const critical = events.filter((e) => e.risk_score >= 0.7).length;
    return { total: events.length, regions: regionSet.size, critical };
  }, [events]);

  return (
    <div className="h-full flex overflow-hidden relative">
      {/* Left — Live Events */}
      <motion.aside
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 w-[340px] flex-shrink-0 glass-panel-flush border-r border-white/[0.06]"
      >
        <LiveEventsFeed events={events} isLoading={isLoading} />
      </motion.aside>

      {/* Center — Globe with regions + country click */}
      <div className="flex-1 relative overflow-hidden">
        <GlobeVisualization
          events={events}
          regions={regions}
          onCountryClick={onCountryClick}
        />

        {/* Floating badges */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#080a19]/80 border border-green-500/20 backdrop-blur-md">
            <motion.span
              className="h-2 w-2 rounded-full bg-green-500"
              animate={{ boxShadow: ['0 0 4px rgba(34,197,94,0.4)', '0 0 10px rgba(34,197,94,0.8)', '0 0 4px rgba(34,197,94,0.4)'] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <span className="text-[10px] font-mono text-green-400 tracking-wider">LIVE</span>
            <span className="text-[9px] font-mono text-slate-600">·</span>
            <span className="text-[9px] font-mono text-slate-500">{stats.regions} regions</span>
          </div>
          {regions.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#080a19]/80 border border-cyan-500/20 backdrop-blur-md">
              <span className="text-[10px] font-mono text-slate-400 tracking-wider">Global GTI</span>
              <span className="text-xs font-bold font-mono text-cyan-400 tabular-nums">
                {(regions.reduce((s, r) => s + r.gti_score, 0) / regions.length).toFixed(1)}
              </span>
            </div>
          )}
        </div>

        {/* Arc legend */}
        <div className="absolute top-4 right-4 z-20">
          <div className="px-3 py-2 rounded-lg bg-[#080a19]/80 border border-white/[0.06] backdrop-blur-md">
            <div className="text-[8px] font-mono text-slate-600 tracking-wider mb-1.5">ARC TYPES</div>
            {[
              { label: 'Military', color: 'rgba(239,68,68,0.6)' },
              { label: 'Sanctions', color: 'rgba(245,158,11,0.6)' },
              { label: 'Trade', color: 'rgba(59,130,246,0.6)' },
              { label: 'Diplomatic', color: 'rgba(34,197,94,0.5)' },
            ].map(l => (
              <div key={l.label} className="flex items-center gap-2 py-0.5">
                <span className="h-px w-3 rounded" style={{ backgroundColor: l.color }} />
                <span className="text-[8px] font-mono text-slate-600">{l.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom stats bar */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 pointer-events-none">
          {[
            { label: 'ACTIVE EVENTS', value: String(stats.total), color: '#00d4ff', delay: 0.3 },
            { label: 'REGIONS', value: String(stats.regions), color: '#a855f7', delay: 0.4 },
            { label: 'CRITICAL', value: String(stats.critical), color: '#ef4444', delay: 0.5 },
            { label: 'TRACKING', value: 'LIVE', color: '#22c55e', delay: 0.6, pulse: true },
          ].map(chip => (
            <StatChip key={chip.label} {...chip} />
          ))}
        </div>

        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-10">
          <span className="text-[10px] font-mono text-slate-600 tracking-wider">
            Click any country to view market impact
          </span>
        </div>
      </div>

      {/* Right — Signals or Macro+Risk */}
      <motion.aside
        initial={{ x: 20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        className="relative z-20 w-[320px] flex-shrink-0 flex flex-col border-l border-white/[0.06]"
      >
        <div className="flex border-b border-white/[0.06]">
          {['RISK INDEX', 'SIGNALS'].map((label, i) => {
            const active = i === 0 ? !showSignals : showSignals;
            return (
              <button
                key={label}
                onClick={() => setShowSignals(i === 1)}
                className={`relative flex-1 py-2 text-[10px] font-mono tracking-wider transition-colors ${
                  active ? 'text-cyan-400' : 'text-slate-600 hover:text-slate-400'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="rightPanelTab"
                    className="absolute inset-x-0 bottom-0 h-[1px] bg-cyan-500/40"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                  />
                )}
                {label}
                {label === 'SIGNALS' && signals.length > 0 && (
                  <span className="ml-1 px-1 text-[8px] bg-cyan-500/20 rounded">{signals.length}</span>
                )}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {showSignals ? (
            <motion.div
              key="signals"
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2 }}
              className="flex-1 overflow-hidden"
            >
              <SignalsSidebar signals={signals} />
            </motion.div>
          ) : (
            <motion.div
              key="risk"
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 10 }}
              transition={{ duration: 0.2 }}
              className="flex-1 flex flex-col overflow-hidden"
            >
              <div className="flex-1 glass-panel-flush border-b border-white/[0.06] overflow-hidden">
                <MacroRiskPanel prediction={prediction} />
              </div>
              <div className="flex-1 glass-panel-flush overflow-hidden">
                <RiskIndexPanel regions={regions} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.aside>
    </div>
  );
}

function StatChip({
  label,
  value,
  color,
  delay = 0.3,
  pulse,
}: {
  label: string;
  value: string;
  color: string;
  delay?: number;
  pulse?: boolean;
}) {
  return (
    <motion.div
      initial={{ y: 12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, delay }}
      className="flex items-center gap-2 px-3 py-1.5 rounded-lg border backdrop-blur-md pointer-events-auto"
      style={{ backgroundColor: 'rgba(8,10,25,0.7)', borderColor: `${color}20` }}
    >
      <div className="relative flex items-center justify-center h-2 w-2">
        {pulse && (
          <motion.span
            className="absolute inset-0 rounded-full"
            style={{ backgroundColor: color }}
            animate={{ scale: [1, 2, 1], opacity: [0.6, 0, 0.6] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        )}
        <span
          className="relative block h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}80` }}
        />
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-[10px] font-mono text-slate-600 tracking-wider">{label}</span>
        <span className="text-xs font-bold font-mono tabular-nums" style={{ color }}>{value}</span>
      </div>
    </motion.div>
  );
}
