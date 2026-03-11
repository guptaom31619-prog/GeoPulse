'use client';

import { useEffect, useRef, useMemo } from 'react';
import { createChart, CandlestickSeries, type IChartApi, type UTCTimestamp, ColorType } from 'lightweight-charts';
import type { CandlePoint } from '@/hooks/useMarketData';

interface CandlestickChartProps {
  candles: CandlePoint[];
  display: string;
  changePct: number;
}

export default function CandlestickChart({ candles, display, changePct }: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  const stats = useMemo(() => {
    if (candles.length === 0) return null;
    const last = candles[candles.length - 1];
    const high = Math.max(...candles.map(c => c.high));
    const low = Math.min(...candles.map(c => c.low));
    return {
      open: last.open,
      high,
      low,
      close: last.close,
    };
  }, [candles]);

  useEffect(() => {
    if (!containerRef.current) return;

    const chart = createChart(containerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#64748b',
        fontSize: 10,
        fontFamily: 'JetBrains Mono, monospace',
      },
      grid: {
        vertLines: { color: 'rgba(255,255,255,0.03)' },
        horzLines: { color: 'rgba(255,255,255,0.03)' },
      },
      crosshair: {
        vertLine: { color: 'rgba(0,212,255,0.3)', labelBackgroundColor: '#0a0e1a' },
        horzLine: { color: 'rgba(0,212,255,0.3)', labelBackgroundColor: '#0a0e1a' },
      },
      rightPriceScale: {
        borderColor: 'rgba(255,255,255,0.06)',
      },
      timeScale: {
        borderColor: 'rgba(255,255,255,0.06)',
        timeVisible: true,
      },
      width: containerRef.current.clientWidth,
      height: containerRef.current.clientHeight,
    });

    const series = chart.addSeries(CandlestickSeries, {
      upColor: '#22c55e',
      downColor: '#ef4444',
      borderUpColor: '#22c55e',
      borderDownColor: '#ef4444',
      wickUpColor: '#22c55e80',
      wickDownColor: '#ef444480',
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

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-white">{display}</span>
        </div>
        <span
          className="text-sm font-bold font-mono"
          style={{ color: changePct >= 0 ? '#22c55e' : '#ef4444' }}
        >
          {changePct >= 0 ? '▲' : '▼'} {Math.abs(changePct).toFixed(2)}%
        </span>
      </div>

      {/* Chart */}
      <div ref={containerRef} className="flex-1 min-h-0" />

      {/* OHLC stats */}
      {stats && (
        <div className="grid grid-cols-4 gap-2 px-4 py-2 border-t border-white/[0.06]">
          {[
            { label: 'OPEN', value: stats.open },
            { label: 'HIGH', value: stats.high },
            { label: 'LOW', value: stats.low },
            { label: 'CLOSE', value: stats.close },
          ].map(s => (
            <div key={s.label} className="text-center">
              <span className="text-[8px] font-mono text-slate-600 tracking-wider block">{s.label}</span>
              <span className="text-xs font-bold font-mono text-slate-300">{s.value.toFixed(2)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
