'use client';

import { motion } from 'framer-motion';
import type { RegionGTI } from '@/hooks/useGlobalRisk';

interface RiskIndexPanelProps {
  regions: RegionGTI[];
}

function getScoreColor(score: number): string {
  if (score >= 70) return '#ef4444';
  if (score >= 40) return '#f59e0b';
  return '#3b82f6';
}

const barVariants = {
  hidden: { width: 0, opacity: 0 },
  visible: (score: number) => ({
    width: `${Math.min(score, 100)}%`,
    opacity: 1,
    transition: { duration: 1.2, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

const rowVariants = {
  hidden: { opacity: 0, x: -12 },
  visible: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { delay: i * 0.08, duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

export default function RiskIndexPanel({ regions }: RiskIndexPanelProps) {
  const globalAvg = regions.length > 0
    ? regions.reduce((s, r) => s + r.gti_score, 0) / regions.length
    : 0;
  const globalColor = getScoreColor(globalAvg);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.04]">
        <div className="flex items-center gap-2">
          <motion.div
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: '#00f2ff' }}
            animate={{ boxShadow: ['0 0 4px #00f2ff40', '0 0 12px #00f2ff80', '0 0 4px #00f2ff40'] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <h2 className="text-xs font-semibold text-slate-300 tracking-[0.15em] uppercase">
            Global Risk Heat
          </h2>
        </div>
        <motion.span
          key={globalAvg.toFixed(0)}
          initial={{ scale: 1.2, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="text-sm font-bold font-mono"
          style={{ color: globalColor, textShadow: `0 0 12px ${globalColor}50` }}
        >
          {globalAvg.toFixed(0)}
        </motion.span>
      </div>

      {/* Region bars */}
      <div className="flex-1 overflow-y-auto">
        {regions.map((region, i) => {
          const color = getScoreColor(region.gti_score);
          return (
            <motion.div
              key={region.region}
              custom={i}
              variants={rowVariants}
              initial="hidden"
              animate="visible"
              className="px-4 py-3 border-b border-white/[0.02] hover:bg-white/[0.02] transition-colors group"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <motion.div
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: color }}
                    animate={{ boxShadow: [`0 0 3px ${color}40`, `0 0 8px ${color}90`, `0 0 3px ${color}40`] }}
                    transition={{ duration: 2.5, repeat: Infinity }}
                  />
                  <span className="text-[13px] font-medium text-slate-300 group-hover:text-white transition-colors">
                    {region.region}
                  </span>
                  <span className="text-[10px] font-mono text-slate-600">
                    {region.event_count} ev
                  </span>
                </div>
                <motion.span
                  key={region.gti_score}
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="text-sm font-bold font-mono"
                  style={{ color, textShadow: `0 0 10px ${color}40` }}
                >
                  {region.gti_score.toFixed(0)}
                </motion.span>
              </div>

              {/* Glow bar */}
              <div className="h-1.5 rounded-full bg-[#00f2ff]/[0.03] overflow-hidden">
                <motion.div
                  custom={region.gti_score}
                  variants={barVariants}
                  initial="hidden"
                  animate="visible"
                  className="h-full rounded-full"
                  style={{
                    background: `linear-gradient(90deg, ${color}50, ${color})`,
                    boxShadow: `0 0 10px ${color}40, 0 0 4px ${color}60`,
                  }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Legend */}
      <div className="px-4 py-2.5 border-t border-white/[0.04]">
        <div className="flex items-center justify-between">
          {[
            { label: 'LOW', color: '#3b82f6', range: '0-39' },
            { label: 'ELEVATED', color: '#f59e0b', range: '40-69' },
            { label: 'CRITICAL', color: '#ef4444', range: '70+' },
          ].map((level) => (
            <div key={level.label} className="flex items-center gap-1">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: level.color, boxShadow: `0 0 4px ${level.color}60` }}
              />
              <span className="text-[9px] font-mono text-slate-600 tracking-wider">{level.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
