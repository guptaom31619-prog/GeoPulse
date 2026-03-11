/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import type { ApiNewsEvent } from '@/hooks/useEventsPolling';

const REGION_COORDS: Record<string, [number, number]> = {
  'North America': [38, -97], 'USA': [38, -97],
  'South America': [-15, -60],
  'Europe': [54, 15],
  'Middle East': [29, 47],
  'East Asia': [35, 103], 'China': [35, 103],
  'Russia': [60, 100],
  'South Asia': [20, 78], 'India': [20, 78],
  'Southeast Asia': [10, 106],
  'Central Asia': [42, 65],
  'Africa': [5, 20],
  'Oceania': [-25, 135],
};

const COUNTRY_TO_REGION: Record<string, string> = {
  'United States of America': 'North America', 'Canada': 'North America', 'Mexico': 'North America',
  'Brazil': 'South America', 'Argentina': 'South America', 'Colombia': 'South America',
  'Chile': 'South America', 'Peru': 'South America', 'Venezuela': 'South America', 'Bolivia': 'South America',
  'United Kingdom': 'Europe', 'France': 'Europe', 'Germany': 'Europe',
  'Italy': 'Europe', 'Spain': 'Europe', 'Poland': 'Europe', 'Ukraine': 'Europe',
  'Netherlands': 'Europe', 'Sweden': 'Europe', 'Norway': 'Europe', 'Finland': 'Europe',
  'Romania': 'Europe', 'Portugal': 'Europe', 'Belgium': 'Europe', 'Greece': 'Europe',
  'Czech Republic': 'Europe', 'Austria': 'Europe', 'Switzerland': 'Europe',
  'Russia': 'Europe', 'Turkey': 'Europe',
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
  'Kazakhstan': 'Central Asia', 'Uzbekistan': 'Central Asia', 'Turkmenistan': 'Central Asia',
  'Australia': 'Oceania', 'New Zealand': 'Oceania',
};

function riskColor(risk: number): string {
  if (risk >= 0.7) return '#ef4444';
  if (risk >= 0.4) return '#f59e0b';
  return '#00f2ff';
}

function gtiToHexColor(gti: number): string {
  if (gti >= 70) return 'rgba(239,68,68,0.70)';
  if (gti >= 50) return 'rgba(239,68,68,0.45)';
  if (gti >= 35) return 'rgba(245,158,11,0.35)';
  if (gti >= 15) return 'rgba(0,242,255,0.15)';
  return 'rgba(0,242,255,0.06)';
}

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

interface ArcData {
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  color: [string, string];
  label: string;
}

