'use client';

import { motion } from 'framer-motion';

interface SectorExposureProps {
  sectors: Record<string, number>;
}

const SECTOR_COLORS: Record<string, string> = {
  Energy: '#ef4444',
  Defense: '#f59e0b',
  Technology: '#3b82f6',
  'Safe Haven': '#22c55e',
  Equities: '#a855f7',
  Commodities: '#f97316',
  Forex: '#06b6d4',
  Crypto: '#8b5cf6',
  Industrials: '#64748b',
  Utilities: '#14b8a6',
};

export default function SectorExposure({ sectors }: SectorExposureProps) {
  const sorted = Object.entries(sectors)
    .filter(([, v]) => v !== 0)
    .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));

  if (sorted.length === 0) return null;

  return (
    <div className="px-4 py-3">
      <span className="text-[9px] font-mono text-slate-500 tracking-wider uppercase block mb-2">
        Sector Exposure
      </span>
      <div className="space-y-2">
        {sorted.map(([sector, value]) => {
          const color = SECTOR_COLORS[sector] || '#64748b';
          const width = Math.abs(value);
          return (
            <div key={sector}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-[10px] text-slate-400">{sector}</span>
                <span
                  className="text-[10px] font-bold font-mono"
                  style={{ color: value >= 0 ? '#22c55e' : '#ef4444' }}
                >
                  {value >= 0 ? '+' : ''}{value}%
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/[0.04] overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${width}%` }}
                  transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                  style={{
                    background: `linear-gradient(90deg, ${color}60, ${color})`,
                    boxShadow: `0 0 6px ${color}30`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
