/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import type { ApiNewsEvent } from '@/hooks/useEventsPolling';

// ── Region → coordinate mapping ──────────────────────────────────────────────

const REGION_COORDS: Record<string, [number, number]> = {
  'North America': [38, -97],
  'USA': [38, -97],
  'South America': [-15, -60],
  'Europe': [54, 15],
  'Middle East': [29, 47],
  'East Asia': [35, 103],
  'China': [35, 103],
  'Russia': [60, 100],
  'South Asia': [20, 78],
  'India': [20, 78],
  'Southeast Asia': [10, 106],
  'Central Asia': [42, 65],
  'Africa': [5, 20],
  'Oceania': [-25, 135],
};

// ── Risk score → color ───────────────────────────────────────────────────────

function riskColor(risk: number): string {
  if (risk >= 0.7) return '#ef4444';
  if (risk >= 0.4) return '#f59e0b';
  return '#3b82f6';
}

function riskGlowAlpha(risk: number): number {
  if (risk >= 0.7) return 0.5;
  if (risk >= 0.4) return 0.35;
  return 0.2;
}

// ── Marker type fed into globe.gl layers ─────────────────────────────────────

interface GlobeMarker {
  lat: number;
  lng: number;
  color: string;
  risk: number;
  sentiment: number;
  eventType: string;
  region: string;
  title: string;
}

function eventsToMarkers(events: ApiNewsEvent[]): GlobeMarker[] {
  const markers: GlobeMarker[] = [];
  const regionBuckets = new Map<string, ApiNewsEvent[]>();

  for (const evt of events) {
    const region = evt.region ?? 'Unknown';
    if (!regionBuckets.has(region)) regionBuckets.set(region, []);
    regionBuckets.get(region)!.push(evt);
  }

  Array.from(regionBuckets.entries()).forEach(([region, bucket]) => {
    const coords = REGION_COORDS[region];
    if (!coords) return;

    bucket
      .sort((a, b) => b.risk_score - a.risk_score)
      .slice(0, 5)
      .forEach((evt, i) => {
        const jitter = i * 2.5;
        markers.push({
          lat: coords[0] + (i % 2 === 0 ? jitter : -jitter) * 0.4,
          lng: coords[1] + (i % 2 === 0 ? -jitter : jitter) * 0.5,
          color: riskColor(evt.risk_score),
          risk: evt.risk_score,
          sentiment: evt.sentiment_score,
          eventType: evt.event_type,
          region,
          title: evt.title ?? evt.event_type,
        });
      });
  });

  return markers;
}

// ── Hardcoded fallback (used when API has no data) ───────────────────────────

const FALLBACK_MARKERS: GlobeMarker[] = [
  { lat: 38, lng: -97, color: '#3b82f6', risk: 0.35, sentiment: -0.22, eventType: 'technology_policy', region: 'USA', title: 'Cybersecurity directive issued' },
  { lat: 35, lng: 103, color: '#ef4444', risk: 0.88, sentiment: -0.79, eventType: 'military_conflict', region: 'China', title: 'South China Sea standoff' },
  { lat: 60, lng: 100, color: '#ef4444', risk: 0.91, sentiment: -0.85, eventType: 'military_conflict', region: 'Russia', title: 'Eastern Ukraine operations' },
  { lat: 54, lng: 15, color: '#f59e0b', risk: 0.52, sentiment: -0.41, eventType: 'diplomacy', region: 'Europe', title: 'NATO reinforcement deployments' },
  { lat: 29, lng: 47, color: '#ef4444', risk: 0.94, sentiment: -0.92, eventType: 'military_conflict', region: 'Middle East', title: 'Gaza conflict intensifies' },
  { lat: 20, lng: 78, color: '#f59e0b', risk: 0.46, sentiment: -0.30, eventType: 'trade_policy', region: 'India', title: 'Trade tariff negotiations' },
];

// ── Tooltip builder ──────────────────────────────────────────────────────────

