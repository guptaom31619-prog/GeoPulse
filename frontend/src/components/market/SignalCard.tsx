'use client';

import { motion } from 'framer-motion';
import type { Signal } from '@/hooks/useSignals';

interface SignalCardProps {
  signal: Signal;
  index: number;
}

function dirColor(dir: string): string {
  return dir === 'BUY' ? '#22c55e' : '#ef4444';
}

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

export default function SignalCard({ signal, index }: SignalCardProps) {
  const color = dirColor(signal.direction);

  return (
    <motion.div
      custom={index}
      variants={cardVariants}
      initial="hidden"
      animate="visible"
      className="rounded-xl p-4 border relative overflow-hidden"
      style={{
        background: `linear-gradient(135deg, ${color}06, ${color}02)`,
        borderColor: `${color}20`,
      }}
    >
      <div className="absolute top-0 left-0 right-0 h-px data-flow" />
      {/* Header row */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-base font-bold text-white">{signal.display}</span>
          <span
            className="text-[9px] font-bold px-1.5 py-0.5 rounded"
            style={{ color, backgroundColor: `${color}15`, border: `1px solid ${color}30` }}
          >
            {signal.direction}
          </span>
        </div>
        <div className="text-right">
          <span className="text-lg font-bold font-mono text-white block">${signal.price.toLocaleString()}</span>
          <span className="text-[10px] font-mono" style={{ color }}>
            {signal.change_pct >= 0 ? '+' : ''}{signal.change_pct}%
          </span>
        </div>
      </div>

      {/* Asset class */}
      <div className="text-[10px] font-mono text-slate-500 mb-3">
        {signal.asset_class} / Global
      </div>

      {/* Confidence bar */}
      <div className="mb-3">
        <div className="flex justify-between text-[9px] font-mono text-slate-500 mb-1">
          <span>Confidence {signal.confidence}%</span>
          <span>Uncertainty {signal.uncertainty}%</span>
        </div>
        <div className="h-2 rounded-full bg-white/[0.04] overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${signal.confidence}%` }}
            transition={{ duration: 1, delay: index * 0.1 }}
            style={{
              background: `linear-gradient(90deg, ${color}60, ${color})`,
              boxShadow: `0 0 10px ${color}40`,
            }}
          />
        </div>
      </div>

      {/* AI Analysis */}
      <div className="mb-3">
        <span className="text-[9px] font-mono text-[#00f2ff] tracking-wider uppercase block mb-1">
          AI Analysis
        </span>
        <p className="text-[11px] text-slate-300 leading-relaxed">{signal.analysis}</p>
      </div>

      {/* Risk Factors */}
      <div>
        <span className="text-[9px] font-mono text-amber-400 tracking-wider uppercase block mb-1">
          Risk Factors
        </span>
        {signal.risk_factors.map((f, i) => (
          <div key={i} className="flex items-center gap-1.5 text-[10px] text-slate-400 py-0.5">
            <span className="text-amber-500">→</span> {f}
          </div>
        ))}
      </div>
    </motion.div>
  );
}
