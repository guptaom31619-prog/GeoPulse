import { api } from '@/lib/api';
import type {
  GlobeData,
  EventListResponse,
  GeoEvent,
  TensionIndex,
  RegionData,
} from '@/types';

export const globeService = {
  async getGlobeData(): Promise<GlobeData> {
    const { data } = await api.get<GlobeData>('/globe/data');
    return data;
  },

  async getRegions(): Promise<RegionData[]> {
    const { data } = await api.get<RegionData[]>('/globe/regions');
    return data;
  },

  async getRegionDetail(
    region: string
  ): Promise<{ events: GeoEvent[]; tension: TensionIndex }> {
    const { data } = await api.get(`/globe/regions/${encodeURIComponent(region)}`);
    return data;
  },

  async getEvents(params?: {
    page?: number;
    per_page?: number;
    region?: string;
    category?: string;
  }): Promise<EventListResponse> {
    const { data } = await api.get<EventListResponse>('/events/', { params });
    return data;
  },

  async getEvent(id: string): Promise<GeoEvent> {
    const { data } = await api.get<GeoEvent>(`/events/${id}`);
    return data;
  },

  async getRecentEvents(hours: number = 24): Promise<GeoEvent[]> {
    const { data } = await api.get<GeoEvent[]>('/events/recent/', {
      params: { hours },
    });
    return data;
  },

  async ingestNews(payload: {
    text: string;
    source_name: string;
    url?: string;
  }): Promise<{ event: GeoEvent; processing_time_ms: number }> {
    const { data } = await api.post('/events/ingest', payload);
    return data;
  },
};