function buildTooltip(m: GlobeMarker): string {
  const riskPct = (m.risk * 100).toFixed(0);
  const sentColor = m.sentiment > 0 ? '#22c55e' : m.sentiment < -0.3 ? '#ef4444' : '#f59e0b';
  const evtLabel = m.eventType.replace(/_/g, ' ');

  return `
    <div style="
      background: linear-gradient(135deg, rgba(8,10,30,0.96), rgba(15,20,50,0.96));
      backdrop-filter: blur(16px);
      padding: 14px 18px;
      border-radius: 12px;
      border: 1px solid ${m.color}40;
      box-shadow: 0 0 24px ${m.color}18, 0 8px 32px rgba(0,0,0,0.5);
      color: #e2e8f0;
      font-family: system-ui, -apple-system, sans-serif;
      font-size: 13px;
      max-width: 300px;
      line-height: 1.5;
    ">
      <div style="font-weight:700; font-size:14px; margin-bottom:8px; color:#fff;">
        ${m.title}
      </div>

      <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px 16px; margin-bottom:10px;">
        <div>
          <div style="font-size:10px; color:#64748b; text-transform:uppercase; letter-spacing:0.08em;">Event Type</div>
          <div style="font-size:12px; font-weight:600; text-transform:capitalize; color:#cbd5e1;">${evtLabel}</div>
        </div>
        <div>
          <div style="font-size:10px; color:#64748b; text-transform:uppercase; letter-spacing:0.08em;">Region</div>
          <div style="font-size:12px; font-weight:600; color:#cbd5e1;">${m.region}</div>
        </div>
      </div>

      <div style="display:flex; gap:12px; align-items:center;">
        <div style="
          background:${m.color}15;
          border:1px solid ${m.color}40;
          padding:4px 10px;
          border-radius:6px;
          display:flex; align-items:center; gap:5px;
        ">
          <span style="font-size:10px; color:#94a3b8; text-transform:uppercase; letter-spacing:0.06em;">Risk</span>
          <span style="font-size:14px; font-weight:800; font-family:monospace; color:${m.color};">${riskPct}%</span>
        </div>
        <div style="
          background:${sentColor}15;
          border:1px solid ${sentColor}40;
          padding:4px 10px;
          border-radius:6px;
          display:flex; align-items:center; gap:5px;
        ">
          <span style="font-size:10px; color:#94a3b8; text-transform:uppercase; letter-spacing:0.06em;">Sentiment</span>
          <span style="font-size:13px; font-weight:700; font-family:monospace; color:${sentColor};">${m.sentiment > 0 ? '+' : ''}${m.sentiment.toFixed(2)}</span>
        </div>
      </div>
    </div>
  `;
}

// ── Component ────────────────────────────────────────────────────────────────

interface GlobeVisualizationProps {
  events?: ApiNewsEvent[];
  onMarkerClick?: (marker: GlobeMarker) => void;
}

