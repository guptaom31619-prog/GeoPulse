'use client';

import type { ScenarioInputs } from '@/hooks/useScenarios';

interface ScenarioSlidersProps {
  inputs: ScenarioInputs;
  onChange: (key: keyof ScenarioInputs, value: number) => void;
}

const SCENARIOS: { key: keyof ScenarioInputs; label: string; icon: string; color: string }[] = [
  { key: 'oil_shock',     label: 'OIL SHOCK',     icon: '🔥', color: '#ef4444' },
  { key: 'rate_change',   label: 'RATE CHANGE',   icon: '📊', color: '#3b82f6' },
  { key: 'escalation',    label: 'ESCALATION',    icon: '⚠️', color: '#ef4444' },
  { key: 'supply_chain',  label: 'SUPPLY CHAIN',  icon: '📦', color: '#f59e0b' },
  { key: 'cyber_threat',  label: 'CYBER THREAT',  icon: '🛡️', color: '#06b6d4' },
];

export default function ScenarioSliders({ inputs, onChange }: ScenarioSlidersProps) {
  return (
    <div className="px-4 py-4">
      <span className="text-[9px] font-mono text-slate-500 tracking-wider uppercase block mb-4">
        What-If Scenarios
      </span>

      <div className="space-y-5">
        {SCENARIOS.map(({ key, label, icon, color }) => {
          const value = inputs[key];
          const pct = Math.round(value * 100);
          return (
            <div key={key}>
              <div className="flex items-center justify-between mb-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm">{icon}</span>
                  <span className="text-[10px] font-mono text-slate-400 tracking-wider">{label}</span>
                </div>
                <span
                  className="text-xs font-bold font-mono"
                  style={{ color: pct > 0 ? color : '#475569' }}
                >
                  {pct}%
                </span>
              </div>
              <div className="relative">
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={pct}
                  onChange={e => onChange(key, Number(e.target.value) / 100)}
                  className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
                  style={{
                    background: `linear-gradient(to right, ${color} 0%, ${color} ${pct}%, rgba(255,255,255,0.04) ${pct}%, rgba(255,255,255,0.04) 100%)`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
