'use client';

import { useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { motion, AnimatePresence } from 'framer-motion';
import DashboardHeader from '@/components/dashboard/DashboardHeader';
import NewsTicker from '@/components/dashboard/NewsTicker';
import FiltersPanel from '@/components/filters/FiltersPanel';
import EarthPulseTab from '@/components/tabs/EarthPulseTab';
import { useEventsPolling } from '@/hooks/useEventsPolling';
import { usePredictions } from '@/hooks/usePredictions';
import { useGlobalRisk } from '@/hooks/useGlobalRisk';
import { useMarketPrices, useCandles } from '@/hooks/useMarketData';
import { useSignals } from '@/hooks/useSignals';
import { useScenarios } from '@/hooks/useScenarios';

const GeoMapTab = dynamic(() => import('@/components/tabs/GeoMapTab'), { ssr: false });
const AISignalsTab = dynamic(() => import('@/components/tabs/AISignalsTab'), { ssr: false });

type TabId = 'earth-pulse' | 'geo-map' | 'ai-signals';

const tabVariants = {
  initial: { opacity: 0, scale: 0.98, filter: 'blur(4px)' },
  animate: { opacity: 1, scale: 1, filter: 'blur(0px)', transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const } },
  exit: { opacity: 0, scale: 0.98, filter: 'blur(4px)', transition: { duration: 0.2 } },
};

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState<TabId>('earth-pulse');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
  const [selectedAssetClasses, setSelectedAssetClasses] = useState<string[]>([]);
  const [selectedAsset, setSelectedAsset] = useState<string | null>('CL=F');

  const { events, isLoading, lastUpdated } = useEventsPolling(50);
  const { prediction } = usePredictions();
  const { regions } = useGlobalRisk();
  const { assets } = useMarketPrices();
  const { signals } = useSignals();
  const { candles } = useCandles(selectedAsset);
  const { inputs: scenarioInputs, updateInput: onScenarioChange } = useScenarios();

  const globalGTI = useMemo(() => {
    if (regions.length === 0) return 0;
    return regions.reduce((s, r) => s + r.gti_score, 0) / regions.length;
  }, [regions]);

  const feedCount = useMemo(() => {
    const unique = new Set(events.map(e => e.region).filter(Boolean));
    return Math.max(unique.size, 1);
  }, [events]);

  const activeFilterCount = selectedRegions.length + selectedAssetClasses.length;

  const toggleRegion = useCallback((region: string) => {
    setSelectedRegions(prev =>
      prev.includes(region) ? prev.filter(r => r !== region) : [...prev, region],
    );
  }, []);

  const toggleAssetClass = useCallback((cls: string) => {
    setSelectedAssetClasses(prev =>
      prev.includes(cls) ? prev.filter(c => c !== cls) : [...prev, cls],
    );
  }, []);

  const refreshLabel = lastUpdated
    ? `${Math.round((Date.now() - lastUpdated.getTime()) / 1000)}s ago`
    : 'Connecting...';


  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#03070f]">
      <DashboardHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        globalGTI={globalGTI}
        feedCount={feedCount}
        onToggleFilters={() => setFiltersOpen(prev => !prev)}
        filtersOpen={filtersOpen}
        activeFilterCount={activeFilterCount}
      />

      <FiltersPanel
        isOpen={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        selectedRegions={selectedRegions}
        onToggleRegion={toggleRegion}
        selectedAssetClasses={selectedAssetClasses}
        onToggleAssetClass={toggleAssetClass}
        scenarioInputs={scenarioInputs}
        onScenarioChange={onScenarioChange}
      />

      {/* Tab content with crossfade */}
      <div className="flex-1 overflow-hidden relative">
        <AnimatePresence mode="wait">
          {activeTab === 'earth-pulse' && (
            <motion.div key="earth-pulse" className="absolute inset-0" {...tabVariants}>
              <EarthPulseTab
                events={events}
                isLoading={isLoading}
                prediction={prediction}
                regions={regions}
                signals={signals}
              />
            </motion.div>
          )}

          {activeTab === 'geo-map' && (
            <motion.div key="geo-map" className="absolute inset-0" {...tabVariants}>
              <GeoMapTab
                regions={regions}
                assets={assets}
                candles={candles}
                selectedAsset={selectedAsset}
                onSelectAsset={setSelectedAsset}
                newsEvents={events}
              />
            </motion.div>
          )}

          {activeTab === 'ai-signals' && (
            <motion.div key="ai-signals" className="absolute inset-0" {...tabVariants}>
              <AISignalsTab signals={signals} regions={regions} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer */}
      <motion.footer
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="relative z-20 h-9 flex items-center border-t border-white/[0.04] bg-[#030810]/95 backdrop-blur-xl glow-border-top"
      >
        <div className="flex items-center gap-3 px-4 border-r border-white/[0.06] h-full">
          <span className="text-[9px] font-mono text-slate-500 tracking-wider">GTI TREND</span>
          <span
            className="text-xs font-bold font-mono tabular-nums"
            style={{
              color: globalGTI >= 60 ? '#ef4444' : globalGTI >= 40 ? '#f59e0b' : '#00f2ff',
              textShadow: `0 0 8px ${globalGTI >= 60 ? 'rgba(239,68,68,0.3)' : globalGTI >= 40 ? 'rgba(245,158,11,0.3)' : 'rgba(0,242,255,0.3)'}`,
            }}
          >
            {globalGTI.toFixed(1)}
          </span>
        </div>
        <div className="flex-1 overflow-hidden ticker-container">
          <NewsTicker events={events} />
        </div>
        <div className="flex items-center gap-4 px-4 border-l border-white/[0.06] h-full">
          <div className="flex items-center gap-1.5">
            <motion.div
              className="h-1 w-1 rounded-full bg-green-400"
              animate={{ opacity: [0.3, 1, 0.3] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            />
            <span className="text-[9px] font-mono text-slate-500 tracking-wider tabular-nums" suppressHydrationWarning>
              {refreshLabel}
            </span>
          </div>
        </div>
      </motion.footer>
    </div>
  );
}