export default function GlobeVisualization({ events, onMarkerClick }: GlobeVisualizationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<any>(null);
  const [isReady, setIsReady] = useState(false);
  const onClickRef = useRef(onMarkerClick);
  onClickRef.current = onMarkerClick;

  const markers = events && events.length > 0 ? eventsToMarkers(events) : FALLBACK_MARKERS;

  const handlePointClick = useCallback((point: any) => {
    if (point && onClickRef.current) onClickRef.current(point as GlobeMarker);
  }, []);

  // ── Init globe once ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current) return;

    let destroyed = false;
    let instance: any = null;

    const init = async () => {
      const GlobeGL = (await import('globe.gl')).default;
      if (destroyed || !containerRef.current) return;

      const { clientWidth: w, clientHeight: h } = containerRef.current;

      instance = new GlobeGL(containerRef.current)
        .globeImageUrl('//unpkg.com/three-globe/example/img/earth-night.jpg')
        .bumpImageUrl('//unpkg.com/three-globe/example/img/earth-topology.png')
        .backgroundImageUrl('//unpkg.com/three-globe/example/img/night-sky.png')
        .atmosphereColor('#4f8fff')
        .atmosphereAltitude(0.22)
        .showGraticules(false)
        .width(w)
        .height(h)

        // Points layer
        .pointsData([])
        .pointLat((d: any) => d.lat)
        .pointLng((d: any) => d.lng)
        .pointAltitude((d: any) => 0.01 + d.risk * 0.06)
        .pointRadius((d: any) => 0.4 + d.risk * 0.9)
        .pointColor((d: any) => d.color)
        .pointLabel((d: any) => buildTooltip(d as GlobeMarker))
        .onPointClick(handlePointClick)

        // Rings layer (pulsing for high risk)
        .ringsData([])
        .ringLat((d: any) => d.lat)
        .ringLng((d: any) => d.lng)
        .ringColor((d: any) => {
          const hex = (d as GlobeMarker).color.replace('#', '');
          const r = parseInt(hex.substring(0, 2), 16);
          const g = parseInt(hex.substring(2, 4), 16);
          const b = parseInt(hex.substring(4, 6), 16);
          return `rgba(${r},${g},${b},${riskGlowAlpha((d as GlobeMarker).risk)})`;
        })
        .ringMaxRadius(4)
        .ringPropagationSpeed(3)
        .ringRepeatPeriod(1200);

      globeRef.current = instance;

      const controls = instance.controls();
      if (controls) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.4;
        controls.enableDamping = true;
        controls.dampingFactor = 0.12;
        controls.minDistance = 180;
        controls.maxDistance = 500;
        controls.rotateSpeed = 0.6;
        controls.zoomSpeed = 0.8;
      }

      const scene = instance.scene();
      if (scene) {
        const THREE = await import('three');
        scene.add(new THREE.AmbientLight(0x4466aa, 0.6));
        const dir = new THREE.DirectionalLight(0x88bbff, 0.8);
        dir.position.set(1, 1, 1);
        scene.add(dir);
      }

      setIsReady(true);
    };

    init();
    return () => {
      destroyed = true;
      if (instance) {
        instance.pauseAnimation?.();
        instance._destructor?.();
      }
      globeRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Push marker data when events or globe readiness changes ────────────────
  useEffect(() => {
    if (!globeRef.current || !isReady) return;
    globeRef.current.pointsData(markers);
    globeRef.current.ringsData(markers.filter((m) => m.risk >= 0.6));
  }, [markers, isReady]);

  // ── Resize handler ─────────────────────────────────────────────────────────
  useEffect(() => {
    if (!containerRef.current || !globeRef.current) return;
    const container = containerRef.current;
    const ro = new ResizeObserver(() => {
      globeRef.current?.width(container.clientWidth).height(container.clientHeight);
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [isReady]);

  return (
    <div className="absolute inset-0">
      {/* Radial glow behind globe */}
      <div
        className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        style={{
          width: '70vmin',
          height: '70vmin',
          borderRadius: '50%',
          background: 'radial-gradient(circle, rgba(0,120,255,0.08) 0%, rgba(100,50,200,0.04) 40%, transparent 70%)',
          filter: 'blur(40px)',
        }}
      />

      <div ref={containerRef} className="w-full h-full" />
      <div className="absolute inset-0 scanline-overlay" />

      {!isReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#04060e]">
          <div className="flex flex-col items-center gap-4">
            <div className="relative h-16 w-16">
              <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-[#00d4ff] border-r-[#a855f7]" />
              <div className="absolute inset-2 animate-spin rounded-full border-2 border-transparent border-b-[#00d4ff] border-l-[#a855f7]" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="h-2 w-2 rounded-full bg-[#00d4ff] animate-pulse" />
              </div>
            </div>
            <span className="text-sm text-slate-500 font-mono tracking-widest uppercase">Initializing Globe</span>
          </div>
        </div>
      )}
    </div>
  );
}

export type { GlobeMarker };
