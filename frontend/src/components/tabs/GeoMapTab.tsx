'use client';

import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ComposableMap,
  Geographies,
  Geography,
  ZoomableGroup,
} from 'react-simple-maps';
import CandlestickChart from '@/components/market/CandlestickChart';
import AssetSelector from '@/components/market/AssetSelector';
import SectorExposure from '@/components/market/SectorExposure';
import type { RegionGTI } from '@/hooks/useGlobalRisk';
import type { MarketAsset } from '@/hooks/useMarketData';
import type { CandlePoint } from '@/hooks/useMarketData';

const GEO_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

const COUNTRY_TO_REGION: Record<string, string> = {
  'United States of America': 'North America', 'Canada': 'North America', 'Mexico': 'North America',
  'Brazil': 'South America', 'Argentina': 'South America', 'Colombia': 'South America',
  'Chile': 'South America', 'Peru': 'South America', 'Venezuela': 'South America',
  'United Kingdom': 'Europe', 'France': 'Europe', 'Germany': 'Europe',
  'Italy': 'Europe', 'Spain': 'Europe', 'Poland': 'Europe', 'Ukraine': 'Europe',
  'Netherlands': 'Europe', 'Sweden': 'Europe', 'Norway': 'Europe', 'Finland': 'Europe',
  'Russia': 'Europe', 'Turkey': 'Europe', 'Romania': 'Europe',
  'China': 'East Asia', 'Japan': 'East Asia', 'South Korea': 'East Asia', 'Taiwan': 'East Asia',
  'Mongolia': 'East Asia', 'North Korea': 'East Asia',
  'India': 'South Asia', 'Pakistan': 'South Asia', 'Bangladesh': 'South Asia',
  'Sri Lanka': 'South Asia', 'Nepal': 'South Asia', 'Afghanistan': 'South Asia',
  'Indonesia': 'Southeast Asia', 'Thailand': 'Southeast Asia', 'Vietnam': 'Southeast Asia',
  'Philippines': 'Southeast Asia', 'Malaysia': 'Southeast Asia', 'Myanmar': 'Southeast Asia',
  'Saudi Arabia': 'Middle East', 'Iran': 'Middle East', 'Iraq': 'Middle East',
  'Israel': 'Middle East', 'Syria': 'Middle East', 'Yemen': 'Middle East',
  'United Arab Emirates': 'Middle East', 'Jordan': 'Middle East', 'Lebanon': 'Middle East',
  'Egypt': 'Africa', 'Nigeria': 'Africa', 'South Africa': 'Africa',
  'Kenya': 'Africa', 'Ethiopia': 'Africa', 'Tanzania': 'Africa',
  'Morocco': 'Africa', 'Algeria': 'Africa', 'Libya': 'Africa',
  'Sudan': 'Africa', 'Niger': 'Africa', 'Mali': 'Africa',
  'Dem. Rep. Congo': 'Africa', 'Somalia': 'Africa', 'Angola': 'Africa',
  'Kazakhstan': 'Central Asia', 'Uzbekistan': 'Central Asia',
  'Australia': 'Oceania', 'New Zealand': 'Oceania',
};

const REGION_SECTOR_MAP: Record<string, Record<string, number>> = {
  'Middle East': { Energy: 72, Defense: 45, Industrials: 20, Technology: 10 },
  'East Asia': { Technology: 65, Industrials: 40, Energy: 22, Defense: 30 },
  'Europe': { Industrials: 45, Energy: 35, Technology: 38, Defense: 25 },
  'North America': { Technology: 55, Energy: 30, Defense: 35, Industrials: 28 },
  'South Asia': { Technology: 40, Industrials: 35, Energy: 25, Defense: 20 },
  'Southeast Asia': { Industrials: 42, Technology: 35, Energy: 28, Defense: 15 },
  'Africa': { Energy: 50, Industrials: 30, Technology: 12, Defense: 18 },
  'South America': { Energy: 45, Industrials: 35, Technology: 15, Defense: 12 },
  'Central Asia': { Energy: 55, Industrials: 28, Defense: 15, Technology: 8 },
  'Oceania': { Industrials: 38, Energy: 30, Technology: 25, Defense: 15 },
};

