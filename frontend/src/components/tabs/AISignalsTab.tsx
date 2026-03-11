'use client';

import { useMemo, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import SignalDetailPanel from '@/components/market/SignalDetailPanel';
import type { Signal } from '@/hooks/useSignals';
import type { RegionGTI } from '@/hooks/useGlobalRisk';

type FilterDirection = 'ALL' | 'BUY' | 'SELL';

const ASSET_CLASSES = ['All', 'Commodities', 'Equities', 'Forex', 'Crypto'] as const;
const GEO_TAGS = ['military escalation', 'energy disruption', 'trade restrictions', 'sanctions', 'political instability'] as const;

interface AISignalsTabProps {
  signals: Signal[];
  regions: RegionGTI[];
}

function dirColor(dir: string): string {
  return dir === 'BUY' ? '#22c55e' : '#ef4444';
}

function StrengthBar({ bull, bear }: { bull: number; bear: number }) {
  return (
    <div className="flex items-center gap-1.5 w-full">
      <span className="text-[8px] font-mono text-slate-600 w-6 text-right">{bull}%</span>
      <div className="flex-1 h-1.5 rounded-full bg-white/[0.04] overflow-hidden flex">
        <motion.div
          className="h-full rounded-l-full"
          style={{ background: 'linear-gradient(90deg, rgba(34,197,94,0.5), rgba(34,197,94,0.9))' }}
          initial={{ width: 0 }}
          animate={{ width: `${bull}%` }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        />
        <div className="flex-1" />
        <motion.div
          className="h-full rounded-r-full"
          style={{ background: 'linear-gradient(90deg, rgba(239,68,68,0.9), rgba(239,68,68,0.5))' }}
          initial={{ width: 0 }}
          animate={{ width: `${bear}%` }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.05 }}
        />
      </div>
      <span className="text-[8px] font-mono text-slate-600 w-6">{bear}%</span>
    </div>
  );
}

export default function AISignalsTab({ signals, regions }: AISignalsTabProps) {
  const [filterDir, setFilterDir] = useState<FilterDirection>('ALL');
  const [filterAsset, setFilterAsset] = useState<string>('All');
  const [filterGeoTags, setFilterGeoTags] = useState<string[]>([]);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const globalGTI = useMemo(() => {
    if (regions.length === 0) return 0;
    return regions.reduce((s, r) => s + r.gti_score, 0) / regions.length;
  }, [regions]);

  const filtered = useMemo(() => {
    let list = [...signals];
    if (filterDir !== 'ALL') list = list.filter(s => s.direction === filterDir);
    if (filterAsset !== 'All') list = list.filter(s => s.asset_class === filterAsset.toLowerCase());
    if (filterGeoTags.length > 0) {
      list = list.filter(s =>
        filterGeoTags.some(tag => s.geo_sensitivity.includes(tag)),
      );
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(s =>
        s.symbol.toLowerCase().includes(q) ||
        s.name.toLowerCase().includes(q) ||
        s.display.toLowerCase().includes(q),
      );
    }
    return list;
  }, [signals, filterDir, filterAsset, filterGeoTags, searchQuery]);

  const selectedSignal = useMemo(
    () => signals.find(s => s.symbol === selectedSymbol) ?? null,
    [signals, selectedSymbol],
  );

  const toggleGeoTag = useCallback((tag: string) => {
    setFilterGeoTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]);
  }, []);

  const buyCount = signals.filter(s => s.direction === 'BUY').length;
  const sellCount = signals.filter(s => s.direction === 'SELL').length;
  const activeFilters = (filterDir !== 'ALL' ? 1 : 0) + (filterAsset !== 'All' ? 1 : 0) + filterGeoTags.length;

  const clearFilters = useCallback(() => {
    setFilterDir('ALL');
    setFilterAsset('All');
    setFilterGeoTags([]);
    setSearchQuery('');
  }, []);

  return (
    <div className="h-full flex overflow-hidden">
      {/* Left Sidebar — Filters */}
      <motion.aside
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="w-[240px] flex-shrink-0 border-r border-white/[0.04] flex flex-col overflow-y-auto glass-panel-flush"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/[0.04] flex items-center justify-between">
          <span className="text-[9px] font-mono text-[#00f2ff] tracking-[0.15em]">FILTERS & SEARCH</span>
          {activeFilters > 0 && (
            <button
              onClick={clearFilters}
              className="text-[8px] font-mono text-slate-500 hover:text-[#00f2ff] transition-colors"
            >
              Clear ({activeFilters})
            </button>
          )}
        </div>

        {/* Search */}
        <div className="px-4 py-3 border-b border-white/[0.04]">
          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.02] border border-white/[0.06] focus-within:border-[#00f2ff]/25 transition-colors">
            <svg viewBox="0 0 16 16" className="h-3 w-3 text-slate-600 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="1.3">
              <circle cx="7" cy="7" r="5" /><path d="M11 11l3 3" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search assets..."
              className="flex-1 bg-transparent text-[10px] text-slate-300 font-mono placeholder:text-slate-600 outline-none"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="text-slate-500 hover:text-white">
                <svg viewBox="0 0 12 12" className="h-2.5 w-2.5" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M2 2l8 8M10 2l-8 8" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Asset Class */}
        <div className="px-4 py-3 border-b border-white/[0.04]">
          <span className="text-[9px] font-mono text-slate-500 tracking-wider uppercase block mb-2.5">
            Asset Class
          </span>
          <div className="space-y-0.5">
            {ASSET_CLASSES.map(cls => {
              const active = filterAsset === cls;
              const count = cls === 'All' ? signals.length : signals.filter(s => s.asset_class === cls.toLowerCase()).length;
              return (
                <button
                  key={cls}
                  onClick={() => setFilterAsset(cls)}
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-[11px] font-mono transition-all ${
                    active
                      ? 'bg-[#00f2ff]/8 text-[#00f2ff] border border-[#00f2ff]/15 shadow-[0_0_8px_rgba(0,242,255,0.06)]'
                      : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.02] border border-transparent'
                  }`}
                >
                  {cls}
                  <span className="text-[8px] text-slate-600">{count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Direction */}
        <div className="px-4 py-3 border-b border-white/[0.04]">
          <span className="text-[9px] font-mono text-slate-500 tracking-wider uppercase block mb-2.5">
            Direction
          </span>
          <div className="space-y-0.5">
            {[
              { id: 'ALL' as FilterDirection, label: 'All Signals', count: signals.length },
              { id: 'BUY' as FilterDirection, label: 'BUY / Long', count: buyCount },
              { id: 'SELL' as FilterDirection, label: 'SELL / Short', count: sellCount },
            ].map(d => {
              const active = filterDir === d.id;
              const color = d.id === 'BUY' ? '#22c55e' : d.id === 'SELL' ? '#ef4444' : '#00f2ff';
              return (
                <button
                  key={d.id}
                  onClick={() => setFilterDir(d.id)}
                  className={`w-full flex items-center justify-between px-3 py-1.5 rounded-lg text-[11px] font-mono transition-all ${
                    active ? 'border' : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.02] border border-transparent'
                  }`}
                  style={active ? { borderColor: `${color}25`, backgroundColor: `${color}08`, color, boxShadow: `0 0 8px ${color}08` } : undefined}
                >
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full transition-colors" style={{ backgroundColor: active ? color : '#475569' }} />
                    {d.label}
                  </span>
                  <span className="text-[9px] text-slate-600">{d.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Geo Sensitivity */}
        <div className="px-4 py-3">
          <span className="text-[9px] font-mono text-slate-500 tracking-wider uppercase block mb-2.5">
            Geo Sensitivity
          </span>
          <div className="flex flex-wrap gap-1.5">
            {GEO_TAGS.map(tag => {
              const active = filterGeoTags.includes(tag);
              return (
                <button
                  key={tag}
                  onClick={() => toggleGeoTag(tag)}
                  className={`px-2 py-1 rounded text-[9px] font-mono transition-all ${
                    active
                      ? 'bg-[#00f2ff]/10 text-[#00f2ff] border border-[#00f2ff]/20 shadow-[0_0_6px_rgba(0,242,255,0.08)]'
                      : 'text-slate-600 border border-white/[0.06] hover:border-white/[0.12] hover:text-slate-400'
                  }`}
                >
                  {tag}
                </button>
              );
            })}
          </div>
        </div>
      </motion.aside>

      {/* Middle — Signal Cards */}
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        {/* Summary bar */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/[0.04]">
          <div className="flex items-center gap-4">
            <span className="text-[10px] font-mono text-slate-400 tracking-wider font-medium">
              {filtered.length} <span className="text-slate-600">SIGNALS</span>
            </span>
            <div className="h-3 w-px bg-white/[0.06]" />
            <span className="text-[9px] font-mono text-slate-600">
              GTI: <span className="text-[#00f2ff] font-bold" style={{ textShadow: '0 0 6px rgba(0,242,255,0.3)' }}>{globalGTI.toFixed(1)}</span>
            </span>
            <div className="h-3 w-px bg-white/[0.06]" />
            <span className="text-[9px] font-mono text-green-400/80">
              <span className="text-green-400 font-bold">{buyCount}</span> BUY
            </span>
            <span className="text-[9px] font-mono text-red-400/80">
              <span className="text-red-400 font-bold">{sellCount}</span> SELL
            </span>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative h-2 w-2">
              <motion.span
                className="absolute inset-0 rounded-full bg-green-400"
                animate={{ scale: [1, 2, 1], opacity: [0.5, 0, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
              <span className="relative block h-2 w-2 rounded-full bg-green-400" style={{ boxShadow: '0 0 6px rgba(34,197,94,0.5)' }} />
            </div>
            <span className="text-[9px] font-mono text-green-400 tracking-wider font-bold">LIVE</span>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {signals.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 gap-3">
              <div className="h-10 w-10 rounded-full border border-[#00f2ff]/15 flex items-center justify-center">
                <div className="h-4 w-4 rounded-full border-2 border-transparent border-t-[#00f2ff] animate-spin" />
              </div>
              <span className="text-sm font-mono text-slate-600">Generating signals — waiting for market data...</span>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex items-center justify-center h-48 text-slate-600 text-sm font-mono">
              No signals match current filters
            </div>
          ) : (
            <AnimatePresence mode="popLayout">
              {filtered.map((signal, i) => {
                const color = dirColor(signal.direction);
                const isActive = signal.symbol === selectedSymbol;
                return (
                  <motion.button
                    key={signal.symbol}
                    layout
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.25, delay: i * 0.02 }}
                    onClick={() => setSelectedSymbol(signal.symbol)}
                    className={`w-full text-left px-4 py-3.5 border-b border-white/[0.03] transition-all ${
                      isActive
                        ? 'border-l-2 bg-gradient-to-r from-white/[0.04] to-transparent'
                        : 'hover:bg-white/[0.02] border-l-2 border-l-transparent'
                    }`}
                    style={isActive ? { borderLeftColor: color, boxShadow: `inset 4px 0 12px ${color}10` } : undefined}
                  >
                    {/* Row 1: Symbol + Direction + Confidence */}
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[14px] font-bold text-white">{signal.display}</span>
                        <span
                          className="text-[8px] font-bold px-1.5 py-0.5 rounded"
                          style={{ color, backgroundColor: `${color}12`, border: `1px solid ${color}25`, boxShadow: `0 0 6px ${color}10` }}
                        >
                          {signal.direction}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="text-[14px] font-bold font-mono tabular-nums" style={{ color, textShadow: `0 0 8px ${color}30` }}>{signal.confidence}%</span>
                        <span className="text-[8px] text-slate-600 block font-mono">confidence</span>
                      </div>
                    </div>

                    {/* Row 2: Name + Price */}
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[10px] text-slate-500">{signal.name}</span>
                      <span className="text-[10px] font-mono tabular-nums" style={{ color: signal.change_pct >= 0 ? '#22c55e' : '#ef4444' }}>
                        {signal.change_pct >= 0 ? '+' : ''}{signal.change_pct}%
                      </span>
                    </div>

                    {/* Row 3: Bull/Bear bars */}
                    <div className="mb-2.5">
                      <div className="flex items-center justify-between text-[7px] font-mono text-slate-600 mb-0.5 tracking-wider">
                        <span>BULL</span>
                        <span>BEAR</span>
                      </div>
                      <StrengthBar bull={signal.bull_strength} bear={signal.bear_strength} />
                    </div>

                    {/* Row 4: Tags */}
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[8px] font-mono px-1.5 py-0.5 rounded bg-white/[0.04] text-slate-500 border border-white/[0.04]">
                        {signal.volatility.includes('HIGH') ? '⚡ HIGH VOL' : signal.volatility.includes('LOW') ? '◆ LOW VOL' : '● MED VOL'}
                      </span>
                      <span className="text-[8px] font-mono px-1.5 py-0.5 rounded bg-white/[0.03] text-slate-500">{signal.timeframe}</span>
                      <span className="text-[8px] font-mono px-1.5 py-0.5 rounded text-[#00f2ff]/60 bg-[#00f2ff]/5 border border-[#00f2ff]/10">
                        R:R {signal.trade_setup?.risk_reward ?? '—'}
                      </span>
                    </div>

                    {/* Row 5: Trigger */}
                    {signal.triggering_event && (
                      <div className="mt-2 flex items-center gap-1.5 px-2 py-1 rounded bg-red-500/[0.04] border border-red-500/[0.08]">
                        <span className="text-red-400 text-[8px]">⚡</span>
                        <span className="text-[9px] text-slate-400 truncate">
                          {signal.triggering_event.type_label} — {signal.triggering_event.title}
                        </span>
                      </div>
                    )}
                  </motion.button>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Right — Detail Panel */}
      <AnimatePresence mode="wait">
        {selectedSignal ? (
          <motion.aside
            key={selectedSignal.symbol}
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 20, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="w-[480px] flex-shrink-0 border-l border-white/[0.04] overflow-hidden glass-panel-flush"
          >
            <SignalDetailPanel signal={selectedSignal} />
          </motion.aside>
        ) : (
          <motion.aside
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="w-[480px] flex-shrink-0 border-l border-white/[0.04] flex items-center justify-center glass-panel-flush"
          >
            <div className="flex flex-col items-center gap-4">
              <div className="relative h-16 w-16">
                <motion.div
                  className="absolute inset-0 rounded-full border border-[#00f2ff]/10"
                  animate={{ scale: [1, 1.3, 1], opacity: [0.3, 0, 0.3] }}
                  transition={{ duration: 3, repeat: Infinity }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <svg viewBox="0 0 24 24" className="h-6 w-6 text-slate-600" fill="none" stroke="currentColor" strokeWidth="1">
                    <circle cx="12" cy="12" r="10" /><path d="M8 12h8M12 8v8" />
                  </svg>
                </div>
              </div>
              <div className="text-center">
                <span className="text-[11px] font-mono text-slate-500 tracking-wider block">
                  Select a signal to view details
                </span>
                <span className="text-[9px] font-mono text-slate-700 tracking-wider block mt-1">
                  Trade setup • AI reasoning • Timeline • Reliability
                </span>
              </div>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </div>
  );
}
