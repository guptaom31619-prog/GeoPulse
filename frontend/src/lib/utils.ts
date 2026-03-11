import type { GlobeData, GeoEvent, TensionIndex } from '@/types';

export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffSecs < 60) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.slice(0, maxLength - 3) + '...';
}

const MOCK_EVENTS: GeoEvent[] = [
  {
    id: '1', title: 'NATO Summit Addresses Eastern European Security',
    description: 'NATO leaders convene to discuss increasing military presence along eastern borders amid rising regional tensions.',
    source_url: 'https://example.com/nato', source_name: 'Reuters',
    latitude: 50.8503, longitude: 4.3517, country: 'Belgium', region: 'Europe',
    category: 'diplomacy', sentiment_score: 0.35, sentiment_label: 'positive',
    severity: 5, tension_score: 42, event_date: new Date(Date.now() - 3600000).toISOString(),
    created_at: new Date().toISOString(), is_active: true,
  },
  {
    id: '2', title: 'Trade Disputes Escalate Between Major Pacific Economies',
    description: 'New tariffs imposed on semiconductor exports spark retaliatory measures across the Pacific.',
    source_url: 'https://example.com/trade', source_name: 'Bloomberg',
    latitude: 39.9042, longitude: 116.4074, country: 'China', region: 'East Asia',
    category: 'economy', sentiment_score: -0.62, sentiment_label: 'negative',
    severity: 7, tension_score: 68, event_date: new Date(Date.now() - 7200000).toISOString(),
    created_at: new Date().toISOString(), is_active: true,
  },
  {
    id: '3', title: 'Armed Conflict Intensifies in Northern Syria',
    description: 'Multiple factions engage in heavy fighting near Aleppo as ceasefire talks collapse.',
    source_url: 'https://example.com/syria', source_name: 'Al Jazeera',
    latitude: 36.2021, longitude: 37.1343, country: 'Syria', region: 'Middle East',
    category: 'conflict', sentiment_score: -0.91, sentiment_label: 'negative',
    severity: 9, tension_score: 89, event_date: new Date(Date.now() - 1800000).toISOString(),
    created_at: new Date().toISOString(), is_active: true,
  },
  {
    id: '4', title: 'Humanitarian Crisis Deepens in East Africa',
    description: 'Drought conditions force millions to seek food assistance across the Horn of Africa.',
    source_url: 'https://example.com/africa', source_name: 'BBC',
    latitude: 9.145, longitude: 40.4897, country: 'Ethiopia', region: 'Africa',
    category: 'humanitarian', sentiment_score: -0.78, sentiment_label: 'negative',
    severity: 8, tension_score: 72, event_date: new Date(Date.now() - 14400000).toISOString(),
    created_at: new Date().toISOString(), is_active: true,
  },
  {
    id: '5', title: 'Climate Summit Yields Breakthrough Agreement',
    description: 'Pacific island nations secure historic climate financing commitment from industrialized nations.',
    source_url: 'https://example.com/climate', source_name: 'Guardian',
    latitude: -18.1416, longitude: 178.4419, country: 'Fiji', region: 'Oceania',
    category: 'environment', sentiment_score: 0.72, sentiment_label: 'positive',
    severity: 4, tension_score: 22, event_date: new Date(Date.now() - 21600000).toISOString(),
    created_at: new Date().toISOString(), is_active: true,
  },
  {
    id: '6', title: 'Cyberattack Targets Critical Infrastructure',
    description: 'Sophisticated state-sponsored attack disrupts energy grid systems across multiple states.',
    source_url: 'https://example.com/cyber', source_name: 'CNN',
    latitude: 38.9072, longitude: -77.0369, country: 'United States', region: 'North America',
    category: 'technology', sentiment_score: -0.55, sentiment_label: 'negative',
    severity: 8, tension_score: 61, event_date: new Date(Date.now() - 5400000).toISOString(),
    created_at: new Date().toISOString(), is_active: true,
  },
  {
    id: '7', title: 'Presidential Election Sparks Mass Protests',
    description: 'Disputed election results lead to widespread demonstrations in major cities across the country.',
    source_url: 'https://example.com/election', source_name: 'AP News',
    latitude: -23.5505, longitude: -46.6333, country: 'Brazil', region: 'South America',
    category: 'politics', sentiment_score: -0.45, sentiment_label: 'negative',
    severity: 6, tension_score: 55, event_date: new Date(Date.now() - 10800000).toISOString(),
    created_at: new Date().toISOString(), is_active: true,
  },
  {
    id: '8', title: 'Border Tensions Rise in Kashmir Region',
    description: 'Military buildup along the Line of Control prompts international concern and calls for de-escalation.',
    source_url: 'https://example.com/kashmir', source_name: 'Times of India',
    latitude: 34.0837, longitude: 74.7973, country: 'India', region: 'South Asia',
    category: 'conflict', sentiment_score: -0.68, sentiment_label: 'negative',
    severity: 7, tension_score: 74, event_date: new Date(Date.now() - 9000000).toISOString(),
    created_at: new Date().toISOString(), is_active: true,
  },
  {
    id: '9', title: 'Peace Negotiations Resume in Central Asia',
    description: 'Long-standing territorial dispute sees renewed diplomatic engagement with UN mediation.',
    source_url: 'https://example.com/peace', source_name: 'Eurasianet',
    latitude: 41.2995, longitude: 69.2401, country: 'Uzbekistan', region: 'Central Asia',
    category: 'diplomacy', sentiment_score: 0.52, sentiment_label: 'positive',
    severity: 3, tension_score: 35, event_date: new Date(Date.now() - 28800000).toISOString(),
    created_at: new Date().toISOString(), is_active: true,
  },
  {
    id: '10', title: 'Disease Outbreak Strains Healthcare Systems',
    description: 'Rapidly spreading respiratory illness overwhelms hospitals in densely populated urban centers.',
    source_url: 'https://example.com/health', source_name: 'WHO',
    latitude: 13.7563, longitude: 100.5018, country: 'Thailand', region: 'Southeast Asia',
    category: 'health', sentiment_score: -0.58, sentiment_label: 'negative',
    severity: 7, tension_score: 48, event_date: new Date(Date.now() - 16200000).toISOString(),
    created_at: new Date().toISOString(), is_active: true,
  },
];

