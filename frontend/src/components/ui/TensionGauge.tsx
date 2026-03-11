'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface TensionGaugeProps {
  score: number;
  size?: number;
  label?: string;
  showChange?: boolean;
  change?: number;
}

function getGaugeColor(score: number): string {
  if (score <= 30) return '#22c55e';
  if (score <= 60) return '#eab308';
  if (score <= 80) return '#f97316';
  return '#ef4444';
}

export function TensionGauge({
  score,
  size = 120,
  label,
  showChange,
  change,
}: TensionGaugeProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  const strokeWidth = Math.max(size * 0.08, 3);
  const radius = (size - strokeWidth) / 2 - 2;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * 0.75;
  const offset = mounted ? arcLength * (1 - score / 100) : arcLength;
  const color = getGaugeColor(score);
  const cx = size / 2;
  const cy = size / 2;

  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="overflow-visible"
        >
          {/* Glow filter */}
          <defs>
            <filter id={`glow-${size}`} x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Background track */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="rgba(31,41,55,0.5)"
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeLinecap="round"
            transform={`rotate(135 ${cx} ${cy})`}
          />

          {/* Active arc */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={`${arcLength} ${circumference}`}
            strokeDashoffset={offset}
            strokeLinecap="round"
            transform={`rotate(135 ${cx} ${cy})`}
            filter={`url(#glow-${size})`}
            style={{
              transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4, 0, 0.2, 1), stroke 0.5s ease',
            }}
          />
        </svg>

        {/* Center content */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span
            className="font-mono font-bold text-gray-100 leading-none"
            style={{ fontSize: size * 0.26 }}
          >
            {Math.round(score)}
          </span>
          {showChange && change !== undefined && (
            <span
              className={cn(
                'font-mono flex items-center gap-0.5 leading-none mt-0.5',
                change > 0 ? 'text-red-400' : change < 0 ? 'text-green-400' : 'text-gray-600',
              )}
              style={{ fontSize: Math.max(size * 0.09, 10) }}
            >
              {change > 0 ? '▲' : change < 0 ? '▼' : '–'}
              {Math.abs(change).toFixed(1)}%
            </span>
          )}
        </div>
      </div>

      {label && (
        <span className="text-xs text-gray-400 text-center leading-tight">{label}</span>
      )}
    </div>
  );
}
