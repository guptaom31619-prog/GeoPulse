'use client';

import { useMemo } from 'react';
import { motion } from 'framer-motion';
import SignalCard from '@/components/market/SignalCard';
import type { Signal } from '@/hooks/useSignals';
import type { RegionGTI } from '@/hooks/useGlobalRisk';

interface AISignalsTabProps {
  signals: Signal[];
  regions: RegionGTI[];
}

export default function AISignalsTab({ signals, regions }: AISignalsTabProps) {
  const globalGTI = useMemo(() => {
    if (regions.length === 0) return 0;
    return regions.reduce((s, r) => s + r.gti_score, 0) / regions.length;
  }, [regions]);

  const buySignals = signals.filter(s => s.direction === 'BUY');
  const sellSignals = signals.filter(s => s.direction === 'SELL');

  return (
    <div className="flex-1 overflow-y-auto p-6">
      {/* Top summary */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <SummaryCard label="Total Signals" value={String(signals.length)} color="#00d4ff" />
        <SummaryCard label="BUY Signals" value={String(buySignals.length)} color="#22c55e" />
        <SummaryCard label="SELL Signals" value={String(sellSignals.length)} color="#ef4444" />
        <SummaryCard label="Global GTI" value={globalGTI.toFixed(1)} color={globalGTI >= 60 ? '#ef4444' : '#f59e0b'} />
      </div>

      {/* Signal grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
        {signals.map((signal, i) => (
          <SignalCard key={signal.symbol} signal={signal} index={i} />
        ))}
      </div>

      {signals.length === 0 && (
        <div className="flex items-center justify-center h-64 text-slate-600 text-sm font-mono">
          Generating signals — waiting for market data...
        </div>
      )}
    </div>
  );
}

function SummaryCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl p-4 border"
      style={{
        background: `linear-gradient(135deg, ${color}08, ${color}03)`,
        borderColor: `${color}20`,
      }}
    >
      <span className="text-[9px] font-mono text-slate-500 tracking-wider uppercase block mb-1">{label}</span>
      <span className="text-2xl font-bold font-mono" style={{ color, textShadow: `0 0 20px ${color}40` }}>
        {value}
      </span>
    </motion.div>
  );
}
