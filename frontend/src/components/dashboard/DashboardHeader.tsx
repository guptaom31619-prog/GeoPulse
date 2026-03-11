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
    <header className="relative z-30 flex items-center justify-between px-5 h-14 border-b border-white/[0.04] bg-[#030810]/95 backdrop-blur-xl glow-border-bottom">
      {/* Left — logo + GTI */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="relative flex items-center justify-center h-8 w-8">
            <motion.div
              className="absolute inset-0 rounded-full"
              style={{ background: 'radial-gradient(circle, rgba(0,242,255,0.15), transparent 70%)' }}
              animate={{ scale: [1, 1.3, 1], opacity: [0.4, 0.8, 0.4] }}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
            />
            <svg viewBox="0 0 24 24" className="relative h-4.5 w-4.5 text-[#00f2ff] drop-shadow-[0_0_6px_rgba(0,242,255,0.5)]" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10" />
              <ellipse cx="12" cy="12" rx="10" ry="4" />
              <line x1="12" y1="2" x2="12" y2="22" />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-bold tracking-tight text-white text-glow-blue leading-none">
              GeoPulse
            </h1>
            <span className="text-[7px] font-mono text-[#00f2ff]/40 tracking-[0.2em]">TRADER v2.1</span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 pl-4 border-l border-white/[0.06]">
          <div className="flex flex-col items-center">
            <span className="text-[7px] font-mono text-slate-600 tracking-[0.15em] leading-none mb-0.5">GLOBAL TENSION INDEX</span>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-slate-500">GTI</span>
              <span
                className="text-xl font-black font-mono tabular-nums"
                style={{ color: gtiColor, textShadow: `0 0 18px ${gtiColor}50, 0 0 40px ${gtiColor}20` }}
              >
                {globalGTI.toFixed(1)}
              </span>
              <span
                className="text-[8px] font-bold px-1.5 py-0.5 rounded tracking-wider"
                style={{ color: gtiColor, backgroundColor: `${gtiColor}15`, border: `1px solid ${gtiColor}30`, boxShadow: `0 0 8px ${gtiColor}15` }}
              >
                {gtiLabel}
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={onToggleFilters}
          className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-[10px] font-mono tracking-wider transition-all ${
            filtersOpen
              ? 'border-[#00f2ff]/30 text-[#00f2ff] bg-[#00f2ff]/8 shadow-[0_0_12px_rgba(0,242,255,0.1)]'
              : 'border-white/[0.08] text-slate-500 hover:border-[#00f2ff]/25 hover:text-[#00f2ff] hover:shadow-[0_0_8px_rgba(0,242,255,0.06)]'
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
      <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-0.5 p-1 rounded-xl bg-white/[0.02] border border-white/[0.05]">
        {TABS.map(tab => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`relative flex items-center gap-1.5 px-5 py-2 rounded-lg text-[10px] font-mono tracking-[0.12em] transition-colors ${
                isActive ? 'text-white' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="activeTabBg"
                  className="absolute inset-0 rounded-lg border border-[#00f2ff]/20"
                  style={{
                    background: 'linear-gradient(135deg, rgba(0,242,255,0.08), rgba(0,100,200,0.04))',
                    boxShadow: '0 0 12px rgba(0,242,255,0.08), inset 0 0 12px rgba(0,242,255,0.03)',
                  }}
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                <span className={isActive ? 'text-[#00f2ff] drop-shadow-[0_0_4px_rgba(0,242,255,0.5)]' : 'text-slate-600'}>{TAB_ICONS[tab.id]}</span>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Right — live status + clock */}
      <div className="flex items-center gap-3">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-green-500/15 bg-green-500/[0.03]">
          <div className="relative h-2 w-2">
            <motion.span
              className="absolute inset-0 rounded-full bg-green-400"
              animate={{ scale: [1, 2.5, 1], opacity: [0.6, 0, 0.6] }}
              transition={{ duration: 2, repeat: Infinity }}
            />
            <span className="relative block h-2 w-2 rounded-full bg-green-400" style={{ boxShadow: '0 0 8px rgba(34,197,94,0.6)' }} />
          </div>
          <span className="text-[10px] text-green-400 font-mono tracking-wider font-bold">LIVE</span>
          <span className="text-[9px] text-slate-600 font-mono">·</span>
          <span className="text-[9px] text-slate-500 font-mono">{feedCount} feeds</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-[10px] text-slate-400 font-mono tracking-wider tabular-nums" suppressHydrationWarning>{time}</span>
        </div>
      </div>
    </header>
  );
}
