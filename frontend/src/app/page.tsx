'use client';

import { useState, useMemo, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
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
    : '—';

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#04060e]">
      <DashboardHeader
        activeTab={activeTab}
        onTabChange={setActiveTab}
        globalGTI={globalGTI}
        onToggleFilters={() => setFiltersOpen(prev => !prev)}
      />

      {/* Filters sidebar */}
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

      {/* Tab content */}
      {activeTab === 'earth-pulse' && (
        <EarthPulseTab
          events={events}
          isLoading={isLoading}
          prediction={prediction}
          regions={regions}
          signals={signals}
        />
      )}

      {activeTab === 'geo-map' && (
        <GeoMapTab
          regions={regions}
          assets={assets}
          candles={candles}
          selectedAsset={selectedAsset}
          onSelectAsset={setSelectedAsset}
        />
      )}

      {activeTab === 'ai-signals' && (
        <AISignalsTab signals={signals} regions={regions} />
      )}

      {/* Footer with ticker */}
      <motion.footer
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.3 }}
        className="relative z-20 h-9 flex items-center border-t border-white/[0.06] bg-[#060a18]/80 backdrop-blur-xl"
      >
        <div className="flex items-center gap-3 px-4 border-r border-white/[0.06] h-full">
          <span className="text-[9px] font-mono text-slate-500 tracking-wider">GTI TREND</span>
          <span className="text-xs font-bold font-mono text-cyan-400">{globalGTI.toFixed(1)}</span>
        </div>
        <div className="flex-1 overflow-hidden">
          <NewsTicker events={events} />
        </div>
        <div className="flex items-center gap-4 px-4 border-l border-white/[0.06] h-full">
          <span className="text-[9px] font-mono text-slate-600 tracking-wider">
            UPDATED: {refreshLabel}
          </span>
        </div>
      </motion.footer>
    </div>
  );
}