const MOCK_TENSIONS: TensionIndex[] = [
  { id: 't1', region: 'Middle East', score: 82, previous_score: 78, change_percentage: 5.1, contributing_factors: ['conflict', 'humanitarian'], calculated_at: new Date().toISOString(), period: 'daily' },
  { id: 't2', region: 'East Asia', score: 65, previous_score: 60, change_percentage: 8.3, contributing_factors: ['economy', 'technology'], calculated_at: new Date().toISOString(), period: 'daily' },
  { id: 't3', region: 'South Asia', score: 71, previous_score: 74, change_percentage: -4.1, contributing_factors: ['conflict', 'politics'], calculated_at: new Date().toISOString(), period: 'daily' },
  { id: 't4', region: 'Europe', score: 45, previous_score: 42, change_percentage: 7.1, contributing_factors: ['diplomacy', 'politics'], calculated_at: new Date().toISOString(), period: 'daily' },
  { id: 't5', region: 'Africa', score: 68, previous_score: 70, change_percentage: -2.9, contributing_factors: ['humanitarian', 'conflict'], calculated_at: new Date().toISOString(), period: 'daily' },
  { id: 't6', region: 'North America', score: 38, previous_score: 32, change_percentage: 18.8, contributing_factors: ['technology', 'politics'], calculated_at: new Date().toISOString(), period: 'daily' },
  { id: 't7', region: 'South America', score: 52, previous_score: 55, change_percentage: -5.5, contributing_factors: ['politics', 'economy'], calculated_at: new Date().toISOString(), period: 'daily' },
  { id: 't8', region: 'Central Asia', score: 40, previous_score: 44, change_percentage: -9.1, contributing_factors: ['diplomacy'], calculated_at: new Date().toISOString(), period: 'daily' },
  { id: 't9', region: 'Southeast Asia', score: 47, previous_score: 45, change_percentage: 4.4, contributing_factors: ['health', 'economy'], calculated_at: new Date().toISOString(), period: 'daily' },
  { id: 't10', region: 'Oceania', score: 22, previous_score: 25, change_percentage: -12.0, contributing_factors: ['environment'], calculated_at: new Date().toISOString(), period: 'daily' },
];

export function generateMockGlobeData(): GlobeData {
  return {
    events: MOCK_EVENTS,
    tension_indices: MOCK_TENSIONS,
    global_tension_score: 55.2,
  };
}
