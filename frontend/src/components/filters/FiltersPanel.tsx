'use client';

import { motion, AnimatePresence } from 'framer-motion';
import ScenarioSliders from './ScenarioSliders';
import type { ScenarioInputs } from '@/hooks/useScenarios';

interface FiltersPanelProps {
  isOpen: boolean;
  onClose: () => void;
  selectedRegions: string[];
  onToggleRegion: (region: string) => void;
  selectedAssetClasses: string[];
  onToggleAssetClass: (cls: string) => void;
  scenarioInputs: ScenarioInputs;
  onScenarioChange: (key: keyof ScenarioInputs, value: number) => void;
}

const REGIONS = ['N. America', 'Europe', 'Asia Pac.', 'Middle East', 'L. America', 'Africa'];
const ASSET_CLASSES = ['Equities', 'Bonds', 'Commodities', 'Forex', 'Crypto'];

export default function FiltersPanel({
  isOpen,
  onClose,
  selectedRegions,
  onToggleRegion,
  selectedAssetClasses,
  onToggleAssetClass,
  scenarioInputs,
  onScenarioChange,
}: FiltersPanelProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ x: -320, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: -320, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
          className="fixed left-0 top-14 bottom-0 z-50 w-[320px] glass-panel-flush cyber-glow border-r border-white/[0.04] flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.04]">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-300 tracking-[0.15em] uppercase hologram-text">
                Filters & Scenarios
              </span>
            </div>
            <button
              onClick={onClose}
              className="text-slate-500 hover:text-white transition-colors text-lg"
            >
              ×
            </button>
          </div>

          <div className="flex-1 overflow-y-auto">
            {/* Filters section */}
            <div className="px-4 py-4 border-b border-white/[0.04]">
              <span className="text-[9px] font-mono text-slate-500 tracking-wider uppercase block mb-3">
                Filters
              </span>

              {/* Info */}
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/[0.02] border border-white/[0.04] mb-4">
                <svg viewBox="0 0 16 16" className="h-3 w-3 text-[#00f2ff]" fill="none" stroke="currentColor" strokeWidth="1.3"><circle cx="8" cy="3" r="2"/><path d="M8 5v6M4 14h8"/></svg>
                <span className="text-[10px] text-slate-400">
                  {selectedRegions.length === 0
                    ? 'No regions selected = showing global data'
                    : `${selectedRegions.length} region(s) selected`}
                </span>
              </div>

              {/* Regions */}
              <span className="text-[9px] font-mono text-slate-600 tracking-wider block mb-2">REGIONS</span>
              <div className="flex flex-wrap gap-2 mb-4">
                {REGIONS.map(r => {
                  const active = selectedRegions.includes(r);
                  return (
                    <button
                      key={r}
                      onClick={() => onToggleRegion(r)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-mono tracking-wider border transition-all ${
                        active
                          ? 'bg-[#00f2ff]/10 border-[#00f2ff]/25 text-[#00f2ff]'
                          : 'border-white/[0.08] text-slate-500 hover:border-white/[0.15] hover:text-slate-300'
                      }`}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>

              {/* Assets */}
              <span className="text-[9px] font-mono text-slate-600 tracking-wider block mb-2">ASSETS</span>
              <div className="flex flex-wrap gap-2">
                {ASSET_CLASSES.map(c => {
                  const active = selectedAssetClasses.includes(c);
                  return (
                    <button
                      key={c}
                      onClick={() => onToggleAssetClass(c)}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-mono tracking-wider border transition-all ${
                        active
                          ? 'bg-[#00f2ff]/10 border-[#00f2ff]/25 text-[#00f2ff]'
                          : 'border-white/[0.08] text-slate-500 hover:border-white/[0.15] hover:text-slate-300'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Scenarios */}
            <ScenarioSliders inputs={scenarioInputs} onChange={onScenarioChange} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
