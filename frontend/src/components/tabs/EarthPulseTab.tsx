'use client';

import { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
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
}

export default function EarthPulseTab({
  events,
  isLoading,
  prediction,
  regions,
  signals,
}: EarthPulseTabProps) {
  const [showSignals, setShowSignals] = useState(false);

  const stats = useMemo(() => {
    const regionSet = new Set(events.map((e) => e.region).filter(Boolean));
    const critical = events.filter((e) => e.risk_score >= 0.7).length;
    return { total: events.length, regions: regionSet.size, critical };
  }, [events]);

  return (
    <div className="flex-1 flex overflow-hidden relative">
      {/* Left — Live Events */}
      <motion.aside
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 w-[340px] flex-shrink-0 glass-panel-flush border-r border-white/[0.06]"
      >
        <LiveEventsFeed events={events} isLoading={isLoading} />
      </motion.aside>

      {/* Center — Globe */}
      <div className="flex-1 relative overflow-hidden">
        <GlobeVisualization events={events} />

        {/* Floating LIVE + GTI badge */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#080a19]/80 border border-green-500/20 backdrop-blur-md">
            <span className="h-2 w-2 rounded-full bg-green-500 shadow-[0_0_6px_rgba(34,197,94,0.6)] animate-pulse" />
            <span className="text-[10px] font-mono text-green-400 tracking-wider">LIVE</span>
          </div>
          {regions.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#080a19]/80 border border-cyan-500/20 backdrop-blur-md">
              <span className="text-[10px] font-mono text-slate-400 tracking-wider">Global GTI</span>
              <span className="text-xs font-bold font-mono text-cyan-400">
                {(regions.reduce((s, r) => s + r.gti_score, 0) / regions.length).toFixed(1)}
              </span>
            </div>
          )}
        </div>

        {/* Bottom stats bar */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 pointer-events-none">
          <StatChip label="ACTIVE EVENTS" value={String(stats.total)} color="#00d4ff" />
          <StatChip label="REGIONS" value={String(stats.regions)} color="#a855f7" />
          <StatChip label="CRITICAL" value={String(stats.critical)} color="#ef4444" />
          <StatChip label="TRACKING" value="LIVE" color="#22c55e" pulse />
        </div>

        {/* Click prompt */}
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
        {/* Toggle */}
        <div className="flex border-b border-white/[0.06]">
          <button
            onClick={() => setShowSignals(false)}
            className={`flex-1 py-2 text-[10px] font-mono tracking-wider transition-colors ${
              !showSignals ? 'text-cyan-400 bg-cyan-500/5 border-b border-cyan-500/30' : 'text-slate-600 hover:text-slate-400'
            }`}
          >
            RISK INDEX
          </button>
          <button
            onClick={() => setShowSignals(true)}
            className={`flex-1 py-2 text-[10px] font-mono tracking-wider transition-colors ${
              showSignals ? 'text-cyan-400 bg-cyan-500/5 border-b border-cyan-500/30' : 'text-slate-600 hover:text-slate-400'
            }`}
          >
            SIGNALS
          </button>
        </div>

        {showSignals ? (
          <div className="flex-1 overflow-hidden">
            <SignalsSidebar signals={signals} />
          </div>
        ) : (
          <>
            <div className="flex-1 glass-panel-flush border-b border-white/[0.06] overflow-hidden">
              <MacroRiskPanel prediction={prediction} />
            </div>
            <div className="flex-1 glass-panel-flush overflow-hidden">
              <RiskIndexPanel regions={regions} />
            </div>
          </>
        )}
      </motion.aside>
    </div>
  );
}

function StatChip({
  label,
  value,
  color,
  pulse,
}: {
  label: string;
  value: string;
  color: string;
  pulse?: boolean;
}) {
  return (
    <motion.div
      initial={{ y: 12, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, delay: 0.4 }}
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
        <span className="text-xs font-bold font-mono" style={{ color }}>{value}</span>
      </div>
    </motion.div>
  );
}
