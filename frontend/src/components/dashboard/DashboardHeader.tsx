'use client';

import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

type TabId = 'earth-pulse' | 'geo-map' | 'ai-signals';

interface DashboardHeaderProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  globalGTI: number;
  feedCount: number;
  onToggleFilters: () => void;
  filtersOpen: boolean;
  activeFilterCount?: number;
}

const TABS: { id: TabId; label: string }[] = [
  { id: 'earth-pulse', label: 'EARTH PULSE' },
  { id: 'geo-map',     label: 'GEO MAP' },
  { id: 'ai-signals',  label: 'AI SIGNALS' },
];

const TAB_ICONS: Record<TabId, JSX.Element> = {
  'earth-pulse': (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.4">
      <circle cx="8" cy="8" r="6.5" /><ellipse cx="8" cy="8" rx="6.5" ry="3" />
      <line x1="8" y1="1.5" x2="8" y2="14.5" />
    </svg>
  ),
  'geo-map': (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.4">
      <rect x="2" y="2" width="12" height="12" rx="1.5" />
      <path d="M6 2v12M10 2v12M2 6h12M2 10h12" opacity="0.5" />
    </svg>
  ),
  'ai-signals': (
    <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M8 2v3M8 11v3M2 8h3M11 8h3" />
      <circle cx="8" cy="8" r="2" /><circle cx="8" cy="8" r="5" opacity="0.4" />
    </svg>
  ),
};

function gtiLevel(score: number): { label: string; color: string } {
  if (score >= 70) return { label: 'CRITICAL', color: '#ef4444' };
  if (score >= 40) return { label: 'ELEVATED', color: '#f59e0b' };
  return { label: 'LOW', color: '#3b82f6' };
}

export default function DashboardHeader({
  activeTab,
  onTabChange,
  globalGTI,
  feedCount,
  onToggleFilters,
  filtersOpen,
  activeFilterCount = 0,
}: DashboardHeaderProps) {
  const [time, setTime] = useState('');
  const { label: gtiLabel, color: gtiColor } = gtiLevel(globalGTI);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString('en-US', {
          hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit',
          timeZone: 'UTC',
        }) + ' UTC',
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="relative z-30 flex items-center justify-between px-5 h-14 border-b border-white/[0.04] bg-[#03070f]/90 backdrop-blur-xl">
      {/* Left — logo + GTI */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="relative flex items-center justify-center h-7 w-7">
            <motion.div
              className="absolute inset-0 rounded-full bg-[#00f2ff]/10"
              animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
              transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
            />
            <svg viewBox="0 0 24 24" className="relative h-4 w-4 text-[#00f2ff]" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10" />
              <ellipse cx="12" cy="12" rx="10" ry="4" />
              <line x1="12" y1="2" x2="12" y2="22" />
            </svg>
          </div>
          <h1 className="text-base font-bold tracking-tight text-white text-glow-blue">
            GeoPulse<span className="text-[8px] font-mono text-[#00f2ff]/30 ml-1 tracking-wider">v2.1</span>
          </h1>
        </div>

        <div className="flex items-center gap-2 pl-3 border-l border-white/[0.06]">
          <span className="text-[9px] font-mono text-slate-600 tracking-wider">GTI</span>
          <span className="text-lg font-bold font-mono" style={{ color: gtiColor, textShadow: `0 0 12px ${gtiColor}40` }}>
            {globalGTI.toFixed(1)}
          </span>
          <span
            className="text-[8px] font-bold px-1.5 py-0.5 rounded tracking-wider"
            style={{ color: gtiColor, backgroundColor: `${gtiColor}15`, border: `1px solid ${gtiColor}30` }}
          >
            {gtiLabel}
          </span>
        </div>

        <button
          onClick={onToggleFilters}
          className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[10px] font-mono tracking-wider transition-all ${
            filtersOpen
              ? 'border-[#00f2ff]/25 text-[#00f2ff] bg-[#00f2ff]/5'
              : 'border-white/[0.08] text-slate-500 hover:border-[#00f2ff]/25 hover:text-[#00f2ff]'
          }`}
        >
          <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.3">
            <path d="M2 4h12M4 8h8M6 12h4" />
          </svg>
          FILTERS
          {activeFilterCount > 0 && (
            <span className="ml-1 px-1 py-0 text-[8px] bg-[#00f2ff]/15 text-[#00f2ff] rounded">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Center — tabs */}
      <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1 p-1 rounded-xl bg-white/[0.02] border border-white/[0.04]">
        {TABS.map(tab => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`relative flex items-center gap-1.5 px-4 py-2 rounded-lg text-[10px] font-mono tracking-wider transition-colors ${
                isActive ? 'text-white' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTabBg"
                  className="absolute inset-0 rounded-lg bg-white/[0.06] border border-[#00f2ff]/15"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                <span className={isActive ? 'text-[#00f2ff]' : 'text-slate-600'}>{TAB_ICONS[tab.id]}</span>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Right — live status + clock */}
      <div className="flex items-center gap-4">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-lg border border-white/[0.06] bg-white/[0.02]">
          <motion.div
            className="h-1.5 w-1.5 rounded-full bg-green-400"
            animate={{ boxShadow: ['0 0 4px rgba(34,197,94,0.4)', '0 0 10px rgba(34,197,94,0.8)', '0 0 4px rgba(34,197,94,0.4)'] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <span className="text-[10px] text-green-400 font-mono tracking-wider">LIVE</span>
          <span className="text-[9px] text-slate-600 font-mono">·</span>
          <span className="text-[9px] text-slate-500 font-mono">{feedCount} feeds</span>
        </div>
        <span className="text-[10px] text-slate-500 font-mono tracking-wider tabular-nums">{time}</span>
      </div>
    </header>
  );
}
