'use client';

import { motion, AnimatePresence } from 'framer-motion';
import type { PredictionData } from '@/hooks/usePredictions';

interface MacroRiskPanelProps {
  prediction: PredictionData;
}

function volColor(v: number): string {
  if (v > 0.7) return '#ef4444';
  if (v >= 0.4) return '#f59e0b';
  return '#3b82f6';
}

function biasColor(bias: string): string {
  if (bias === 'bearish') return '#ef4444';
  if (bias === 'bullish') return '#22c55e';
  return '#f59e0b';
}

function riskLevelColor(level: string): string {
  if (level === 'high') return '#ef4444';
  if (level === 'medium') return '#f59e0b';
  return '#3b82f6';
}

function biasIcon(bias: string): string {
  if (bias === 'bearish') return '▼';
  if (bias === 'bullish') return '▲';
  return '◆';
}

const cardVariants = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { delay: i * 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
  }),
};

export default function MacroRiskPanel({ prediction }: MacroRiskPanelProps) {
  const vol = prediction.volatility_spike_probability;
  const vColor = volColor(vol);
  const bColor = biasColor(prediction.market_bias);
  const rColor = riskLevelColor(prediction.macro_risk_level);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.04]">
        <div className="flex items-center gap-2">
          <motion.div
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: '#00f2ff' }}
            animate={{ boxShadow: ['0 0 4px #00f2ff40', '0 0 12px #00f2ff80', '0 0 4px #00f2ff40'] }}
            transition={{ duration: 2, repeat: Infinity }}
          />
          <h2 className="text-xs font-semibold text-slate-300 tracking-[0.15em] uppercase">
            Macro Risk Signal
          </h2>
        </div>
        <span className="text-[9px] font-mono text-[#00f2ff]/40 uppercase tracking-wider">ML ENGINE</span>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* Volatility Spike Probability */}
        <motion.div
          custom={0}
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className="rounded-xl p-4 border"
          style={{
            background: `linear-gradient(135deg, ${vColor}08, ${vColor}03)`,
            borderColor: `${vColor}20`,
          }}
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-mono text-slate-500 tracking-wider uppercase">
              Volatility Spike
            </span>
            <motion.span
              key={vol}
              initial={{ scale: 1.3, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="text-lg font-bold font-mono"
              style={{ color: vColor, textShadow: `0 0 16px ${vColor}60` }}
            >
              {(vol * 100).toFixed(0)}%
            </motion.span>
          </div>

          {/* Animated bar */}
          <div className="h-2 rounded-full bg-white/[0.04] overflow-hidden">
            <motion.div
              className="h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${vol * 100}%` }}
              transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
              style={{
                background: `linear-gradient(90deg, ${vColor}60, ${vColor})`,
                boxShadow: `0 0 12px ${vColor}50, 0 0 4px ${vColor}80`,
              }}
            />
          </div>

          <div className="flex items-center justify-between mt-2">
            <span className="text-[9px] font-mono text-slate-600">LOW</span>
            <span className="text-[9px] font-mono text-slate-600">CRITICAL</span>
          </div>
        </motion.div>

        {/* Market Bias */}
        <motion.div
          custom={1}
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className="rounded-xl p-4 border"
          style={{
            background: `linear-gradient(135deg, ${bColor}08, ${bColor}03)`,
            borderColor: `${bColor}20`,
          }}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-[10px] font-mono text-slate-500 tracking-wider uppercase">
              Market Bias
            </span>
          </div>

          <div className="flex items-center gap-3 mt-2">
            <motion.div
              animate={{
                y: prediction.market_bias === 'bearish' ? [0, 3, 0] : prediction.market_bias === 'bullish' ? [0, -3, 0] : [0, 0, 0],
              }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="text-2xl font-bold"
              style={{ color: bColor, textShadow: `0 0 20px ${bColor}60` }}
            >
              {biasIcon(prediction.market_bias)}
            </motion.div>
            <div>
              <AnimatePresence mode="wait">
                <motion.span
                  key={prediction.market_bias}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 8 }}
                  className="text-base font-bold uppercase tracking-wider block"
                  style={{ color: bColor }}
                >
                  {prediction.market_bias}
                </motion.span>
              </AnimatePresence>
              {prediction.raw_bias_score !== null && (
                <span className="text-[10px] font-mono text-slate-600">
                  Score: {prediction.raw_bias_score.toFixed(3)}
                </span>
              )}
            </div>
          </div>
        </motion.div>

        {/* Macro Risk Level */}
        <motion.div
          custom={2}
          variants={cardVariants}
          initial="hidden"
          animate="visible"
          className="rounded-xl p-4 border relative overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${rColor}08, ${rColor}03)`,
            borderColor: `${rColor}20`,
          }}
        >
          {prediction.macro_risk_level === 'high' && (
            <motion.div
              className="absolute inset-0 rounded-xl"
              animate={{
                boxShadow: [`inset 0 0 20px ${rColor}00`, `inset 0 0 20px ${rColor}15`, `inset 0 0 20px ${rColor}00`],
              }}
              transition={{ duration: 2, repeat: Infinity }}
            />
          )}

          <div className="relative flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono text-slate-500 tracking-wider uppercase block mb-1">
                Macro Risk Level
              </span>
              <AnimatePresence mode="wait">
                <motion.span
                  key={prediction.macro_risk_level}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="text-xl font-black uppercase tracking-widest"
                  style={{ color: rColor, textShadow: `0 0 24px ${rColor}50` }}
                >
                  {prediction.macro_risk_level}
                </motion.span>
              </AnimatePresence>
            </div>

            {/* Severity dots */}
            <div className="flex gap-1.5">
              {[0, 1, 2].map((i) => {
                const active = (prediction.macro_risk_level === 'low' && i === 0) ||
                  (prediction.macro_risk_level === 'medium' && i <= 1) ||
                  (prediction.macro_risk_level === 'high');
                return (
                  <motion.div
                    key={i}
                    className={`h-3 w-3 rounded-full${active && prediction.macro_risk_level === 'high' ? ' tension-pulse' : ''}`}
                    animate={active ? {
                      backgroundColor: rColor,
                      boxShadow: `0 0 8px ${rColor}80`,
                    } : {
                      backgroundColor: 'rgba(100,116,139,0.15)',
                      boxShadow: 'none',
                    }}
                    transition={{ duration: 0.4 }}
                  />
                );
              })}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
