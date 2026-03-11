'use client';

import { useEffect, useState } from 'react';

export default function DashboardHeader() {
  const [time, setTime] = useState('');

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setTime(
        now.toLocaleTimeString('en-US', {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }) +
          ' UTC' +
          (now.getTimezoneOffset() > 0 ? '-' : '+') +
          String(Math.abs(Math.floor(now.getTimezoneOffset() / 60))).padStart(2, '0')
      );
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <header className="relative z-30 flex items-center justify-between px-6 h-14 border-b border-white/[0.06] bg-[#060a18]/80 backdrop-blur-xl">
      {/* Left — logo */}
      <div className="flex items-center gap-3">
        <div className="relative flex items-center justify-center h-8 w-8">
          <div className="absolute inset-0 rounded-full bg-[#00d4ff]/10 animate-pulse" />
          <svg viewBox="0 0 24 24" className="relative h-5 w-5 text-[#00d4ff]" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="10" />
            <ellipse cx="12" cy="12" rx="10" ry="4" />
            <line x1="12" y1="2" x2="12" y2="22" />
          </svg>
        </div>
        <div className="flex items-baseline gap-2">
          <h1 className="text-lg font-bold tracking-tight text-white text-glow-blue">
            GeoPulse
          </h1>
          <span className="hidden sm:inline text-[11px] font-medium text-slate-500 tracking-[0.2em] uppercase">
            Global Intelligence Dashboard
          </span>
        </div>
      </div>

      {/* Center — status indicators */}
      <div className="absolute left-1/2 -translate-x-1/2 hidden lg:flex items-center gap-6">
        <StatusDot label="SIGINT" color="#22c55e" />
        <StatusDot label="OSINT" color="#00d4ff" />
        <StatusDot label="ML ENGINE" color="#a855f7" />
        <StatusDot label="SAT FEED" color="#f59e0b" />
      </div>

      {/* Right — clock */}
      <div className="flex items-center gap-4">
        <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-lg border border-white/[0.06] bg-white/[0.02]">
          <div className="h-1.5 w-1.5 rounded-full bg-green-400 shadow-[0_0_6px_rgba(34,197,94,0.6)]" />
          <span className="text-[11px] text-slate-400 font-mono tracking-wider">LIVE</span>
        </div>
        <span className="text-xs text-slate-500 font-mono tracking-wider">{time}</span>
      </div>
    </header>
  );
}

function StatusDot({ label, color }: { label: string; color: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: color, boxShadow: `0 0 6px ${color}80` }}
      />
      <span className="text-[10px] font-mono text-slate-600 tracking-wider">{label}</span>
    </div>
  );
}
