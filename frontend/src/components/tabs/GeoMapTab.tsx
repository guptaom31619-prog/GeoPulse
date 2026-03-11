'use client';

import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ComposableMap,
  Geographies,
  Geography,
  ZoomableGroup,
} from 'react-simple-maps';
import CandlestickChart from '@/components/market/CandlestickChart';
import SectorExposure from '@/components/market/SectorExposure';
import type { RegionGTI } from '@/hooks/useGlobalRisk';
import type { MarketAsset, CandlePoint } from '@/hooks/useMarketData';
import type { ApiNewsEvent } from '@/hooks/useEventsPolling';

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

const REGION_ASSET_SYMBOLS: Record<string, string[]> = {
  'Middle East':    ['CL=F', 'GC=F', 'NG=F'],
  'East Asia':      ['^GSPC', 'BTC-USD', 'ETH-USD'],
  'South Asia':     ['GC=F', 'CL=F', '^GSPC'],
  'Southeast Asia':  ['^GSPC', 'ETH-USD', 'CL=F'],
  'Europe':         ['EURUSD=X', '^GSPC', 'NG=F'],
  'North America':  ['^GSPC', '^DJI', 'BTC-USD'],
  'South America':  ['CL=F', 'GC=F', '^GSPC'],
  'Africa':         ['CL=F', 'GC=F', '^GSPC'],
  'Central Asia':   ['NG=F', 'CL=F', 'GC=F'],
  'Oceania':        ['^GSPC', 'GC=F', 'CL=F'],
};

type FilterLevel = 'ALL' | 'MEDIUM' | 'LOW';

const FALLBACK_GTI: Record<string, number> = {
  'Middle East': 78, 'Europe': 72, 'East Asia': 70, 'South Asia': 45,
  'North America': 32, 'Africa': 35, 'South America': 25,
  'Southeast Asia': 30, 'Central Asia': 40, 'Oceania': 18,
};

function gtiColor(score: number): string {
  if (score >= 70) return 'rgba(200,30,30,0.90)';
  if (score >= 55) return 'rgba(220,60,40,0.80)';
  if (score >= 40) return 'rgba(210,150,20,0.70)';
  if (score >= 25) return 'rgba(40,140,200,0.65)';
  return 'rgba(30,160,90,0.60)';
}

function gtiLevelLabel(score: number): { label: string; color: string } {
  if (score >= 70) return { label: 'CRITICAL', color: '#ef4444' };
  if (score >= 50) return { label: 'HIGH', color: '#f59e0b' };
  if (score >= 35) return { label: 'MEDIUM', color: '#f59e0b' };
  return { label: 'LOW', color: '#10b981' };
}

function riskDotColor(risk: number): string {
  if (risk >= 0.7) return '#ef4444';
  if (risk >= 0.4) return '#f59e0b';
  return '#3b82f6';
}

interface GeoMapTabProps {
  regions: RegionGTI[];
  assets: MarketAsset[];
  candles: CandlePoint[];
  selectedAsset: string | null;
  onSelectAsset: (symbol: string) => void;
  newsEvents?: ApiNewsEvent[];
}

