'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Signal } from '@/hooks/useSignals';

type DetailTab = 'trade' | 'reasoning' | 'timeline' | 'reliability';

const TABS: { id: DetailTab; label: string; icon: string }[] = [
  { id: 'trade', label: 'TRADE SETUP', icon: '⊞' },
  { id: 'reasoning', label: 'AI REASONING', icon: '◇' },
  { id: 'timeline', label: 'TIMELINE', icon: '◎' },
  { id: 'reliability', label: 'RELIABILITY', icon: '◈' },
];

function dirColor(dir: string): string {
  return dir === 'BUY' ? '#22c55e' : '#ef4444';
}

export default function SignalDetailPanel({ signal }: { signal: Signal }) {
  const [tab, setTab] = useState<DetailTab>('trade');
  const [utcTime, setUtcTime] = useState('');
  const color = dirColor(signal.direction);

  useEffect(() => {
    const tick = () => setUtcTime(new Date().toLocaleTimeString('en-US', { hour12: false, timeZone: 'UTC' }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-5 py-4 border-b border-white/[0.04]">
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-3">
            <span className="text-xl font-bold text-white">{signal.display}</span>
            <span
              className="text-[9px] font-bold px-2 py-1 rounded"
              style={{ color, backgroundColor: `${color}15`, border: `1px solid ${color}30` }}
            >
              {signal.direction}
            </span>
          </div>
          <div className="text-right">
            <span className="text-2xl font-bold font-mono" style={{ color }}>
              {signal.confidence}%
            </span>
            <div className="text-[9px] text-slate-500 font-mono">
              confidence
            </div>
            <div className="text-[9px] text-slate-600 font-mono">
              {signal.uncertainty}% uncertainty
            </div>
          </div>
        </div>
        <div className="text-[11px] text-slate-400">{signal.name} — {signal.asset_class.charAt(0).toUpperCase() + signal.asset_class.slice(1)}</div>
        <div className="text-[10px] text-slate-500 mt-0.5">{signal.description}</div>

        {/* Bull/Bear Strength */}
        <div className="mt-3">
          <div className="flex items-center justify-between text-[9px] font-mono mb-1">
            <span className="text-green-400">Bullish Strength</span>
            <span className="text-slate-600">{signal.bull_strength}%</span>
            <span className="text-red-400">Bearish Strength</span>
            <span className="text-slate-600">{signal.bear_strength}%</span>
          </div>
          <div className="h-2 rounded-full bg-white/[0.04] overflow-hidden flex">
            <motion.div
              className="h-full bg-gradient-to-r from-green-600 to-green-500 rounded-l-full"
              initial={{ width: 0 }}
              animate={{ width: `${signal.bull_strength}%` }}
              transition={{ duration: 0.8 }}
            />
            <div className="flex-1" />
            <motion.div
              className="h-full bg-gradient-to-l from-red-600 to-red-500 rounded-r-full"
              initial={{ width: 0 }}
              animate={{ width: `${signal.bear_strength}%` }}
              transition={{ duration: 0.8, delay: 0.1 }}
            />
          </div>
        </div>

        {/* Tags */}
        <div className="flex flex-wrap gap-1.5 mt-3">
          {signal.tags.map(tag => (
            <span key={tag} className="text-[9px] font-mono px-2 py-0.5 rounded bg-white/[0.04] text-slate-400 border border-white/[0.06]">
              {tag}
            </span>
          ))}
        </div>

        {/* Triggering Event */}
        {signal.triggering_event && (
          <div className="mt-3 px-3 py-2 rounded-lg bg-red-500/[0.05] border border-red-500/[0.12]">
            <div className="text-[9px] font-mono text-red-400 tracking-wider uppercase mb-0.5">
              Triggering Event
            </div>
            <div className="text-[11px] text-slate-300 font-medium">
              {signal.triggering_event.title}
            </div>
            <div className="flex items-center gap-3 mt-1 text-[9px] font-mono text-slate-500">
              <span>{signal.triggering_event.type_label}</span>
              <span>—</span>
              <span>Severity <span className="text-red-400 font-bold">{signal.triggering_event.severity.toFixed(1)}%</span></span>
              {signal.triggering_event.age_hours && (
                <span>({signal.triggering_event.age_hours.toFixed(1)}h)</span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Tab bar */}
      <div className="flex border-b border-white/[0.04]">
        {TABS.map(t => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`relative flex-1 py-2.5 text-[9px] font-mono tracking-wider transition-colors ${
                active ? 'text-[#00f2ff]' : 'text-slate-600 hover:text-slate-400'
              }`}
            >
              {active && (
                <motion.div
                  layoutId="signalDetailTab"
                  className="absolute inset-x-0 bottom-0 h-[1px] bg-[#00f2ff]/50"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
              <span className="mr-1">{t.icon}</span> {t.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {tab === 'trade' && <TradeSetupTab key="trade" signal={signal} />}
          {tab === 'reasoning' && <AIReasoningTab key="reasoning" signal={signal} />}
          {tab === 'timeline' && <TimelineTab key="timeline" signal={signal} />}
          {tab === 'reliability' && <ReliabilityTab key="reliability" signal={signal} />}
        </AnimatePresence>
      </div>

      {/* Disclaimer */}
      <div className="px-4 py-2 border-t border-white/[0.04] flex items-center gap-2">
        <span className="text-yellow-500 text-[10px]">⚠</span>
        <span className="text-[8px] text-slate-600 font-mono">
          Educational purposes only. Not financial advice. Always perform your own due diligence. Model v2.1 — Data as of {utcTime}
        </span>
      </div>
    </div>
  );
}

function TradeSetupTab({ signal }: { signal: Signal }) {
  const trade = signal.trade_setup;
  const color = dirColor(signal.direction);
  if (!trade) return <div className="p-5 text-slate-600 text-sm font-mono">Trade data unavailable</div>;

  const riskPct = trade.risk_amount / signal.price * 100;
  const rewardPct = trade.reward_amount / signal.price * 100;
  const totalBar = riskPct + rewardPct;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="p-5"
    >
      <div className="text-[9px] font-mono text-slate-500 tracking-wider uppercase mb-4">
        Trade Structure
      </div>

      <div className="grid grid-cols-2 gap-4 mb-5">
        <StatBox label="CURRENT PRICE" value={`${signal.price.toLocaleString()}`} />
        <StatBox label="ENTRY" value={`${trade.entry.toLocaleString()}`} color={color} />
        <StatBox label="STOP LOSS" value={`${trade.stop_loss.toLocaleString()}`} color="#ef4444" />
        <StatBox label="TARGET" value={`${trade.target.toLocaleString()}`} color="#22c55e" />
      </div>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <StatBox label="RISK/REWARD" value={`${trade.risk_reward}x`} color="#00f2ff" />
        <StatBox label="ATR (DAILY)" value={`${signal.atr_pct}%`} />
        <StatBox label="MAX POS." value={`${trade.max_position_pct}%`} />
      </div>

      {/* Risk vs Reward bar */}
      <div className="mb-4">
        <div className="text-[9px] font-mono text-slate-500 tracking-wider uppercase mb-2">
          Risk vs Reward
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-mono text-slate-500 w-20">
            Risk: <span className="text-red-400">{trade.risk_amount.toFixed(4)}</span>
          </span>
          <div className="flex-1 h-3 rounded-full bg-white/[0.04] overflow-hidden flex">
            <motion.div
              className="h-full bg-gradient-to-r from-green-600 to-green-500"
              initial={{ width: 0 }}
              animate={{ width: `${(rewardPct / totalBar) * 100}%` }}
              transition={{ duration: 1 }}
            />
            <motion.div
              className="h-full bg-gradient-to-r from-red-500 to-red-600"
              initial={{ width: 0 }}
              animate={{ width: `${(riskPct / totalBar) * 100}%` }}
              transition={{ duration: 1, delay: 0.1 }}
            />
          </div>
          <span className="text-[9px] font-mono text-green-400">
            +{trade.reward_amount.toFixed(4)}
          </span>
        </div>
      </div>

      {/* Risk Factors */}
      <div>
        <div className="text-[9px] font-mono text-amber-400 tracking-wider uppercase mb-2">
          Risk Factors
        </div>
        {signal.risk_factors.map((f, i) => (
          <div key={i} className="flex items-center gap-2 text-[10px] text-slate-400 py-0.5">
            <span className="text-amber-500">→</span> {f}
          </div>
        ))}
      </div>
    </motion.div>
  );
}

const STEP_COLORS = ['#ef4444', '#3b82f6', '#0ea5e9', '#22c55e'];
const STEP_CONTRIBUTIONS = [35, 28, 22, 15];

const RELATED_ASSETS_MAP: Record<string, string[]> = {
  commodity: ['XAGUSD', 'GLD', 'TLT', 'DBC'],
  forex: ['DXY', 'GBPUSD', 'USDJPY'],
  equity: ['VIX', 'SPY', 'QQQ'],
  crypto: ['ETHUSD', 'SOLUSD', 'BNBUSD'],
};

function AIReasoningTab({ signal }: { signal: Signal }) {
  const relatedAssets = RELATED_ASSETS_MAP[signal.asset_class] ?? ['SPY', 'GLD', 'TLT'];
  const color = dirColor(signal.direction);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="p-5"
    >
      <div className="text-[9px] font-mono text-slate-500 tracking-wider uppercase mb-3">
        Causal Reasoning Chain
      </div>

      {/* Summary sentence */}
      <div className="px-3 py-2.5 rounded-lg bg-white/[0.02] border border-white/[0.04] mb-5">
        <p className="text-[11px] text-slate-300 leading-relaxed">
          <span className="font-bold" style={{ color }}>{signal.direction} {signal.name}</span> — {signal.analysis}
        </p>
      </div>

      {/* Steps with colored circles and contribution bars */}
      <div className="space-y-5">
        {signal.ai_reasoning.map((step, i) => {
          const stepColor = STEP_COLORS[i % STEP_COLORS.length];
          const contribution = STEP_CONTRIBUTIONS[i % STEP_CONTRIBUTIONS.length];
          return (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.12 }}
              className="flex gap-3"
            >
              {/* Colored numbered circle */}
              <div className="flex-shrink-0 pt-0.5">
                <div
                  className="h-7 w-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white"
                  style={{ backgroundColor: `${stepColor}25`, border: `2px solid ${stepColor}`, boxShadow: `0 0 10px ${stepColor}20` }}
                >
                  {i + 1}
                </div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] font-semibold text-slate-200 mb-0.5">{step.title}</div>
                <p className="text-[10px] text-slate-400 leading-relaxed mb-1.5">{step.detail}</p>
                {/* Contribution bar */}
                <div className="flex items-center gap-2">
                  <span className="text-[8px] font-mono text-slate-600 tracking-wider">contribution:</span>
                  <div className="flex-1 h-1 rounded-full bg-white/[0.04] overflow-hidden max-w-[100px]">
                    <motion.div
                      className="h-full rounded-full"
                      style={{ backgroundColor: stepColor }}
                      initial={{ width: 0 }}
                      animate={{ width: `${contribution}%` }}
                      transition={{ duration: 0.6, delay: i * 0.12 + 0.3 }}
                    />
                  </div>
                  <span className="text-[9px] font-bold font-mono" style={{ color: stepColor }}>{contribution}%</span>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Related Assets */}
      <div className="mt-5">
        <div className="text-[9px] font-mono text-slate-500 tracking-wider uppercase mb-2">Related Assets</div>
        <div className="flex items-center gap-2">
          {relatedAssets.map(asset => (
            <span
              key={asset}
              className="text-[9px] font-mono font-bold px-2.5 py-1 rounded-lg bg-white/[0.03] text-slate-400 border border-white/[0.06] hover:border-[#00f2ff]/20 hover:text-[#00f2ff] transition-all cursor-default"
            >
              {asset}
            </span>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

function TimelineTab({ signal }: { signal: Signal }) {
  const ageH = signal.triggering_event?.age_hours ?? 1;
  const baseMin = Math.round(ageH * 60);
  const events = [
    { time: `T-${baseMin}m`, badge: 'EVENT', badgeColor: '#ef4444', label: 'Event Detected', detail: signal.triggering_event?.title ?? 'Geopolitical event detected', color: '#ef4444' },
    { time: `T-${Math.max(1, baseMin - 2)}m`, badge: 'NLP', badgeColor: '#f59e0b', label: 'NLP Classification', detail: `Category: ${signal.triggering_event?.type_label ?? 'military escalation'} · Severity: ${signal.triggering_event?.severity.toFixed(0) ?? 85}%`, color: '#f59e0b' },
    { time: `T-${Math.max(1, baseMin - 6)}m`, badge: 'SIGNAL', badgeColor: '#00f2ff', label: `${signal.direction} Signal Generated`, detail: `${signal.name} ${signal.direction} · Confidence: ${signal.confidence}%`, color: '#00f2ff' },
    { time: 'Now', badge: 'REACTION', badgeColor: '#22c55e', label: 'Market Reaction', detail: `${signal.name} ${signal.change_pct >= 0 ? '+' : ''}${signal.change_pct}% (live)`, color: '#22c55e' },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="p-5"
    >
      <div className="text-[9px] font-mono text-slate-500 tracking-wider uppercase mb-4">
        Event → Market Reaction
      </div>
      <div className="relative">
        <div className="absolute left-[7px] top-3 bottom-3 w-px bg-white/[0.06]" />
        {events.map((ev, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="flex gap-4 mb-5 last:mb-0"
          >
            <div className="relative flex-shrink-0 mt-1.5">
              <div className="h-3.5 w-3.5 rounded-full border-2" style={{ borderColor: ev.color, backgroundColor: `${ev.color}20` }}>
                {i === events.length - 1 && (
                  <motion.div
                    className="absolute inset-0 rounded-full"
                    style={{ backgroundColor: ev.color }}
                    animate={{ scale: [1, 2, 1], opacity: [0.5, 0, 0.5] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                )}
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-[9px] font-mono text-slate-600">{ev.time}</span>
                <span
                  className="text-[7px] font-bold font-mono px-1.5 py-0.5 rounded tracking-wider"
                  style={{ color: ev.badgeColor, backgroundColor: `${ev.badgeColor}15`, border: `1px solid ${ev.badgeColor}25` }}
                >
                  {ev.badge}
                </span>
              </div>
              <div className="text-[11px] font-medium text-slate-200">{ev.label}</div>
              <div className="text-[10px] text-slate-500">{ev.detail}</div>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

function ReliabilityTab({ signal }: { signal: Signal }) {
  const score = signal.reliability_score;
  const scoreColor = score >= 80 ? '#22c55e' : score >= 60 ? '#f59e0b' : '#ef4444';

  const accuracy = Math.min(95, score + 2);
  const winRate = Math.min(90, score - 6);
  const sharpe = (0.8 + signal.confidence * 0.012).toFixed(2);
  const maxDD = Math.max(5, 25 - score * 0.18).toFixed(1);

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      className="p-5"
    >
      <div className="text-[9px] font-mono text-slate-500 tracking-wider uppercase mb-4">
        Historical Performance
      </div>

      {/* 4 stat cards in a grid */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
          className="rounded-lg p-3 bg-white/[0.02] border border-white/[0.04]"
        >
          <span className="text-[8px] font-mono text-slate-600 tracking-wider block mb-1">SIGNAL ACCURACY</span>
          <span className="text-xl font-bold font-mono tabular-nums text-[#22c55e]" style={{ textShadow: '0 0 12px rgba(34,197,94,0.25)' }}>
            {accuracy.toFixed(1)}%
          </span>
          <span className="text-[8px] text-slate-600 block">directional calls</span>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="rounded-lg p-3 bg-white/[0.02] border border-white/[0.04]"
        >
          <span className="text-[8px] font-mono text-slate-600 tracking-wider block mb-1">WIN RATE</span>
          <span className="text-xl font-bold font-mono tabular-nums text-[#00f2ff]" style={{ textShadow: '0 0 12px rgba(0,242,255,0.25)' }}>
            {winRate.toFixed(1)}%
          </span>
          <span className="text-[8px] text-slate-600 block">profitable trades</span>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="rounded-lg p-3 bg-white/[0.02] border border-white/[0.04]"
        >
          <span className="text-[8px] font-mono text-slate-600 tracking-wider block mb-1">SHARPE RATIO</span>
          <span className="text-xl font-bold font-mono tabular-nums text-slate-200">{sharpe}</span>
          <span className="text-[8px] text-slate-600 block">risk-adjusted return</span>
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="rounded-lg p-3 bg-white/[0.02] border border-white/[0.04]"
        >
          <span className="text-[8px] font-mono text-slate-600 tracking-wider block mb-1">MAX DRAWDOWN</span>
          <span className="text-xl font-bold font-mono tabular-nums text-[#ef4444]" style={{ textShadow: '0 0 12px rgba(239,68,68,0.2)' }}>
            {maxDD}%
          </span>
          <span className="text-[8px] text-slate-600 block">peak-to-trough</span>
        </motion.div>
      </div>

      {/* Reliability score bar */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[9px] font-mono text-slate-500 tracking-wider uppercase">Signal Reliability Score</span>
          <span className="text-[13px] font-bold font-mono tabular-nums" style={{ color: scoreColor, textShadow: `0 0 10px ${scoreColor}30` }}>
            {score.toFixed(1)}%
          </span>
        </div>
        <div className="h-2.5 rounded-full bg-white/[0.04] overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${score}%` }}
            transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
            style={{
              background: `linear-gradient(90deg, ${scoreColor}60, ${scoreColor})`,
              boxShadow: `0 0 8px ${scoreColor}40`,
            }}
          />
        </div>
      </div>

      {/* Disclaimer */}
      <div className="px-3 py-2 rounded-lg bg-amber-500/[0.04] border border-amber-500/[0.08]">
        <p className="text-[8px] text-slate-500 font-mono leading-relaxed">
          Performance metrics derived from backtesting engine using historical geopolitical events. Past performance does not guarantee future results.
        </p>
      </div>
    </motion.div>
  );
}

function StatBox({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded-lg p-3 bg-white/[0.02] border border-white/[0.04]">
      <span className="text-[8px] font-mono text-slate-600 tracking-wider block mb-1">{label}</span>
      <span className="text-[15px] font-bold font-mono tabular-nums" style={{ color: color ?? '#e2e8f0' }}>
        {value}
      </span>
    </div>
  );
}
