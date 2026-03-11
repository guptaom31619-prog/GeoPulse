'use client';

import { useMemo, useState, useCallback } from 'react';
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

const REGION_SIGNAL_ASSETS: Record<string, string[]> = {
  'Middle East':   ['CL=F', 'GC=F', 'NG=F'],
  'East Asia':     ['^GSPC', 'BTC-USD', 'ETH-USD'],
  'South Asia':    ['GC=F', 'CL=F', '^GSPC'],
  'Southeast Asia': ['^GSPC', 'ETH-USD'],
  'Europe':        ['EURUSD=X', '^GSPC', 'NG=F', 'GBPUSD=X'],
  'North America': ['^GSPC', '^DJI', 'BTC-USD'],
  'South America': ['CL=F', 'GC=F'],
  'Africa':        ['CL=F', 'GC=F'],
  'Central Asia':  ['NG=F', 'CL=F'],
  'Oceania':       ['^GSPC', 'GC=F'],
};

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
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedRegion, setSelectedRegion] = useState<string | null>(null);

  const stats = useMemo(() => {
    const regionSet = new Set(events.map((e) => e.region).filter(Boolean));
    const critical = events.filter((e) => e.risk_score >= 0.7).length;
    return { total: events.length, regions: regionSet.size, critical };
  }, [events]);

  const handleCountryClick = useCallback((country: string, region: string) => {
    setSelectedCountry(country);
    setSelectedRegion(region);
  }, []);

  const closeCountryPanel = useCallback(() => {
    setSelectedCountry(null);
    setSelectedRegion(null);
  }, []);

  const regionSignals = useMemo(() => {
    if (!selectedRegion) return [];
    const assetSyms = REGION_SIGNAL_ASSETS[selectedRegion];
    if (!assetSyms) return signals.slice(0, 3);
    return signals.filter(s => assetSyms.includes(s.symbol));
  }, [selectedRegion, signals]);

  const regionGTI = useMemo(() => {
    if (!selectedRegion) return 0;
    const r = regions.find(r => r.region === selectedRegion);
    return r?.gti_score ?? 0;
  }, [selectedRegion, regions]);

  const countryPanelOpen = selectedCountry !== null;

  return (
    <div className="h-full flex overflow-hidden relative">
      {/* Left — Live Events */}
      <motion.aside
        initial={{ x: -20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-20 w-[340px] flex-shrink-0 glass-panel-flush border-r border-white/[0.04]"
      >
        <LiveEventsFeed events={events} isLoading={isLoading} />
      </motion.aside>

      {/* Center — Globe */}
      <div className="flex-1 relative overflow-hidden bg-[#03070f]">
        <GlobeVisualization
          events={events}
          regions={regions}
          onCountryClick={handleCountryClick}
        />

        {/* Floating badges */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#030810]/90 border border-green-500/15 backdrop-blur-md">
            <div className="relative h-2 w-2">
              <motion.span
                className="absolute inset-0 rounded-full bg-green-400"
                animate={{ scale: [1, 2.5, 1], opacity: [0.6, 0, 0.6] }}
                transition={{ duration: 2, repeat: Infinity }}
              />
              <span className="relative block h-2 w-2 rounded-full bg-green-400" style={{ boxShadow: '0 0 8px rgba(34,197,94,0.6)' }} />
            </div>
            <span className="text-[10px] font-mono text-green-400 tracking-wider font-bold">LIVE</span>
            <span className="text-[9px] font-mono text-slate-600">·</span>
            <span className="text-[9px] font-mono text-slate-400">{stats.regions} regions</span>
          </div>
          {regions.length > 0 && (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#030810]/90 border border-[#00f2ff]/12 backdrop-blur-md">
              <span className="text-[9px] font-mono text-slate-500 tracking-wider">Global GTI</span>
              <span
                className="text-sm font-bold font-mono text-[#00f2ff] tabular-nums"
                style={{ textShadow: '0 0 10px rgba(0,242,255,0.4)' }}
              >
                {(regions.reduce((s, r) => s + r.gti_score, 0) / regions.length).toFixed(1)}
              </span>
            </div>
          )}
        </div>

        {/* Arc legend */}
        {!countryPanelOpen && (
          <div className="absolute top-4 right-4 z-20">
            <div className="px-3 py-2 rounded-lg bg-[#03070f]/85 border border-white/[0.04] backdrop-blur-md">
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
        )}

        {/* Risk Level Legend */}
        <div className="absolute bottom-5 left-5 z-20">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="px-3 py-2.5 rounded-lg bg-[#03070f]/80 border border-white/[0.06] backdrop-blur-md"
          >
            <div className="text-[8px] font-mono text-slate-500 tracking-wider uppercase mb-2">Risk Level</div>
            {[
              { label: 'CRITICAL ≥75', color: 'rgba(220,38,38,0.92)' },
              { label: 'HIGH ≥55', color: 'rgba(234,88,12,0.75)' },
              { label: 'MEDIUM ≥35', color: 'rgba(234,179,8,0.55)' },
              { label: 'LOW <35', color: 'rgba(16,185,129,0.50)' },
            ].map(l => (
              <div key={l.label} className="flex items-center gap-2 py-0.5">
                <span className="h-2.5 w-4 rounded-sm" style={{ backgroundColor: l.color }} />
                <span className="text-[8px] font-mono text-slate-600">{l.label}</span>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Bottom stats */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-3 pointer-events-none">
          {[
            { label: 'ACTIVE EVENTS', value: String(stats.total), color: '#00f2ff', delay: 0.3 },
            { label: 'REGIONS', value: String(stats.regions), color: '#a855f7', delay: 0.4 },
            { label: 'CRITICAL', value: String(stats.critical), color: '#ef4444', delay: 0.5 },
            { label: 'TRACKING', value: 'LIVE', color: '#22c55e', delay: 0.6, pulse: true },
          ].map(chip => (
            <StatChip key={chip.label} {...chip} />
          ))}
        </div>

        {!countryPanelOpen && (
          <div className="absolute bottom-16 left-1/2 -translate-x-1/2 z-10">
            <span className="text-[10px] font-mono text-slate-600 tracking-wider">
              Click any country to view market impact
            </span>
          </div>
        )}
      </div>

      {/* Right panel — context-sensitive */}
      <AnimatePresence mode="wait">
        {countryPanelOpen ? (
          <motion.aside
            key="country-panel"
            initial={{ x: 30, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 30, opacity: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative z-20 w-[320px] flex-shrink-0 flex flex-col border-l border-white/[0.04]"
          >
            {/* Country header + close */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.04]">
              <div className="flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-[#00f2ff]" style={{ boxShadow: '0 0 8px rgba(0,242,255,0.5)' }} />
                <span className="text-[10px] font-mono text-[#00f2ff] tracking-[0.15em] font-bold">
                  {selectedCountry?.toUpperCase()} SIGNALS
                </span>
              </div>
              <button
                onClick={closeCountryPanel}
                className="h-6 w-6 rounded-md border border-white/[0.06] flex items-center justify-center text-slate-500 hover:text-white hover:border-[#00f2ff]/20 hover:bg-[#00f2ff]/5 transition-all"
              >
                <svg viewBox="0 0 14 14" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.5">
                  <path d="M3 3l8 8M11 3l-8 8" />
                </svg>
              </button>
            </div>

            {/* Region-filtered signals */}
            <div className="flex-1 overflow-hidden">
              <SignalsSidebar
                signals={regionSignals.length > 0 ? regionSignals : signals}
                region={selectedRegion ?? undefined}
                country={selectedCountry ?? undefined}
                regionGTI={regionGTI}
              />
            </div>
          </motion.aside>
        ) : (
          <motion.aside
            key="default-panel"
            initial={{ x: 20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: 20, opacity: 0 }}
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
            className="relative z-20 w-[320px] flex-shrink-0 flex flex-col border-l border-white/[0.04]"
          >
            <div className="flex border-b border-white/[0.04]">
              {['RISK INDEX', 'SIGNALS'].map((label, i) => {
                const active = i === 0 ? !showSignals : showSignals;
                return (
                  <button
                    key={label}
                    onClick={() => setShowSignals(i === 1)}
                    className={`relative flex-1 py-2 text-[10px] font-mono tracking-wider transition-colors ${
                      active ? 'text-[#00f2ff]' : 'text-slate-600 hover:text-slate-400'
                    }`}
                  >
                    {active && (
                      <motion.div
                        layoutId="rightPanelTab"
                        className="absolute inset-x-0 bottom-0 h-[1px] bg-[#00f2ff]/40"
                        transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      />
                    )}
                    {label}
                    {label === 'SIGNALS' && signals.length > 0 && (
                      <span className="ml-1 px-1 text-[8px] bg-[#00f2ff]/15 rounded">{signals.length}</span>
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
                  <div className="flex-1 glass-panel-flush border-b border-white/[0.04] overflow-hidden">
                    <MacroRiskPanel prediction={prediction} />
                  </div>
                  <div className="flex-1 glass-panel-flush overflow-hidden">
                    <RiskIndexPanel regions={regions} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.aside>
        )}
      </AnimatePresence>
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
      className="flex items-center gap-2 px-3 py-1.5 rounded-full border backdrop-blur-md pointer-events-auto"
      style={{ backgroundColor: 'rgba(3,8,16,0.85)', borderColor: `${color}18`, boxShadow: `0 0 15px ${color}08` }}
    >
      <div className="relative flex items-center justify-center h-2 w-2">
        {pulse && (
          <motion.span
            className="absolute inset-0 rounded-full"
            style={{ backgroundColor: color }}
            animate={{ scale: [1, 2.5, 1], opacity: [0.6, 0, 0.6] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
        )}
        <span
          className="relative block h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}` }}
        />
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-[9px] font-mono text-slate-500 tracking-wider">{label}</span>
        <span className="text-xs font-bold font-mono tabular-nums" style={{ color, textShadow: `0 0 6px ${color}40` }}>{value}</span>
      </div>
    </motion.div>
  );
}
