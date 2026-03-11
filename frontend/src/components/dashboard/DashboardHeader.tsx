'use client';

import { useEffect, useState } from 'react';

type TabId = 'earth-pulse' | 'geo-map' | 'ai-signals';

interface DashboardHeaderProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  globalGTI: number;
  onToggleFilters: () => void;
}

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'earth-pulse', label: 'EARTH PULSE', icon: '🌍' },
  { id: 'geo-map',     label: 'GEO MAP',     icon: '🗺️' },
  { id: 'ai-signals',  label: 'AI SIGNALS',  icon: '📡' },
];

function gtiLevel(score: number): { label: string; color: string } {
  if (score >= 70) return { label: 'CRITICAL', color: '#ef4444' };
  if (score >= 40) return { label: 'ELEVATED', color: '#f59e0b' };
  return { label: 'LOW', color: '#3b82f6' };
}

export default function DashboardHeader({
  activeTab,
  onTabChange,
  globalGTI,
  onToggleFilters,
}: DashboardHeaderProps) {
  const [time, setTime] = useState('');
  const { label: gtiLabel, color: gtiColor } = gtiLevel(globalGTI);

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString('en-US', {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }) + ' UTC',
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="relative z-30 flex items-center justify-between px-5 h-14 border-b border-white/[0.06] bg-[#060a18]/80 backdrop-blur-xl">
      {/* Left — logo + GTI badge */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <div className="relative flex items-center justify-center h-7 w-7">
            <div className="absolute inset-0 rounded-full bg-[#00d4ff]/10 animate-pulse" />
            <svg viewBox="0 0 24 24" className="relative h-4 w-4 text-[#00d4ff]" fill="none" stroke="currentColor" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10" />
              <ellipse cx="12" cy="12" rx="10" ry="4" />
              <line x1="12" y1="2" x2="12" y2="22" />
            </svg>
          </div>
          <h1 className="text-base font-bold tracking-tight text-white text-glow-blue">
            GeoPulse
          </h1>
        </div>

        {/* GTI badge */}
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

        {/* Filters button */}
        <button
          onClick={onToggleFilters}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/[0.08] text-[10px] font-mono text-slate-500 tracking-wider hover:border-cyan-500/30 hover:text-cyan-400 transition-all"
        >
          ▼ FILTERS
        </button>
      </div>

      {/* Center — tabs */}
      <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1">
        {TABS.map(tab => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              onClick={() => onTabChange(tab.id)}
              className={`relative flex items-center gap-1.5 px-4 py-2 rounded-lg text-[10px] font-mono tracking-wider transition-all ${
                isActive
                  ? 'text-white bg-white/[0.06] border border-cyan-500/20'
                  : 'text-slate-500 hover:text-slate-300 hover:bg-white/[0.02] border border-transparent'
              }`}
            >
              <span className="text-sm">{tab.icon}</span>
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Right — live status + clock */}
      <div className="flex items-center gap-4">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-lg border border-white/[0.06] bg-white/[0.02]">
          <div className="h-1.5 w-1.5 rounded-full bg-green-400 shadow-[0_0_6px_rgba(34,197,94,0.6)]" />
          <span className="text-[10px] text-slate-400 font-mono tracking-wider">LIVE</span>
        </div>
        <span className="text-[10px] text-slate-500 font-mono tracking-wider">{time}</span>
      </div>
    </header>
  );
}
