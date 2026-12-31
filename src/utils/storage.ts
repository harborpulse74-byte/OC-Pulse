import type { CivicEvent, CustomStreamSlot, LiveFeedCache, MapStyleId } from '../types';
import { DEFAULT_CUSTOM_SLOTS, buildDemoEvents } from '../data/seed';

const STORAGE_KEYS = {
  events: 'civicpulse_oc_events_v1',
  liveCache: 'civicpulse_oc_live_cache_v1',
  streams: 'civicpulse_oc_streams_v1',
  scratchpad: 'civicpulse_oc_scratchpad_v1',
  mapStyle: 'civicpulse_oc_map_style_v1',
  seeded: 'civicpulse_oc_seeded_v1',
} as const;

export function loadEvents(): CivicEvent[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.events);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        // Keep only personal/demo events here; live feed events are cached separately
        return parsed.filter((e: CivicEvent) => e.origin !== 'live');
      }
    }
    return [];
  } catch {
    return [];
  }
}

export function saveEvents(events: CivicEvent[]): void {
  try {
    const localOnly = events.filter((e) => e.origin !== 'live');
    window.localStorage.setItem(STORAGE_KEYS.events, JSON.stringify(localOnly));
  } catch {
    // Ignore storage quota errors in restricted browsing modes
  }
}

export function loadLiveCache(): LiveFeedCache | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.liveCache);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LiveFeedCache;
    if (!parsed || !Array.isArray(parsed.events)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveLiveCache(cache: LiveFeedCache): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.liveCache, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCustomStreams(): CustomStreamSlot[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.streams);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const hasAnyUrl = parsed.some((s: CustomStreamSlot) => typeof s.url === 'string' && s.url.trim().length > 0);
        if (hasAnyUrl) {
          return parsed.map((s: CustomStreamSlot, i: number) =>
            s.url && s.url.trim().length > 0 ? s : DEFAULT_CUSTOM_SLOTS[i] ?? s
          );
        }
      }
    }
    return DEFAULT_CUSTOM_SLOTS;
  } catch {
    return DEFAULT_CUSTOM_SLOTS;
  }
}

export function saveCustomStreams(slots: CustomStreamSlot[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.streams, JSON.stringify(slots));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadScratchpad(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEYS.scratchpad) ?? '';
  } catch {
    return '';
  }
}

export function saveScratchpad(text: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.scratchpad, text);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadMapStyle(): MapStyleId {
  try {
    const val = window.localStorage.getItem(STORAGE_KEYS.mapStyle);
    if (val === 'carto-dark' || val === 'carto-voyager' || val === 'osm') {
      return val;
    }
    return 'carto-dark';
  } catch {
    return 'carto-dark';
  }
}

export function saveMapStyle(style: MapStyleId): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.mapStyle, style);
  } catch {
    // Ignore storage quota errors
  }
}

export function resetAllLocalData(): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.events, JSON.stringify([]));
    window.localStorage.removeItem(STORAGE_KEYS.liveCache);
    window.localStorage.setItem(STORAGE_KEYS.streams, JSON.stringify(DEFAULT_CUSTOM_SLOTS));
    window.localStorage.setItem(STORAGE_KEYS.scratchpad, '');
    window.localStorage.setItem(STORAGE_KEYS.mapStyle, 'carto-dark');
    window.localStorage.setItem(STORAGE_KEYS.seeded, '1');
  } catch {
    // Ignore storage errors
  }
}

export function loadSampleDemoEvents(): CivicEvent[] {
  return buildDemoEvents(Date.now()).map((e) => ({ ...e, origin: 'demo' }));
}

export function formatRelativeTime(timestamp: number, now: number = Date.now()): string {
  const diffSec = Math.max(0, Math.floor((now - timestamp) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay === 1) return '1d ago';
  if (diffDay < 14) return `${diffDay}d ago`;
  return new Date(timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatFullTimestamp(timestamp: number): string {
  return new Date(timestamp).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function exportLogsAsJson(
  events: CivicEvent[],
  scratchpad: string,
  includeAll: boolean
): number {
  const exportedEvents = includeAll
    ? events
    : events.filter((e) => !e.isDemo && e.origin !== 'live');
  const payload = {
    app: 'CivicPulse OC',
    exportedAt: new Date().toISOString(),
    scope: includeAll ? 'all-events-and-scratchpad' : 'my-logs-only',
    count: exportedEvents.length,
    logs: exportedEvents.map((e) => ({
      ...e,
      isoTimestamp: new Date(e.timestamp).toISOString(),
    })),
    scratchpad: scratchpad || '',
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  anchor.href = url;
  anchor.download = `civicpulse-oc-${includeAll ? 'all' : 'my-logs'}-${dateStamp}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  return exportedEvents.length;
}
