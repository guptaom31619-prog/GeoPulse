'use client';

import { useMemo } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import LiveEventsFeed from '@/components/dashboard/LiveEventsFeed';
import RiskIndexPanel from '@/components/dashboard/RiskIndexPanel';
import MacroRiskPanel from '@/components/dashboard/MacroRiskPanel';
import { useEventsPolling } from '@/hooks/useEventsPolling';
import { usePredictions } from '@/hooks/usePredictions';
import { useGlobalRisk } from '@/hooks/useGlobalRisk';

const GlobeVisualization = dynamic(
  () => import('@/components/globe/GlobeVisualization'),
  { ssr: false },
);

export default function DashboardPage() {
  const { events, isLoading, lastUpdated } = useEventsPolling(50);
  const { prediction } = usePredictions();
  const { regions } = useGlobalRisk();

  const stats = useMemo(() => {
    const regionSet = new Set(events.map((e) => e.region).filter(Boolean));
    const critical = events.filter((e) => e.risk_score >= 0.7).length;
    return { total: events.length, regions: regionSet.size, critical };
  }, [events]);

  const refreshLabel = lastUpdated
    ? `${Math.round((Date.now() - lastUpdated.getTime()) / 1000)}s ago`
    : '—';

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#04060e]">
      <DashboardHeader />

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

          {/* Bottom stats bar */}
          <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 pointer-events-none">
            <StatChip label="ACTIVE EVENTS" value={String(stats.total)} color="#00d4ff" />
            <StatChip label="REGIONS" value={String(stats.regions)} color="#a855f7" />
            <StatChip label="CRITICAL" value={String(stats.critical)} color="#ef4444" />
            <StatChip label="TRACKING" value="LIVE" color="#22c55e" pulse />
          </div>
        </div>

        {/* Right — Split: Macro Risk + Heat Map */}
        <motion.aside
          initial={{ x: 20, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
          className="relative z-20 w-[320px] flex-shrink-0 flex flex-col border-l border-white/[0.06]"
        >
          {/* Top — Macro Risk Signal */}
          <div className="flex-1 glass-panel-flush border-b border-white/[0.06] overflow-hidden">
            <MacroRiskPanel prediction={prediction} />
          </div>

          {/* Bottom — Global Risk Heat */}
          <div className="flex-1 glass-panel-flush overflow-hidden">
            <RiskIndexPanel regions={regions} />
          </div>
        </motion.aside>
      </div>

      {/* Footer */}
      <motion.footer
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="relative z-20 h-8 flex items-center justify-between px-6 border-t border-white/[0.06] bg-[#060a18]/80 backdrop-blur-xl"
      >
        <span className="text-[10px] font-mono text-slate-700 tracking-wider">
          GEOPULSE v1.0 — CLASSIFICATION: UNCLASSIFIED
        </span>
        <div className="flex items-center gap-4">
          <span className="text-[10px] font-mono text-slate-700 tracking-wider">
            DATA REFRESH: 30s
          </span>
          <span className="text-[10px] font-mono text-slate-700 tracking-wider">
            UPDATED: {refreshLabel}
          </span>
          <span className="text-[10px] font-mono text-slate-700 tracking-wider">
            ML: {prediction.macro_risk_level.toUpperCase()}
          </span>
        </div>
      </motion.footer>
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
      style={{
        backgroundColor: 'rgba(8,10,25,0.7)',
        borderColor: `${color}20`,
      }}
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
        <span className="text-xs font-bold font-mono" style={{ color }}>
          {value}
        </span>
      </div>
    </motion.div>
  );
}
