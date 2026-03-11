'use client';

import { motion } from 'framer-motion';
import type { MarketAsset } from '@/hooks/useMarketData';

interface AssetSelectorProps {
  assets: MarketAsset[];
  selected: string | null;
  onSelect: (symbol: string) => void;
}

const DISPLAY_ASSETS = ['CL=F', 'GC=F', 'NG=F'];

export default function AssetSelector({ assets, selected, onSelect }: AssetSelectorProps) {
  const displayed = assets.filter(a => DISPLAY_ASSETS.includes(a.symbol));

  return (
    <div className="flex items-center gap-2 px-4 py-2">
      {displayed.map(asset => {
        const isActive = asset.symbol === selected;
        const color = asset.change_pct >= 0 ? '#22c55e' : '#ef4444';
        return (
          <button
            key={asset.symbol}
            onClick={() => onSelect(asset.symbol)}
            className={`relative flex-1 px-3 py-2 rounded-lg border transition-all ${
              isActive
                ? 'bg-white/[0.05] border-[#00f2ff]/20'
                : 'border-white/[0.06] hover:border-white/[0.12] hover:bg-white/[0.02]'
            }`}
          >
            {isActive && (
              <motion.div
                layoutId="asset-selector"
                className="absolute inset-0 rounded-lg border border-[#00f2ff]/20 bg-[#00f2ff]/5"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              />
            )}
            <div className="relative flex items-center justify-between">
              <span className={`text-[10px] font-mono tracking-wider ${isActive ? 'text-[#00f2ff]' : 'text-slate-500'}`}>
                {asset.name.toUpperCase()}
              </span>
              <span className="text-[11px] font-bold font-mono" style={{ color }}>
                {asset.price.toFixed(1)}
              </span>
            </div>
            <div className="relative text-right mt-0.5">
              <span className="text-[9px] font-mono" style={{ color }}>
                {asset.change_pct >= 0 ? '+' : ''}{asset.change_pct}%
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
