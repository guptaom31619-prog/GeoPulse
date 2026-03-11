'use client';

import { useEffect, useState } from 'react';
import { Globe } from 'lucide-react';
import { cn } from '@/lib/utils';

export function Header() {
  const [lastUpdated] = useState<Date>(() => new Date());
  const [timeStr, setTimeStr] = useState('just now');

  useEffect(() => {
    const tick = () => {
      const diff = Math.floor((Date.now() - lastUpdated.getTime()) / 1000);
      if (diff < 60) setTimeStr(`${diff}s ago`);
      else setTimeStr(`${Math.floor(diff / 60)}m ago`);
    };
    tick();
    const id = setInterval(tick, 10_000);
    return () => clearInterval(id);
  }, [lastUpdated]);

  return (
    <header
      className={cn(
        'fixed top-0 left-0 right-0 z-40 h-14',
        'bg-gray-950/90 backdrop-blur-md',
        'border-b border-cyan-500/15',
        'shadow-[0_1px_20px_rgba(6,182,212,0.06)]',
        'flex items-center justify-between px-5',
      )}
    >
      {/* Logo */}
      <div className="flex items-center gap-3">
        <Globe
          size={22}
          className="text-cyan-400"
          style={{ filter: 'drop-shadow(0 0 8px rgba(34,211,238,0.5))' }}
        />
        <div>
          <h1
            className="text-lg font-bold tracking-tight text-gray-100"
            style={{ textShadow: '0 0 20px rgba(34,211,238,0.3)' }}
          >
            GeoPulse
          </h1>
          <p className="text-[10px] text-gray-500 -mt-0.5 tracking-widest uppercase">
            Global Geopolitical Intelligence
          </p>
        </div>
      </div>

      {/* Status */}
      <div className="flex items-center gap-3">
        <span className="text-[11px] text-gray-500 font-mono">
          Updated {timeStr}
        </span>
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-400" />
        </span>
      </div>
    </header>
  );
}
