'use client';

import { useMemo } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { TensionIndex } from '@/types';
import { TensionGauge } from './TensionGauge';

interface RegionPanelProps {
  tensions: TensionIndex[];
  onSelectRegion: (region: string) => void;
  selectedRegion: string | null;
}

function ChangeIndicator({ value }: { value: number }) {
  if (value > 0) {
    return (
      <span className="flex items-center gap-0.5 font-mono text-[11px] text-red-400">
        <TrendingUp size={10} />+{value.toFixed(1)}%
      </span>
    );
  }
  if (value < 0) {
    return (
      <span className="flex items-center gap-0.5 font-mono text-[11px] text-green-400">
        <TrendingDown size={10} />{value.toFixed(1)}%
      </span>
    );
  }
  return (
    <span className="flex items-center gap-0.5 font-mono text-[11px] text-gray-600">
      <Minus size={10} />0.0%
    </span>
  );
}

export function RegionPanel({
  tensions,
  onSelectRegion,
  selectedRegion,
}: RegionPanelProps) {
  const sorted = useMemo(
    () => [...tensions].sort((a, b) => b.score - a.score),
    [tensions],
  );

  return (
    <div className="flex flex-col h-full">
      <div className="px-3 py-2.5 border-b border-cyan-500/10">
        <h2 className="text-sm font-semibold text-gray-200 tracking-wide">
          Regional Tensions
        </h2>
        <p className="text-[11px] text-gray-500">
          {sorted.length} regions monitored
        </p>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {sorted.map((tension) => {
          const isSelected = selectedRegion === tension.region;
          return (
            <button
              key={tension.id}
              onClick={() => onSelectRegion(tension.region)}
              className={cn(
                'w-full flex items-center gap-3 p-2.5 rounded-lg text-left',
                'border transition-all duration-200',
                isSelected
                  ? 'border-cyan-500/30 bg-cyan-500/5 shadow-[0_0_12px_rgba(6,182,212,0.1)]'
                  : 'border-transparent hover:border-cyan-500/10 hover:bg-gray-800/40',
              )}
            >
              <TensionGauge score={tension.score} size={44} />

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      'text-sm font-medium truncate',
                      isSelected ? 'text-cyan-300' : 'text-gray-200',
                    )}
                  >
                    {tension.region}
                  </span>
                  <div className="shrink-0">
                    <ChangeIndicator value={tension.change_percentage} />
                  </div>
                </div>

                <div className="flex flex-wrap gap-1 mt-1">
                  {tension.contributing_factors.slice(0, 3).map((factor) => (
                    <span
                      key={factor}
                      className="px-1.5 py-0.5 rounded text-[9px] bg-gray-800/60 text-gray-500 border border-gray-700/40"
                    >
                      {factor}
                    </span>
                  ))}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
