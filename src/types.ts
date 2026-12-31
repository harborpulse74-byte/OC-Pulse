export type City = 'Newport Beach' | 'Costa Mesa' | 'Irvine';

export type CityFilter = 'All' | City;

export type EventCategory = 'police' | 'air' | 'fire' | 'traffic' | 'manual';

export type CategoryFilter = 'all' | EventCategory;

export type TimeFilter = 'live' | '24h' | '7d';

export type MapStyleId = 'carto-dark' | 'carto-voyager' | 'osm';

export type SideTab = 'feed' | 'audio';

export type EventOrigin = 'live' | 'manual' | 'demo';

export interface CivicEvent {
  id: string;
  title: string;
  category: EventCategory;
  city: City;
  neighborhood: string;
  lat: number;
  lng: number;
  timestamp: number; // epoch ms
  source: string;
  sourceUrl?: string;
  notes: string;
  isDemo: boolean;
  origin?: EventOrigin;
  isActiveNow?: boolean;
  isScheduled?: boolean;
}

export interface WeatherAlert {
  id: string;
  event: string;
  severity: string;
  headline: string;
  description: string;
  areaDesc: string;
  sent: number;
  expires: number | null;
  url: string;
}

export interface FireCallEntry {
  id: string;
  nature: string;
  code: string;
  location: string;
  city: string;
  timestamp: number;
  callDate: string;
  callTime: string;
}

export interface FeedSourceStatus {
  id: 'cmpd' | 'cmfd' | 'cnb_traffic' | 'cnb_evac' | 'nb_news' | 'caltrans' | 'nws' | 'usgs';
  label: string;
  coverage: string;
  status: 'idle' | 'loading' | 'ok' | 'error';
  count: number;
  error?: string;
}

export interface LiveFeedCache {
  fetchedAt: number;
  events: CivicEvent[];
  weatherAlerts: WeatherAlert[];
  fireCalls: FireCallEntry[];
  statuses: FeedSourceStatus[];
}

export interface SightingPreset {
  id: string;
  label: string;
  title: string;
  category: EventCategory;
  defaultNotes: string;
}

export interface ScannerAgencyStatus {
  id: string;
  agency: string;
  city: City;
  system: string;
  statusLabel: string;
  detail: string;
}

export interface CustomStreamSlot {
  id: string;
  label: string;
  description: string;
  url: string;
  formatHint: string;
}

export interface OfficialPortalLink {
  id: string;
  name: string;
  coverage: string;
  note: string;
  url: string;
}

export interface MapTileConfig {
  id: MapStyleId;
  label: string;
  url: string;
  attribution: string;
  subdomains?: string;
  maxZoom: number;
}
