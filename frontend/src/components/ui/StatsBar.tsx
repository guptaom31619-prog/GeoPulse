'use client';

import { useEffect, useRef, useState } from 'react';
import { Activity, Globe, AlertTriangle, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatsBarProps {
  globalTension: number;
  eventCount: number;
  activeRegions: number;
  criticalEvents: number;
}

function useAnimatedNumber(target: number, duration = 800): number {
  const [display, setDisplay] = useState(0);
  const currentRef = useRef(0);

  useEffect(() => {
    const from = currentRef.current;
    const start = performance.now();
    let raf: number;

    const animate = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const val = Math.round(from + (target - from) * eased);
      currentRef.current = val;
      setDisplay(val);
      if (progress < 1) raf = requestAnimationFrame(animate);
    };

    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return display;
}

function getTensionLevel(score: number) {
  if (score <= 30) return { color: 'text-green-400', bg: 'bg-green-400', glow: 'rgba(34,197,94,0.3)' };
  if (score <= 60) return { color: 'text-yellow-400', bg: 'bg-yellow-400', glow: 'rgba(250,204,21,0.3)' };
  if (score <= 80) return { color: 'text-orange-400', bg: 'bg-orange-400', glow: 'rgba(251,146,60,0.3)' };
  return { color: 'text-red-400', bg: 'bg-red-400', glow: 'rgba(248,113,113,0.3)' };
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  suffix?: string;
  colorClass?: string;
  glowColor?: string;
}

function StatCard({ icon, label, value, suffix, colorClass = 'text-cyan-400', glowColor }: StatCardProps) {
  const animated = useAnimatedNumber(value);

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-4 py-2.5 rounded-lg',
        'bg-gray-900/80 backdrop-blur-sm border border-cyan-500/10',
        'transition-all duration-300 hover:border-cyan-500/25',
      )}
      style={glowColor ? { boxShadow: `0 0 15px ${glowColor}` } : undefined}
    >
      <div className={cn('shrink-0', colorClass)}>{icon}</div>
      <div className="min-w-0">
        <p className="text-[10px] text-gray-500 uppercase tracking-wider">{label}</p>
        <p className={cn('font-mono text-lg font-bold leading-tight', colorClass)}>
          {animated}
          {suffix && <span className="text-xs ml-0.5 font-normal text-gray-500">{suffix}</span>}
        </p>
      </div>
    </div>
  );
}

export function StatsBar({
  globalTension,
  eventCount,
  activeRegions,
  criticalEvents,
}: StatsBarProps) {
  const tension = getTensionLevel(globalTension);

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
      <StatCard
        icon={<Activity size={18} />}
        label="Global Tension"
        value={globalTension}
        colorClass={tension.color}
        glowColor={tension.glow}
      />
      <StatCard
        icon={<Layers size={18} />}
        label="Total Events"
        value={eventCount}
      />
      <StatCard
        icon={<Globe size={18} />}
        label="Active Regions"
        value={activeRegions}
      />
      <StatCard
        icon={<AlertTriangle size={18} />}
        label="Critical Events"
        value={criticalEvents}
        colorClass={criticalEvents > 0 ? 'text-red-400' : 'text-cyan-400'}
        glowColor={criticalEvents > 0 ? 'rgba(248,113,113,0.15)' : undefined}
      />
    </div>
  );
}