interface RegionGTI {
  region: string;
  gti_score: number;
  event_count: number;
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
    bucket.sort((a, b) => b.risk_score - a.risk_score).slice(0, 5).forEach((evt, i) => {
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

function buildArcs(regions: RegionGTI[]): ArcData[] {
  const hotRegions = regions.filter(r => r.gti_score >= 40).sort((a, b) => b.gti_score - a.gti_score);
  const arcs: ArcData[] = [];
  const ARC_COLORS: Record<string, [string, string]> = {
    military: ['rgba(239,68,68,0.6)', 'rgba(239,68,68,0.1)'],
    sanctions: ['rgba(245,158,11,0.6)', 'rgba(245,158,11,0.1)'],
    trade: ['rgba(0,242,255,0.5)', 'rgba(0,242,255,0.1)'],
    diplomatic: ['rgba(34,197,94,0.4)', 'rgba(34,197,94,0.1)'],
  };
  const labels = ['military', 'sanctions', 'trade', 'diplomatic'];
  for (let i = 0; i < hotRegions.length && i < 6; i++) {
    for (let j = i + 1; j < hotRegions.length && j < 6; j++) {
      const a = REGION_COORDS[hotRegions[i].region];
      const b = REGION_COORDS[hotRegions[j].region];
      if (!a || !b) continue;
      const label = labels[(i + j) % labels.length];
      arcs.push({
        startLat: a[0], startLng: a[1],
        endLat: b[0], endLng: b[1],
        color: ARC_COLORS[label] ?? ['rgba(0,242,255,0.3)', 'rgba(0,242,255,0.05)'],
        label,
      });
    }
  }
  return arcs;
}

const FALLBACK_MARKERS: GlobeMarker[] = [
  { lat: 38, lng: -97, color: '#00f2ff', risk: 0.35, sentiment: -0.22, eventType: 'technology_policy', region: 'USA', title: 'Cybersecurity directive issued' },
  { lat: 35, lng: 103, color: '#ef4444', risk: 0.88, sentiment: -0.79, eventType: 'military_conflict', region: 'China', title: 'South China Sea standoff' },
  { lat: 60, lng: 100, color: '#ef4444', risk: 0.91, sentiment: -0.85, eventType: 'military_conflict', region: 'Russia', title: 'Eastern Ukraine operations' },
  { lat: 54, lng: 15, color: '#f59e0b', risk: 0.52, sentiment: -0.41, eventType: 'diplomacy', region: 'Europe', title: 'NATO reinforcement deployments' },
  { lat: 29, lng: 47, color: '#ef4444', risk: 0.94, sentiment: -0.92, eventType: 'military_conflict', region: 'Middle East', title: 'Gaza conflict intensifies' },
  { lat: 20, lng: 78, color: '#f59e0b', risk: 0.46, sentiment: -0.30, eventType: 'trade_policy', region: 'India', title: 'Trade tariff negotiations' },
];

function buildTooltip(m: GlobeMarker): string {
  const riskPct = (m.risk * 100).toFixed(0);
  const sentColor = m.sentiment > 0 ? '#22c55e' : m.sentiment < -0.3 ? '#ef4444' : '#f59e0b';
  const evtLabel = m.eventType.replace(/_/g, ' ');
  return `
    <div style="background:linear-gradient(135deg,rgba(0,8,32,0.95),rgba(3,7,15,0.95));backdrop-filter:blur(20px);padding:14px 18px;border-radius:10px;border:1px solid ${m.color}30;box-shadow:0 0 30px ${m.color}15,0 8px 32px rgba(0,0,0,0.6);color:#e2e8f0;font-family:ui-monospace,monospace;font-size:12px;max-width:280px;line-height:1.5;">
      <div style="font-weight:700;font-size:13px;margin-bottom:8px;color:#fff;letter-spacing:0.02em;">${m.title}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px 16px;margin-bottom:10px;">
        <div><div style="font-size:9px;color:#475569;text-transform:uppercase;letter-spacing:0.1em;">Type</div><div style="font-size:11px;font-weight:600;text-transform:capitalize;color:#94a3b8;">${evtLabel}</div></div>
        <div><div style="font-size:9px;color:#475569;text-transform:uppercase;letter-spacing:0.1em;">Region</div><div style="font-size:11px;font-weight:600;color:#94a3b8;">${m.region}</div></div>
      </div>
      <div style="display:flex;gap:10px;align-items:center;">
        <div style="background:${m.color}10;border:1px solid ${m.color}25;padding:3px 8px;border-radius:4px;display:flex;align-items:center;gap:4px;">
          <span style="font-size:9px;color:#64748b;text-transform:uppercase;letter-spacing:0.08em;">Risk</span>
          <span style="font-size:13px;font-weight:800;color:${m.color};">${riskPct}%</span>
        </div>
        <div style="background:${sentColor}10;border:1px solid ${sentColor}25;padding:3px 8px;border-radius:4px;display:flex;align-items:center;gap:4px;">
          <span style="font-size:9px;color:#64748b;text-transform:uppercase;letter-spacing:0.08em;">Sent</span>
          <span style="font-size:12px;font-weight:700;color:${sentColor};">${m.sentiment > 0 ? '+' : ''}${m.sentiment.toFixed(2)}</span>
        </div>
      </div>
    </div>`;
}

const GEO_JSON_URL = 'https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json';

interface GlobeVisualizationProps {
  events?: ApiNewsEvent[];
  regions?: RegionGTI[];
  onCountryClick?: (country: string, region: string) => void;
  onMarkerClick?: (marker: GlobeMarker) => void;
}

export default function GlobeVisualization({ events, regions, onMarkerClick }: GlobeVisualizationProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<any>(null);
  const [isReady, setIsReady] = useState(false);
  const onClickRef = useRef(onMarkerClick);
  onClickRef.current = onMarkerClick;

  const markers = events && events.length > 0 ? eventsToMarkers(events) : FALLBACK_MARKERS;
  const arcs = useMemo(() => buildArcs(regions ?? []), [regions]);

  const gtiMap = useMemo(() => {
    const m: Record<string, number> = {};
    if (regions) for (const r of regions) m[r.region] = r.gti_score;
    return m;
  }, [regions]);

  const handlePointClick = useCallback((point: any) => {
    if (point && onClickRef.current) onClickRef.current(point as GlobeMarker);
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;
    let destroyed = false;
    let instance: any = null;

    const init = async () => {
      const [GlobeGLModule, THREE] = await Promise.all([
        import('globe.gl'),
        import('three'),
      ]);
      const GlobeGL = GlobeGLModule.default;

      if (destroyed || !containerRef.current) return;

      let hexData: any[] = [];
      try {
        const topojsonModule = await import('topojson-client');
        const res = await fetch(GEO_JSON_URL);
        const world = await res.json();
        if (world.objects && world.objects.countries) {
          const countries = topojsonModule.feature(world, world.objects.countries);
          hexData = (countries as any).features ?? [];
        }
      } catch {
        hexData = [];
      }

      if (destroyed || !containerRef.current) return;
      const { clientWidth: w, clientHeight: h } = containerRef.current;

      const g: any = new GlobeGL(containerRef.current);
      instance = g
        .globeImageUrl('//unpkg.com/three-globe/example/img/earth-night.jpg')
        .bumpImageUrl('//unpkg.com/three-globe/example/img/earth-topology.png')
        .backgroundImageUrl('//unpkg.com/three-globe/example/img/night-sky.png')
        .atmosphereColor('#0088ff')
        .atmosphereAltitude(0.25)
        .showGraticules(false)
        .width(w)
        .height(h);

      // Hex polygon tessellation — cast to any for methods not in TS defs
      g.hexPolygonsData(hexData)
        .hexPolygonResolution(3)
        .hexPolygonMargin(0.4)
        .hexPolygonUseDots(false)
        .hexPolygonColor((d: any) => {
          const name = d.properties?.name;
          const region = name ? COUNTRY_TO_REGION[name] : null;
          const gti = region ? gtiMap[region] ?? 0 : 0;
          return gtiToHexColor(gti);
        })
        .hexPolygonAltitude((d: any) => {
          const name = d.properties?.name;
          const region = name ? COUNTRY_TO_REGION[name] : null;
          const gti = region ? gtiMap[region] ?? 0 : 0;
          return 0.002 + gti * 0.0004;
        })
        .hexPolygonLabel((d: any) => {
          const name = d.properties?.name ?? 'Unknown';
          const region = COUNTRY_TO_REGION[name];
          const gti = region ? gtiMap[region]?.toFixed(0) ?? '--' : '--';
          const gc = Number(gti) >= 60 ? '#ef4444' : Number(gti) >= 35 ? '#f59e0b' : '#00f2ff';
          return `<div style="background:rgba(0,8,32,0.95);padding:10px 14px;border-radius:8px;border:1px solid rgba(0,242,255,0.15);box-shadow:0 4px 20px rgba(0,0,0,0.5),0 0 15px rgba(0,242,255,0.08);font-family:ui-monospace,monospace;font-size:11px;color:#e2e8f0;"><div style="font-weight:700;font-size:12px;color:#fff;margin-bottom:4px;">${name}</div><span style="color:#64748b;">Region:</span> <span style="color:#94a3b8;">${region ?? '—'}</span> <span style="margin-left:8px;font-weight:700;color:${gc};">GTI ${gti}</span></div>`;
        });

      // Points layer (event markers)
      g.pointsData([])
        .pointLat((d: any) => d.lat)
        .pointLng((d: any) => d.lng)
        .pointAltitude((d: any) => 0.03 + d.risk * 0.10)
        .pointRadius((d: any) => 0.3 + d.risk * 0.7)
        .pointColor((d: any) => d.color)
        .pointLabel((d: any) => buildTooltip(d as GlobeMarker))
        .onPointClick(handlePointClick)

        // Rings layer (pulsing for high-risk)
        .ringsData([])
        .ringLat((d: any) => d.lat)
        .ringLng((d: any) => d.lng)
        .ringColor((d: any) => {
          const marker = d as GlobeMarker;
          const alpha = marker.risk >= 0.7 ? 0.45 : 0.25;
          const hx = marker.color.replace('#', '');
          const rv = parseInt(hx.substring(0, 2), 16);
          const gv = parseInt(hx.substring(2, 4), 16);
          const bv = parseInt(hx.substring(4, 6), 16);
          return `rgba(${rv},${gv},${bv},${alpha})`;
        })
        .ringMaxRadius(5)
        .ringPropagationSpeed(2)
        .ringRepeatPeriod(1800)

        // Arc lines between high-tension regions
        .arcsData([])
        .arcStartLat((d: any) => d.startLat)
        .arcStartLng((d: any) => d.startLng)
        .arcEndLat((d: any) => d.endLat)
        .arcEndLng((d: any) => d.endLng)
        .arcColor((d: any) => d.color)
        .arcAltitude(0.12)
        .arcStroke(0.4)
        .arcDashLength(0.5)
        .arcDashGap(0.25)
        .arcDashAnimateTime(4000)
        .arcLabel((d: any) => {
          const label = (d as ArcData).label;
          const colors: Record<string, string> = { military: '#ef4444', sanctions: '#f59e0b', trade: '#00f2ff', diplomatic: '#22c55e' };
          const c = colors[label] ?? '#00f2ff';
          return `<div style="background:rgba(0,8,32,0.95);padding:5px 10px;border-radius:5px;border:1px solid ${c}25;font-family:ui-monospace,monospace;font-size:9px;color:${c};text-transform:uppercase;letter-spacing:0.12em;">${label}</div>`;
        });

      globeRef.current = g;

      const controls = instance.controls();
      if (controls) {
        controls.autoRotate = true;
        controls.autoRotateSpeed = 0.3;
        controls.enableDamping = true;
        controls.dampingFactor = 0.1;
        controls.minDistance = 180;
        controls.maxDistance = 500;
        controls.rotateSpeed = 0.5;
        controls.zoomSpeed = 0.7;
      }

      const scene = instance.scene();
      if (scene) {
        scene.add(new THREE.AmbientLight(0x112244, 0.6));
        const d1 = new THREE.DirectionalLight(0x4488cc, 0.8);
        d1.position.set(1, 1, 1);
        scene.add(d1);
        const d2 = new THREE.DirectionalLight(0x112266, 0.4);
        d2.position.set(-1, -0.5, -1);
        scene.add(d2);
        const p1 = new THREE.PointLight(0x00aaff, 0.3, 400);
        p1.position.set(0, 200, 100);
        scene.add(p1);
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

  useEffect(() => {
    if (!globeRef.current || !isReady) return;
    globeRef.current.pointsData(markers);
    globeRef.current.ringsData(markers.filter(m => m.risk >= 0.5));
    globeRef.current.arcsData(arcs);
  }, [markers, arcs, isReady]);

  useEffect(() => {
    if (!globeRef.current || !isReady) return;
    globeRef.current
      .hexPolygonColor((d: any) => {
        const name = d.properties?.name;
        const region = name ? COUNTRY_TO_REGION[name] : null;
        const gti = region ? gtiMap[region] ?? 0 : 0;
        return gtiToHexColor(gti);
      })
      .hexPolygonAltitude((d: any) => {
        const name = d.properties?.name;
        const region = name ? COUNTRY_TO_REGION[name] : null;
        const gti = region ? gtiMap[region] ?? 0 : 0;
        return 0.002 + gti * 0.0004;
      });
  }, [gtiMap, isReady]);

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
    <div className="absolute inset-0 bg-[#03070f]">
      {/* Atmospheric glow layers */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: 'radial-gradient(ellipse at 50% 45%, rgba(0,60,180,0.08) 0%, rgba(0,20,80,0.04) 35%, transparent 65%)',
      }} />
      <div className="absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 pointer-events-none" style={{
        width: '90vmin', height: '90vmin', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(0,120,255,0.08) 0%, rgba(0,60,200,0.04) 30%, rgba(100,0,255,0.02) 50%, transparent 70%)',
        filter: 'blur(60px)',
      }} />
      {/* Inner glow ring */}
      <div className="absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 pointer-events-none" style={{
        width: '55vmin', height: '55vmin', borderRadius: '50%',
        background: 'radial-gradient(circle, rgba(0,180,255,0.06) 0%, transparent 60%)',
        filter: 'blur(30px)',
      }} />
      {/* Vignette */}
      <div className="absolute inset-0 pointer-events-none" style={{
        background: 'radial-gradient(ellipse at 50% 48%, transparent 35%, rgba(3,7,15,0.7) 100%)',
      }} />

      <div ref={containerRef} className="w-full h-full" />

      {/* Holographic scan line */}
      <div className="absolute inset-0 pointer-events-none globe-scan-line" />
      <div className="absolute inset-0 scanline-overlay" />

      {!isReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#03070f]">
          <div className="flex flex-col items-center gap-4">
            <div className="relative h-20 w-20">
              <div className="absolute inset-0 animate-spin rounded-full border-2 border-transparent border-t-[#00f2ff] border-r-[#0066cc]" style={{ animationDuration: '2s' }} />
              <div className="absolute inset-2 animate-spin rounded-full border-2 border-transparent border-b-[#00f2ff] border-l-[#0066cc]" style={{ animationDirection: 'reverse', animationDuration: '1.5s' }} />
              <div className="absolute inset-4 animate-spin rounded-full border border-transparent border-t-[#00f2ff]/30" style={{ animationDuration: '3s' }} />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="h-2 w-2 rounded-full bg-[#00f2ff] pulse-glow" />
              </div>
            </div>
            <div className="flex flex-col items-center gap-1">
              <span className="text-xs text-slate-500 font-mono tracking-[0.3em] uppercase">Initializing Globe</span>
              <span className="text-[9px] text-slate-700 font-mono tracking-wider">Loading geopolitical data...</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export type { GlobeMarker };
