export type City = 'Newport Beach' | 'Costa Mesa' | 'Irvine';

export type CityFilter = 'All' | City;

export type EventCategory = 'police' | 'air' | 'fire' | 'traffic' | 'manual';

export type CategoryFilter = 'all' | EventCategory;

export type TimeFilter = 'live' | '24h' | '7d';

export type MapStyleId = 'carto-dark' | 'carto-voyager' | 'osm';

export type SideTab = 'feed' | 'audio';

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
  notes: string;
  isDemo: boolean;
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

export interface MapTileConfig {
  id: MapStyleId;
  label: string;
  url: string;
  attribution: string;
  subdomains?: string;
  maxZoom: number;
}
