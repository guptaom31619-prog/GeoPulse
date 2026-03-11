'use client';

import { useMemo, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SignalCard from '@/components/market/SignalCard';
import type { Signal } from '@/hooks/useSignals';
import type { RegionGTI } from '@/hooks/useGlobalRisk';

type FilterDirection = 'ALL' | 'BUY' | 'SELL';
type SortMode = 'confidence' | 'change' | 'name';

interface AISignalsTabProps {
  signals: Signal[];
  regions: RegionGTI[];
}

export default function AISignalsTab({ signals, regions }: AISignalsTabProps) {
  const [filterDir, setFilterDir] = useState<FilterDirection>('ALL');
  const [sortMode, setSortMode] = useState<SortMode>('confidence');

  const globalGTI = useMemo(() => {
    if (regions.length === 0) return 0;
    return regions.reduce((s, r) => s + r.gti_score, 0) / regions.length;
  }, [regions]);

  const filtered = useMemo(() => {
    let list = [...signals];
    if (filterDir !== 'ALL') list = list.filter(s => s.direction === filterDir);
    switch (sortMode) {
      case 'confidence': list.sort((a, b) => b.confidence - a.confidence); break;
      case 'change': list.sort((a, b) => Math.abs(b.change_pct) - Math.abs(a.change_pct)); break;
      case 'name': list.sort((a, b) => a.display.localeCompare(b.display)); break;
    }
    return list;
  }, [signals, filterDir, sortMode]);

  const buyCount = signals.filter(s => s.direction === 'BUY').length;
  const sellCount = signals.filter(s => s.direction === 'SELL').length;

  const handleFilterClick = useCallback((dir: FilterDirection) => setFilterDir(dir), []);

  return (
    <div className="h-full overflow-y-auto p-6">
      {/* Summary cards with stagger */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Signals', value: String(signals.length), color: '#00f2ff' },
          { label: 'BUY Signals', value: String(buyCount), color: '#22c55e' },
          { label: 'SELL Signals', value: String(sellCount), color: '#ef4444' },
          { label: 'Global GTI', value: globalGTI.toFixed(1), color: globalGTI >= 60 ? '#ef4444' : '#f59e0b' },
        ].map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.08 }}
            className="rounded-xl p-4 border"
            style={{
              background: `linear-gradient(135deg, ${card.color}08, ${card.color}03)`,
              borderColor: `${card.color}20`,
            }}
          >
            <span className="text-[9px] font-mono text-slate-500 tracking-wider uppercase block mb-1">{card.label}</span>
            <span className="text-2xl font-bold font-mono tabular-nums" style={{ color: card.color, textShadow: `0 0 20px ${card.color}40` }}>
              {card.value}
            </span>
          </motion.div>
        ))}
      </div>

      {/* Filters + Sort */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {(['ALL', 'BUY', 'SELL'] as FilterDirection[]).map(dir => {
            const active = filterDir === dir;
            const color = dir === 'BUY' ? '#22c55e' : dir === 'SELL' ? '#ef4444' : '#00f2ff';
            return (
              <button
                key={dir}
                onClick={() => handleFilterClick(dir)}
                className={`px-3 py-1 rounded-lg text-[10px] font-mono tracking-wider border transition-all ${
                  active
                    ? 'text-white'
                    : 'text-slate-600 border-transparent hover:text-slate-400'
                }`}
                style={active ? { borderColor: `${color}30`, backgroundColor: `${color}10`, color } : undefined}
              >
                {dir}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-mono text-slate-600 tracking-wider">SORT</span>
          {(['confidence', 'change', 'name'] as SortMode[]).map(mode => (
            <button
              key={mode}
              onClick={() => setSortMode(mode)}
              className={`px-2 py-0.5 rounded text-[9px] font-mono tracking-wider transition-all ${
                sortMode === mode
                  ? 'text-[#00f2ff] bg-[#00f2ff]/8 border border-[#00f2ff]/15'
                  : 'text-slate-600 hover:text-slate-400 border border-transparent'
              }`}
            >
              {mode.toUpperCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Signal grid with stagger */}
      <AnimatePresence mode="popLayout">
        <motion.div layout className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((signal, i) => (
            <motion.div
              key={signal.symbol}
              layout
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.3, delay: i * 0.03 }}
            >
              <SignalCard signal={signal} index={i} />
            </motion.div>
          ))}
        </motion.div>
      </AnimatePresence>

      {filtered.length === 0 && signals.length > 0 && (
        <div className="flex items-center justify-center h-48 text-slate-600 text-sm font-mono">
          No {filterDir} signals found
        </div>
      )}

      {signals.length === 0 && (
        <div className="flex flex-col items-center justify-center h-64 gap-3">
          <motion.div
            className="h-10 w-10 rounded-full border border-[#00f2ff]/15 flex items-center justify-center"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
          >
            <div className="h-4 w-4 rounded-full border-2 border-transparent border-t-[#00f2ff] animate-spin" />
          </motion.div>
          <span className="text-sm font-mono text-slate-600">Generating signals — waiting for market data...</span>
        </div>
      )}
    </div>
  );
}
