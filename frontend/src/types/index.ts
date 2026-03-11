export interface GeoEvent {
  id: string;
  title: string;
  description: string;
  source_url: string;
  source_name: string;
  latitude: number;
  longitude: number;
  country: string;
  region: string;
  category: EventCategory;
  sentiment_score: number;
  sentiment_label: 'positive' | 'negative' | 'neutral';
  severity: number;
  tension_score: number;
  event_date: string;
  created_at: string;
  is_active: boolean;
}

export type EventCategory =
  | 'conflict'
  | 'diplomacy'
  | 'economy'
  | 'environment'
  | 'politics'
  | 'humanitarian'
  | 'technology'
  | 'health';

export interface TensionIndex {
  id: string;
  region: string;
  score: number;
  previous_score: number;
  change_percentage: number;
  contributing_factors: string[];
  calculated_at: string;
  period: string;
}

export interface GlobeData {
  events: GeoEvent[];
  tension_indices: TensionIndex[];
  global_tension_score: number;
}

export interface EventListResponse {
  events: GeoEvent[];
  total: number;
  page: number;
  per_page: number;
}

export interface RegionData {
  name: string;
  tension_score: number;
  event_count: number;
  trend: 'rising' | 'falling' | 'stable';
}

export interface GlobePoint {
  lat: number;
  lng: number;
  size: number;
  color: string;
  event: GeoEvent;
}

export interface ArcData {
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  color: string;
}

export const CATEGORY_COLORS: Record<EventCategory, string> = {
  conflict: '#ef4444',
  diplomacy: '#3b82f6',
  economy: '#f59e0b',
  environment: '#22c55e',
  politics: '#8b5cf6',
  humanitarian: '#ec4899',
  technology: '#06b6d4',
  health: '#14b8a6',
};

export const SEVERITY_COLORS = {
  low: '#22c55e',
  medium: '#f59e0b',
  high: '#ef4444',
  critical: '#dc2626',
} as const;

export function getSeverityColor(severity: number): string {
  if (severity <= 3) return SEVERITY_COLORS.low;
  if (severity <= 6) return SEVERITY_COLORS.medium;
  if (severity <= 8) return SEVERITY_COLORS.high;
  return SEVERITY_COLORS.critical;
}

export function getSentimentColor(score: number): string {
  if (score > 0.3) return '#22c55e';
  if (score < -0.3) return '#ef4444';
  return '#f59e0b';
}