function gtiColor(score: number): string {
  if (score >= 70) return 'rgba(239,68,68,0.55)';
  if (score >= 50) return 'rgba(239,68,68,0.32)';
  if (score >= 35) return 'rgba(245,158,11,0.28)';
  return 'rgba(59,130,246,0.12)';
}

function gtiLevelLabel(score: number): { label: string; color: string } {
  if (score >= 70) return { label: 'CRITICAL', color: '#ef4444' };
  if (score >= 50) return { label: 'HIGH', color: '#f59e0b' };
  if (score >= 35) return { label: 'MEDIUM', color: '#f59e0b' };
  return { label: 'LOW', color: '#3b82f6' };
}

interface GeoMapTabProps {
  regions: RegionGTI[];
  assets: MarketAsset[];
  candles: CandlePoint[];
  selectedAsset: string | null;
  onSelectAsset: (symbol: string) => void;
}

export default function GeoMapTab({
  regions,
  assets,
  candles,
  selectedAsset,
  onSelectAsset,
}: GeoMapTabProps) {
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);

  const gtiMap = useMemo(() => {
    const m: Record<string, number> = {};
    for (const r of regions) m[r.region] = r.gti_score;
    return m;
  }, [regions]);

  const selectedRegion = selectedCountry ? COUNTRY_TO_REGION[selectedCountry] : null;
  const selectedGTI = selectedRegion ? gtiMap[selectedRegion] ?? 0 : 0;
  const selectedSectors = selectedRegion ? REGION_SECTOR_MAP[selectedRegion] ?? {} : {};

  const activeAsset = assets.find(a => a.symbol === selectedAsset);
  const changePct = activeAsset?.change_pct ?? 0;
  const assetDisplay = activeAsset?.name ?? 'OIL';

  return (
    <div className="h-full flex overflow-hidden">
      {/* Left — Map */}
      <div className="flex-1 relative overflow-hidden bg-[#04060e]">
        {/* Vignette */}
        <div className="absolute inset-0 pointer-events-none z-10" style={{
          background: 'radial-gradient(ellipse at 50% 50%, transparent 40%, rgba(4,6,14,0.5) 100%)',
        }} />

        {/* Map legend */}
        <div className="absolute top-4 left-4 z-20 px-3 py-2 rounded-lg bg-[#080a19]/80 border border-white/[0.06] backdrop-blur-md">
          <div className="text-[9px] font-mono text-slate-500 tracking-wider uppercase mb-2">Risk Level</div>
          {[
            { label: 'CRITICAL ≥70', color: 'rgba(239,68,68,0.55)' },
            { label: 'HIGH ≥50', color: 'rgba(239,68,68,0.32)' },
            { label: 'MEDIUM ≥35', color: 'rgba(245,158,11,0.28)' },
            { label: 'LOW <35', color: 'rgba(59,130,246,0.12)' },
          ].map(l => (
            <div key={l.label} className="flex items-center gap-2 py-0.5">
              <span className="h-2.5 w-4 rounded-sm" style={{ backgroundColor: l.color }} />
              <span className="text-[8px] font-mono text-slate-600">{l.label}</span>
            </div>
          ))}
        </div>

        {/* Hover tooltip */}
        <AnimatePresence>
          {hoveredCountry && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute top-4 right-4 z-20 px-3 py-2 rounded-lg bg-[#080a19]/90 border border-white/[0.08] backdrop-blur-md"
            >
              <span className="text-xs text-white font-medium">{hoveredCountry}</span>
              {COUNTRY_TO_REGION[hoveredCountry] && (
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-[10px] text-slate-500">{COUNTRY_TO_REGION[hoveredCountry]}</span>
                  <span className="text-[10px] font-mono text-[#00f2ff] tabular-nums">
                    GTI {gtiMap[COUNTRY_TO_REGION[hoveredCountry]]?.toFixed(0) ?? '--'}
                  </span>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <ComposableMap
          projectionConfig={{ scale: 160, center: [20, 10] }}
          className="w-full h-full"
          style={{ backgroundColor: 'transparent' }}
        >
          <ZoomableGroup>
            <Geographies geography={GEO_URL}>
              {({ geographies }) =>
                geographies.map(geo => {
                  const countryName = geo.properties.name;
                  const region = COUNTRY_TO_REGION[countryName];
                  const gti = region ? gtiMap[region] ?? 0 : 0;
                  const isSelected = countryName === selectedCountry;
                  return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      fill={isSelected ? 'rgba(0,242,255,0.35)' : gtiColor(gti)}
                      stroke={isSelected ? 'rgba(0,242,255,0.4)' : 'rgba(255,255,255,0.06)'}
                      strokeWidth={isSelected ? 1.2 : 0.4}
                      onMouseEnter={() => setHoveredCountry(countryName)}
                      onMouseLeave={() => setHoveredCountry(null)}
                      onClick={() => setSelectedCountry(countryName)}
                      style={{
                        default: { outline: 'none', cursor: 'pointer', transition: 'fill 0.2s' },
                        hover: { fill: 'rgba(0,242,255,0.22)', outline: 'none', stroke: 'rgba(0,242,255,0.3)', strokeWidth: 0.8 },
                        pressed: { outline: 'none' },
                      }}
                    />
                  );
                })
              }
            </Geographies>
          </ZoomableGroup>
        </ComposableMap>

        {/* Bottom prompt */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 text-[10px] font-mono text-slate-600">
          <span className="h-1.5 w-1.5 rounded-full bg-[#00f2ff]/40" />
          Click any country to view market impact
        </div>
      </div>

      {/* Right — Asset Analysis */}
      <motion.aside
        initial={{ x: 20, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="w-[420px] flex-shrink-0 flex flex-col border-l border-white/[0.06] glass-panel-flush"
      >
        {/* Selected country header */}
        <AnimatePresence mode="wait">
          {selectedCountry ? (
            <motion.div
              key={selectedCountry}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              className="px-4 py-3 border-b border-white/[0.06]"
            >
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-sm font-bold text-white">{selectedCountry}</span>
                  <span className="text-[10px] text-slate-500 ml-2">{selectedRegion}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-lg font-bold font-mono tabular-nums" style={{ color: gtiLevelLabel(selectedGTI).color }}>
                    {selectedGTI.toFixed(0)}
                  </span>
                  <span
                    className="text-[8px] font-bold px-1.5 py-0.5 rounded tracking-wider"
                    style={{
                      color: gtiLevelLabel(selectedGTI).color,
                      backgroundColor: `${gtiLevelLabel(selectedGTI).color}15`,
                      border: `1px solid ${gtiLevelLabel(selectedGTI).color}30`,
                    }}
                  >
                    {gtiLevelLabel(selectedGTI).label}
                  </span>
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="no-selection"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="px-4 py-3 border-b border-white/[0.06]"
            >
              <span className="text-[10px] font-mono text-slate-500 tracking-wider uppercase">
                Select a country to analyze
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Asset selector */}
        <AssetSelector assets={assets} selected={selectedAsset} onSelect={onSelectAsset} />

        {/* Candlestick chart */}
        <div className="flex-1 min-h-0 border-t border-white/[0.06]">
          {candles.length > 0 ? (
            <CandlestickChart candles={candles} display={assetDisplay} changePct={changePct} />
          ) : (
            <div className="flex flex-col items-center justify-center h-full gap-3">
              <div className="h-8 w-8 rounded-full border border-[#00f2ff]/15 flex items-center justify-center">
                <div className="h-3 w-3 rounded-full border-2 border-transparent border-t-[#00f2ff] animate-spin" />
              </div>
              <span className="text-[10px] font-mono text-slate-600 tracking-wider">Loading chart data...</span>
            </div>
          )}
        </div>

        {/* Sector exposure — dynamic per region */}
        <div className="border-t border-white/[0.06]">
          <SectorExposure
            sectors={Object.keys(selectedSectors).length > 0 ? selectedSectors : { Energy: 54, Defense: 30, Technology: 18, Industrials: 12 }}
          />
        </div>
      </motion.aside>
    </div>
  );
}