export default function GeoMapTab({
  regions,
  assets,
  candles,
  selectedAsset,
  onSelectAsset,
  newsEvents = [],
}: GeoMapTabProps) {
  const [hoveredCountry, setHoveredCountry] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [filterLevel, setFilterLevel] = useState<FilterLevel>('ALL');

  const gtiMap = useMemo(() => {
    const m: Record<string, number> = { ...FALLBACK_GTI };
    for (const r of regions) m[r.region] = r.gti_score;
    return m;
  }, [regions]);

  const globalGTI = useMemo(() => {
    if (regions.length === 0) return 0;
    return regions.reduce((s, r) => s + r.gti_score, 0) / regions.length;
  }, [regions]);

  const selectedRegion = selectedCountry ? COUNTRY_TO_REGION[selectedCountry] : null;
  const selectedGTI = selectedRegion ? gtiMap[selectedRegion] ?? 0 : 0;
  const selectedSectors = selectedRegion ? REGION_SECTOR_MAP[selectedRegion] ?? {} : {};

  const regionAssets = useMemo(() => {
    if (!selectedRegion) return assets.slice(0, 3);
    const syms = REGION_ASSET_SYMBOLS[selectedRegion] ?? ['^GSPC', 'GC=F', 'CL=F'];
    return assets.filter(a => syms.includes(a.symbol)).slice(0, 3);
  }, [selectedRegion, assets]);

  const activeAsset = assets.find(a => a.symbol === selectedAsset);
  const changePct = activeAsset?.change_pct ?? 0;
  const assetDisplay = activeAsset ? `${activeAsset.name} / ${activeAsset.display}` : '';

  const panelOpen = selectedCountry !== null;

  const handleCountryClick = useCallback((countryName: string) => {
    setSelectedCountry(countryName);
    const region = COUNTRY_TO_REGION[countryName];
    if (region) {
      const syms = REGION_ASSET_SYMBOLS[region];
      if (syms?.length && !syms.includes(selectedAsset ?? '')) {
        onSelectAsset(syms[0]);
      }
    }
  }, [selectedAsset, onSelectAsset]);

  const closePanel = useCallback(() => {
    setSelectedCountry(null);
  }, []);

  const shouldShowCountry = useCallback((gti: number) => {
    if (filterLevel === 'ALL') return true;
    if (filterLevel === 'MEDIUM') return gti >= 35;
    return gti < 35;
  }, [filterLevel]);

  const topEvents = newsEvents.slice(0, 10);

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Main area */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Map area */}
        <motion.div
          className="relative overflow-hidden bg-[#04060e]"
          animate={{ flex: panelOpen ? '1 1 55%' : '1 1 100%' }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Vignette */}
          <div className="absolute inset-0 pointer-events-none z-10" style={{
            background: 'radial-gradient(ellipse at 50% 50%, transparent 40%, rgba(4,6,14,0.6) 100%)',
          }} />

          {/* Legend + Filters overlay */}
          <div className="absolute top-4 left-4 z-20 px-3 py-2 rounded-lg bg-[#080a19]/80 border border-white/[0.06] backdrop-blur-md">
            <div className="text-[9px] font-mono text-slate-400 tracking-wider uppercase mb-1.5">
              Market Impact Map
            </div>
            {/* Filter buttons */}
            <div className="flex items-center gap-1 mb-2">
              <span className="text-[8px] font-mono text-[#00f2ff] tracking-wider mr-1">FILTERS</span>
              {(['ALL', 'MEDIUM', 'LOW'] as FilterLevel[]).map(lvl => (
                <button
                  key={lvl}
                  onClick={() => setFilterLevel(lvl)}
                  className={`text-[8px] font-mono px-1.5 py-0.5 rounded transition-all ${
                    filterLevel === lvl
                      ? 'bg-[#00f2ff]/10 text-[#00f2ff] border border-[#00f2ff]/20'
                      : 'text-slate-600 border border-white/[0.04] hover:border-white/[0.08]'
                  }`}
                >
                  {lvl === 'ALL' ? 'All' : lvl === 'MEDIUM' ? 'Medium >35' : 'Low <35'}
                </button>
              ))}
            </div>

            {/* Legend */}
            {[
              { label: 'Critical ≥70', color: 'rgba(200,30,30,0.90)' },
              { label: 'High ≥55', color: 'rgba(220,60,40,0.80)' },
              { label: 'Medium ≥40', color: 'rgba(210,150,20,0.70)' },
              { label: 'Low <40', color: 'rgba(30,160,90,0.60)' },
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
                    const show = shouldShowCountry(gti);
                    return (
                      <Geography
                        key={geo.rsmKey}
                        geography={geo}
                        fill={!show ? 'rgba(255,255,255,0.02)' : isSelected ? 'rgba(0,242,255,0.35)' : gtiColor(gti)}
                        stroke={isSelected ? 'rgba(0,242,255,0.5)' : 'rgba(255,255,255,0.06)'}
                        strokeWidth={isSelected ? 1.2 : 0.4}
                        onMouseEnter={() => setHoveredCountry(countryName)}
                        onMouseLeave={() => setHoveredCountry(null)}
                        onClick={() => handleCountryClick(countryName)}
                        style={{
                          default: { outline: 'none', cursor: 'pointer', transition: 'fill 0.2s' },
                          hover: { fill: show ? 'rgba(0,242,255,0.22)' : 'rgba(255,255,255,0.04)', outline: 'none', stroke: 'rgba(0,242,255,0.3)', strokeWidth: 0.8 },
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
          {!panelOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute bottom-16 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 px-4 py-2 rounded-full bg-[#080a19]/60 border border-white/[0.06] backdrop-blur-sm"
            >
              <span className="text-[10px] font-mono text-slate-500 tracking-wider uppercase">
                Click any country to view financial analysis
              </span>
            </motion.div>
          )}
        </motion.div>

        {/* Right panel — slides in on country click */}
        <AnimatePresence>
          {panelOpen && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 420, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              className="flex-shrink-0 flex flex-col border-l border-white/[0.04] overflow-hidden glass-panel-flush"
            >
              {/* Close button + header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.04]">
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-1.5 rounded-full bg-[#00f2ff]" style={{ boxShadow: '0 0 6px rgba(0,242,255,0.5)' }} />
                  <span className="text-[9px] font-mono text-[#00f2ff] tracking-[0.15em] font-bold">
                    FINANCIAL ANALYSIS
                  </span>
                </div>
                <button
                  onClick={closePanel}
                  className="h-6 w-6 rounded-md border border-white/[0.06] flex items-center justify-center text-slate-500 hover:text-white hover:border-[#00f2ff]/20 hover:bg-[#00f2ff]/5 transition-all"
                >
                  <svg viewBox="0 0 14 14" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.5">
                    <path d="M3 3l8 8M11 3l-8 8" />
                  </svg>
                </button>
              </div>

              {/* Region-aware asset selector */}
              <div className="flex items-center gap-2 px-4 py-2 border-b border-white/[0.04]">
                {regionAssets.map(asset => {
                  const isActive = asset.symbol === selectedAsset;
                  const color = asset.change_pct >= 0 ? '#22c55e' : '#ef4444';
                  return (
                    <button
                      key={asset.symbol}
                      onClick={() => onSelectAsset(asset.symbol)}
                      className={`relative flex-1 px-3 py-2 rounded-lg border transition-all ${
                        isActive
                          ? 'bg-[#00f2ff]/5 border-[#00f2ff]/20'
                          : 'border-white/[0.06] hover:border-white/[0.12] hover:bg-white/[0.02]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-[9px] font-mono tracking-wider ${isActive ? 'text-[#00f2ff]' : 'text-slate-500'}`}>
                          {asset.display}
                        </span>
                      </div>
                      <div className="flex items-center justify-between mt-0.5">
                        <span className="text-[11px] font-bold font-mono text-slate-300">{asset.price.toFixed(1)}</span>
                        <span className="text-[9px] font-mono" style={{ color }}>
                          {asset.change_pct >= 0 ? '+' : ''}{asset.change_pct}%
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Country + Region + GTI header */}
              <AnimatePresence mode="wait">
                {selectedCountry && (
                  <motion.div
                    key={selectedCountry}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 6 }}
                    className="px-4 py-2 border-b border-white/[0.04]"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <div>
                        <span className="text-sm font-bold text-white">{assetDisplay}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold font-mono" style={{ color: changePct >= 0 ? '#22c55e' : '#ef4444' }}>
                          {changePct >= 0 ? '▲' : '▼'} {Math.abs(changePct).toFixed(2)}%
                        </span>
                        <svg viewBox="0 0 12 8" className="h-2 w-3" fill="none" stroke={changePct >= 0 ? '#22c55e' : '#ef4444'} strokeWidth="1.5">
                          <polyline points={changePct >= 0 ? '1,7 4,3 7,5 11,1' : '1,1 4,5 7,3 11,7'} />
                        </svg>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-500">{selectedCountry} • {selectedRegion}</span>
                      <span className="text-[10px] font-mono font-bold" style={{ color: gtiLevelLabel(selectedGTI).color }}>
                        GTI {selectedGTI.toFixed(0)}
                      </span>
                      <span
                        className="text-[7px] font-bold px-1 py-0.5 rounded tracking-wider"
                        style={{
                          color: gtiLevelLabel(selectedGTI).color,
                          backgroundColor: `${gtiLevelLabel(selectedGTI).color}12`,
                          border: `1px solid ${gtiLevelLabel(selectedGTI).color}25`,
                        }}
                      >
                        {gtiLevelLabel(selectedGTI).label}
                      </span>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Candlestick chart */}
              <div className="flex-1 min-h-0 border-t border-white/[0.04]">
                {candles.length > 0 ? (
                  <CandlestickChart candles={candles} display={activeAsset?.name ?? ''} changePct={changePct} />
                ) : (
                  <div className="flex flex-col items-center justify-center h-full gap-3">
                    <div className="h-8 w-8 rounded-full border border-[#00f2ff]/15 flex items-center justify-center">
                      <div className="h-3 w-3 rounded-full border-2 border-transparent border-t-[#00f2ff] animate-spin" />
                    </div>
                    <span className="text-[10px] font-mono text-slate-600 tracking-wider">Loading chart data...</span>
                  </div>
                )}
              </div>

              {/* Sector exposure */}
              <div className="border-t border-white/[0.04]">
                <SectorExposure
                  sectors={Object.keys(selectedSectors).length > 0 ? selectedSectors : { Energy: 54, Defense: 30, Technology: 18, Industrials: 12 }}
                />
              </div>
            </motion.aside>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom bar — GTI Trend + News Ticker */}
      <div className="h-10 border-t border-white/[0.04] flex items-center bg-[#030810]/90 backdrop-blur-sm flex-shrink-0">
        {/* GTI Trend */}
        <div className="flex items-center gap-3 px-4 border-r border-white/[0.04] flex-shrink-0">
          <span className="text-[9px] font-mono text-slate-500 tracking-wider">GTI TREND</span>
          <span
            className="text-sm font-bold font-mono tabular-nums"
            style={{
              color: globalGTI >= 65 ? '#ef4444' : globalGTI >= 45 ? '#f59e0b' : '#10b981',
              textShadow: `0 0 8px ${globalGTI >= 65 ? 'rgba(239,68,68,0.3)' : globalGTI >= 45 ? 'rgba(245,158,11,0.3)' : 'rgba(16,185,129,0.3)'}`,
            }}
          >
            {globalGTI.toFixed(1)}
          </span>
          {/* Mini sparkline */}
          <GTISparkline regions={regions} />
        </div>

        {/* News ticker */}
        <div className="flex-1 overflow-hidden relative h-full">
          <div
            className="absolute inset-0"
            style={{ maskImage: 'linear-gradient(90deg, transparent, black 3%, black 97%, transparent)' }}
          >
            {topEvents.length > 0 ? (
              <div className="inline-flex animate-ticker items-center h-full whitespace-nowrap">
                {[...topEvents, ...topEvents].map((ev, i) => {
                  const color = riskDotColor(ev.risk_score);
                  return (
                    <div key={`${ev.id}-${i}`} className="inline-flex items-center gap-2 mx-6">
                      <span
                        className="h-1.5 w-1.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: color, boxShadow: `0 0 4px ${color}80` }}
                      />
                      <span className="text-[10px] font-mono text-slate-400 max-w-[260px] truncate">
                        {ev.title ?? ev.event_type.replace(/_/g, ' ')}
                      </span>
                      <span className="text-[8px] font-mono text-slate-600">{ev.region ?? ''}</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <span className="text-[9px] font-mono text-slate-700">Waiting for events...</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function GTISparkline({ regions }: { regions: RegionGTI[] }) {
  const points = useMemo(() => {
    if (regions.length === 0) return '';
    const scores = regions.map(r => r.gti_score);
    const maxVal = Math.max(...scores, 100);
    const minVal = Math.min(...scores, 0);
    const range = maxVal - minVal || 1;
    const w = 80;
    const h = 16;
    return scores.map((s, i) => {
      const x = (i / (scores.length - 1 || 1)) * w;
      const y = h - ((s - minVal) / range) * h;
      return `${x},${y}`;
    }).join(' ');
  }, [regions]);

  if (!points) return null;

  return (
    <svg width="80" height="16" className="flex-shrink-0">
      <polyline
        points={points}
        fill="none"
        stroke="#00f2ff"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.6"
      />
    </svg>
  );
}
