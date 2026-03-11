'use client';

import { useEffect, useRef, useMemo, useState } from 'react';
import { createChart, CandlestickSeries, type IChartApi, type UTCTimestamp, ColorType } from 'lightweight-charts';
import type { CandlePoint } from '@/hooks/useMarketData';

interface CandlestickChartProps {
  candles: CandlePoint[];
  display: string;
  changePct: number;
  onPeriodChange?: (period: string, interval: string) => void;
}

const TIME_RANGES = [
  { label: '1D', period: '1d', interval: '5m' },
  { label: '5D', period: '5d', interval: '15m' },
  { label: '1M', period: '1mo', interval: '1h' },
  { label: '3M', period: '3mo', interval: '1d' },
];

export default function CandlestickChart({ candles, display, changePct, onPeriodChange }: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);
  const [activeRange, setActiveRange] = useState('5D');

  const stats = useMemo(() => {
    if (candles.length === 0) return null;
    const last = candles[candles.length - 1];
    const high = Math.max(...candles.map(c => c.high));
    const low = Math.min(...candles.map(c => c.low));
    return { open: last.open, high, low, close: last.close };
  }, [candles]);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#475569',
        fontSize: 10,
        fontFamily: 'ui-monospace, monospace',
      },
      grid: {
        vertLines: { color: 'rgba(255,255,255,0.02)' },
        horzLines: { color: 'rgba(255,255,255,0.02)' },
      },
      crosshair: {
        vertLine: { color: 'rgba(0,242,255,0.25)', labelBackgroundColor: '#0a0e1a', width: 1 },
        horzLine: { color: 'rgba(0,242,255,0.25)', labelBackgroundColor: '#0a0e1a', width: 1 },
      },
      rightPriceScale: { borderColor: 'rgba(255,255,255,0.04)' },
      timeScale: { borderColor: 'rgba(255,255,255,0.04)', timeVisible: true },
      width: containerRef.current.clientWidth,
      height: containerRef.current.clientHeight,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderUpColor: '#22c55e',
      borderDownColor: '#ef4444',
      wickUpColor: 'rgba(34,197,94,0.5)',
      wickDownColor: 'rgba(239,68,68,0.5)',
    });

    const data = candles.map(c => ({
      time: c.time as UTCTimestamp,
      open: c.open,
      high: c.high,
      low: c.low,
      close: c.close,
    }));

    series.setData(data);
    chart.timeScale().fitContent();
    chartRef.current = chart;

    const ro = new ResizeObserver(entries => {
      const { width, height } = entries[0].contentRect;
      chart.applyOptions({ width, height });
    });
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      chart.remove();
      chartRef.current = null;
    };
  }, [candles]);

  const handleRangeChange = (range: typeof TIME_RANGES[0]) => {
    setActiveRange(range.label);
    onPeriodChange?.(range.period, range.interval);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-3">
          <span className="text-sm font-bold text-white">{display}</span>
          <span
            className="text-sm font-bold font-mono tabular-nums"
            style={{ color: changePct >= 0 ? '#22c55e' : '#ef4444' }}
          >
            {changePct >= 0 ? '▲' : '▼'} {Math.abs(changePct).toFixed(2)}%
          </span>
        </div>
        {/* Time range selector */}
        <div className="flex items-center gap-1">
          {TIME_RANGES.map(range => (
            <button
              key={range.label}
              onClick={() => handleRangeChange(range)}
              className={`px-2 py-0.5 rounded text-[9px] font-mono tracking-wider transition-all ${
                activeRange === range.label
                  ? 'bg-[#00f2ff]/8 text-[#00f2ff] border border-[#00f2ff]/15'
                  : 'text-slate-600 hover:text-slate-400 border border-transparent'
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chart */}
      <div className="flex-1 min-h-0 relative">
        {candles.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <div className="h-8 w-8 rounded-full border border-[#00f2ff]/15 flex items-center justify-center">
                <div className="h-3 w-3 rounded-full border-2 border-transparent border-t-[#00f2ff] animate-spin" />
              </div>
              <span className="text-[10px] font-mono text-slate-600 tracking-wider">Loading chart data...</span>
            </div>
          </div>
        )}
        <div ref={containerRef} className="w-full h-full" />
      </div>

      {/* OHLC stats */}
      {stats && (
        <div className="grid grid-cols-4 gap-2 px-4 py-2 border-t border-white/[0.04]">
          {[
            { label: 'OPEN', value: stats.open },
            { label: 'HIGH', value: stats.high },
            { label: 'LOW', value: stats.low },
            { label: 'CLOSE', value: stats.close },
          ].map(s => (
            <div key={s.label} className="text-center">
              <span className="text-[8px] font-mono text-slate-600 tracking-wider block">{s.label}</span>
              <span className="text-xs font-bold font-mono text-slate-300 tabular-nums">{s.value.toFixed(2)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
