'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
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

function gtiColor(score: number): string {
  if (score >= 70) return 'rgba(239,68,68,0.6)';
  if (score >= 50) return 'rgba(239,68,68,0.35)';
  if (score >= 35) return 'rgba(245,158,11,0.3)';
  return 'rgba(59,130,246,0.15)';
}

const SECTOR_DEFAULTS: Record<string, number> = {
  Energy: 54, Defense: 30, Technology: 18, Industrials: 12,
};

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

  const activeAsset = assets.find(a => a.symbol === selectedAsset);
  const changePct = activeAsset?.change_pct ?? 0;
  const assetDisplay = activeAsset?.name ?? 'OIL';

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Left — Map */}
      <div className="flex-1 relative overflow-hidden">
        {/* Map legend */}
        <div className="absolute top-4 left-4 z-20">
          <div className="text-[9px] font-mono text-slate-500 tracking-wider uppercase mb-2">Market Impact Map</div>
          <div className="flex flex-col gap-1">
            {[
              { label: 'Critical >80', color: 'rgba(239,68,68,0.6)' },
              { label: 'High >60', color: 'rgba(239,68,68,0.35)' },
              { label: 'Medium >35', color: 'rgba(245,158,11,0.3)' },
              { label: 'Low <35', color: 'rgba(59,130,246,0.15)' },
            ].map(l => (
              <div key={l.label} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: l.color }} />
                <span className="text-[9px] font-mono text-slate-600">{l.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Hovered country tooltip */}
        {hoveredCountry && (
          <div className="absolute top-4 right-4 z-20 px-3 py-1.5 rounded-lg bg-[#080a19]/90 border border-white/[0.06] backdrop-blur-md">
            <span className="text-xs text-slate-300 font-medium">{hoveredCountry}</span>
            {COUNTRY_TO_REGION[hoveredCountry] && (
              <span className="text-[10px] text-slate-500 ml-2">
                {COUNTRY_TO_REGION[hoveredCountry]} — GTI {gtiMap[COUNTRY_TO_REGION[hoveredCountry]]?.toFixed(0) ?? '—'}
              </span>
            )}
          </div>
        )}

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
                      fill={isSelected ? 'rgba(0,212,255,0.4)' : gtiColor(gti)}
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth={0.5}
                      onMouseEnter={() => setHoveredCountry(countryName)}
                      onMouseLeave={() => setHoveredCountry(null)}
                      onClick={() => setSelectedCountry(countryName)}
                      style={{
                        default: { outline: 'none', cursor: 'pointer' },
                        hover: { fill: 'rgba(0,212,255,0.25)', outline: 'none' },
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
          <span className="h-1.5 w-1.5 rounded-full bg-cyan-500/50" />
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
        {/* Header */}
        <div className="px-4 py-2 border-b border-white/[0.06]">
          <span className="text-[9px] font-mono text-slate-500 tracking-wider uppercase">
            Select Asset to Analyze
          </span>
        </div>

        {/* Asset selector */}
        <AssetSelector assets={assets} selected={selectedAsset} onSelect={onSelectAsset} />

        {/* Candlestick chart */}
        <div className="flex-1 min-h-0 border-t border-white/[0.06]">
          {candles.length > 0 ? (
            <CandlestickChart candles={candles} display={assetDisplay} changePct={changePct} />
          ) : (
            <div className="flex items-center justify-center h-full text-slate-600 text-xs font-mono">
              Loading chart data...
            </div>
          )}
        </div>

        {/* Sector exposure */}
        <div className="border-t border-white/[0.06]">
          <SectorExposure sectors={SECTOR_DEFAULTS} />
        </div>
      </motion.aside>
    </div>
  );
}
