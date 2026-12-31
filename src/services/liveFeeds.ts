import type {
  City,
  CivicEvent,
  FeedSourceStatus,
  FireCallEntry,
  LiveFeedCache,
  WeatherAlert,
} from '../types';
import { CITY_COORDS } from '../data/seed';

const REQUEST_TIMEOUT_MS = 10000;

const CMPD_BASE =
  'https://apps.costamesaca.gov/arcgis/rest/services/GeoCortex/Geocortex_PoliceIncidents2/MapServer';
const CMFD_BASE =
  'https://apps.costamesaca.gov/arcgis/rest/services/GeoCortex/Geocortex_FireIncidents_Public/MapServer';
const CALTRANS_D12_LCS = 'https://cwwp2.dot.ca.gov/data/d12/lcs/lcsStatusD12.json';
const CNB_TRAFFIC_POINTS =
  'https://services2.arcgis.com/IP0gbSweB3ftToLM/arcgis/rest/services/TrafficAdvisoryPointLocations_view/FeatureServer/0/query?where=1%3D1&outFields=*&outSR=4326&f=json';
const CNB_EVAC_STATUS =
  'https://services2.arcgis.com/IP0gbSweB3ftToLM/arcgis/rest/services/EvacuationStatus_view/FeatureServer/1/query?where=1%3D1&outFields=TAG,Status&returnGeometry=false&f=json';
const NWS_OC_ALERTS = 'https://api.weather.gov/alerts/active?zone=CAC059';
const USGS_OC_QUAKES =
  'https://earthquake.usgs.gov/fdsnws/event/1/query?format=geojson&minlatitude=33.40&maxlatitude=33.95&minlongitude=-118.15&maxlongitude=-117.55&orderby=time&limit=20';
const PATCH_NB_RSS = 'https://patch.com/feeds/aol-news/california/newportbeach';

// High-signal CMPD "Past 7 Days" sublayers (avoids cluttering map with routine patrol checks)
const CMPD_LAYERS: { id: number; label: string; isTraffic?: boolean }[] = [
  { id: 39, label: 'Assault/Battery' },
  { id: 40, label: 'Burglary' },
  { id: 42, label: 'Dangerous Weapon' },
  { id: 43, label: 'Disturbance' },
  { id: 44, label: 'Drugs' },
  { id: 45, label: 'DUI' },
  { id: 48, label: 'Robbery' },
  { id: 50, label: 'Theft' },
  { id: 36, label: 'Alarm' },
  { id: 51, label: 'Traffic', isTraffic: true },
];

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = REQUEST_TIMEOUT_MS): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

async function fetchTextWithTimeout(url: string, timeoutMs = REQUEST_TIMEOUT_MS): Promise<string> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      cache: 'no-store',
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.text();
  } finally {
    window.clearTimeout(timer);
  }
}

function parseCmpdDateTime(dateStr?: string, timeStr?: string): number {
  if (!dateStr) return Date.now();
  const parts = dateStr.trim().split('/');
  if (parts.length !== 3) return Date.now();
  const month = Number(parts[0]);
  const day = Number(parts[1]);
  const year = Number(parts[2]);
  const [hh = '12', mm = '0', ss = '0'] = (timeStr || '').trim().split(':');
  // Local browser time on tablet in OC matches agency local time; safe fallback
  const dt = new Date(year, month - 1, day, Number(hh) || 0, Number(mm) || 0, Number(ss) || 0);
  const ms = dt.getTime();
  return Number.isFinite(ms) ? ms : Date.now();
}

function formatNatureTitle(raw: string): string {
  const cleaned = raw.replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Incident';
  return cleaned
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .replace(/\bDui\b/g, 'DUI')
    .replace(/\bRpt\b/g, 'Report')
    .replace(/\bCmmc\b/g, 'CMMC');
}

function isValidOcCoord(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 33.4 &&
    lat <= 34.0 &&
    lng >= -118.2 &&
    lng <= -117.5
  );
}

function closestTriCity(lat: number, lng: number): City {
  const cities: City[] = ['Newport Beach', 'Costa Mesa', 'Irvine'];
  let best: City = 'Costa Mesa';
  let bestDist = Infinity;
  for (const city of cities) {
    const c = CITY_COORDS[city];
    const d = (c.lat - lat) ** 2 + (c.lng - lng) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = city;
    }
  }
  return best;
}

function matchTriCityFromName(name: string): City | null {
  const low = name.toLowerCase();
  if (low.includes('newport')) return 'Newport Beach';
  if (low.includes('costa mesa')) return 'Costa Mesa';
  if (low.includes('irvine')) return 'Irvine';
  return null;
}

interface ArcGisQueryResponse {
  features?: Array<{
    attributes?: Record<string, string | number | null | undefined>;
    geometry?: { x?: number; y?: number };
  }>;
}

async function fetchCmpdEvents(): Promise<CivicEvent[]> {
  const results = await Promise.allSettled(
    CMPD_LAYERS.map(async (layer) => {
      const url = `${CMPD_BASE}/${layer.id}/query?where=City%3D%27COSTA+MESA%27&outFields=ID,CallDate,CallTime,Code,Nature,Location,Agency,Dispo&returnGeometry=true&outSR=4326&resultRecordCount=30&f=json`;
      const data = await fetchJsonWithTimeout<ArcGisQueryResponse>(url);
      return { layer, features: data.features ?? [] };
    })
  );

  const byId = new Map<string, CivicEvent>();
  let succeeded = 0;

  for (const r of results) {
    if (r.status !== 'fulfilled') continue;
    succeeded += 1;
    const { layer, features } = r.value;
    for (const f of features) {
      const a = f.attributes ?? {};
      const x = Number(f.geometry?.x);
      const y = Number(f.geometry?.y);
      if (!isValidOcCoord(y, x)) continue;

      const rawId = String(a.ID ?? '').trim();
      const nature = String(a.Nature ?? layer.label).trim();
      // Skip mundane parking citations to keep the map focused on civic events
      if (layer.isTraffic && /72\s*hour|parking violation|registration|abandoned/i.test(nature)) {
        continue;
      }

      const id = `cmpd-${rawId || `${layer.id}-${y.toFixed(4)}-${x.toFixed(4)}`}`;
      if (byId.has(id)) continue;

      const loc = String(a.Location ?? '').trim();
      const dispo = String(a.Dispo ?? '').trim();
      const callDate = String(a.CallDate ?? '').trim();
      const callTime = String(a.CallTime ?? '').trim();
      const code = String(a.Code ?? '').trim();

      const noteParts: string[] = [];
      if (loc) noteParts.push(`Location: ${loc}.`);
      if (dispo) noteParts.push(`Disposition: ${formatNatureTitle(dispo)}.`);
      if (code) noteParts.push(`Code: ${code}.`);
      noteParts.push('Official Costa Mesa PD public incident log (block-level location).');

      byId.set(id, {
        id,
        title: formatNatureTitle(nature),
        category: layer.isTraffic ? 'traffic' : 'police',
        city: 'Costa Mesa',
        neighborhood: loc ? formatNatureTitle(loc) : 'Costa Mesa',
        lat: y,
        lng: x,
        timestamp: parseCmpdDateTime(callDate, callTime),
        source: 'Costa Mesa PD (Live GIS)',
        sourceUrl: 'https://apps.costamesaca.gov/gismaps1/index.html?appid=906826b049794ca493700acc0f2e91ac',
        notes: noteParts.join(' '),
        isDemo: false,
        origin: 'live',
      });
    }
  }

  if (succeeded === 0) {
    throw new Error('Unable to reach Costa Mesa PD GIS');
  }

  return Array.from(byId.values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 90);
}

async function fetchCmfdCalls(): Promise<FireCallEntry[]> {
  // Layer 1 = Past 24 Hours (block-level text only; no geometry published for privacy)
  const url = `${CMFD_BASE}/1/query?where=City%3D%27COSTA+MESA%27&outFields=ID,CallDate,CallTime,Nature,Location,City,Code&returnGeometry=false&resultRecordCount=40&f=json`;
  const data = await fetchJsonWithTimeout<ArcGisQueryResponse>(url);
  const byId = new Map<string, FireCallEntry>();

  for (const f of data.features ?? []) {
    const a = f.attributes ?? {};
    const nature = String(a.Nature ?? '').trim();
    if (/test fire call/i.test(nature)) continue;
    const id = String(a.ID ?? '').trim() || `cmfd-${Math.random().toString(36).slice(2, 8)}`;
    if (byId.has(id)) continue;

    const callDate = String(a.CallDate ?? '').trim();
    const callTime = String(a.CallTime ?? '').trim();

    byId.set(id, {
      id,
      nature: formatNatureTitle(nature || 'Fire / EMS Call'),
      code: String(a.Code ?? '').trim(),
      location: formatNatureTitle(String(a.Location ?? 'Costa Mesa')),
      city: 'Costa Mesa',
      callDate,
      callTime,
      timestamp: parseCmpdDateTime(callDate, callTime),
    });
  }

  return Array.from(byId.values())
    .sort((a, b) => b.timestamp - a.timestamp)
    .slice(0, 30);
}

interface CaltransLcsPayload {
  data?: Array<{
    lcs?: {
      index?: string;
      recordTimestamp?: { recordEpoch?: string };
      location?: {
        travelFlowDirection?: string;
        begin?: {
          beginLocationName?: string;
          beginNearbyPlace?: string;
          beginLatitude?: string;
          beginLongitude?: string;
          beginRoute?: string;
        };
        end?: {
          endLocationName?: string;
        };
      };
      closure?: {
        typeOfClosure?: string;
        typeOfWork?: string;
        lanesClosed?: string;
        estimatedDelay?: string;
        closureTimestamp?: {
          closureStartDate?: string;
          closureStartTime?: string;
          closureStartEpoch?: string;
          closureEndDate?: string;
          closureEndTime?: string;
          closureEndEpoch?: string;
        };
        code1097?: { isCode1097?: string };
        code1098?: { isCode1098?: string };
      };
    };
  }>;
}

function formatShortDate(isoDate?: string): string {
  if (!isoDate) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

async function fetchCaltransClosures(): Promise<CivicEvent[]> {
  const payload = await fetchJsonWithTimeout<CaltransLcsPayload>(CALTRANS_D12_LCS, 12000);
  const now = Date.now();
  const dedup = new Map<string, CivicEvent>();

  for (const row of payload.data ?? []) {
    const lcs = row.lcs;
    if (!lcs) continue;
    const begin = lcs.location?.begin;
    if (!begin) continue;

    const place = String(begin.beginNearbyPlace ?? '');
    const city = matchTriCityFromName(place);
    if (!city) continue;

    const lat = Number(begin.beginLatitude);
    const lng = Number(begin.beginLongitude);
    if (!isValidOcCoord(lat, lng)) continue;

    const closure = lcs.closure;
    if (closure?.code1098?.isCode1098 === 'true') continue; // Already cleared

    const route = String(begin.beginRoute ?? '').trim();
    const locName = String(begin.beginLocationName ?? '').trim();
    const endLocName = String(lcs.location?.end?.endLocationName ?? '').trim();
    const direction = String(lcs.location?.travelFlowDirection ?? '').trim();
    const workType = String(closure?.typeOfWork ?? 'Roadwork').trim();
    const closureType = String(closure?.typeOfClosure ?? 'Lane').trim();
    const lanesClosed = String(closure?.lanesClosed ?? '').trim();
    const delay = Number(closure?.estimatedDelay ?? 0);

    const startEpochSec = Number(closure?.closureTimestamp?.closureStartEpoch ?? 0);
    const endEpochSec = Number(closure?.closureTimestamp?.closureEndEpoch ?? 0);
    const recordEpochSec = Number(lcs.recordTimestamp?.recordEpoch ?? 0);

    const startMs = startEpochSec > 0 ? startEpochSec * 1000 : 0;
    const endMs = endEpochSec > 0 ? endEpochSec * 1000 : 0;
    const isCode1097 = closure?.code1097?.isCode1097 === 'true';
    const isActiveNow = isCode1097 || (startMs > 0 && startMs <= now && (endMs === 0 || endMs >= now));
    const isScheduled = !isActiveNow && startMs > now;

    // Deduplicate multi-day identical work zones to keep the map uncluttered
    const dedupKey = `${city}|${route}|${direction}|${locName}|${workType}`;
    if (dedup.has(dedupKey)) {
      const existing = dedup.get(dedupKey)!;
      if (isActiveNow && !existing.isActiveNow) {
        // Prefer the active instance over a future scheduled duplicate
      } else {
        continue;
      }
    }

    const startLabel = formatShortDate(closure?.closureTimestamp?.closureStartDate);
    const endLabel = formatShortDate(closure?.closureTimestamp?.closureEndDate);
    const dateRange =
      startLabel && endLabel && startLabel !== endLabel
        ? `${startLabel} – ${endLabel}`
        : startLabel || 'Scheduled';

    const spanText = endLocName && endLocName !== locName ? `${locName} to ${endLocName}` : locName;
    const statusPrefix = isActiveNow ? 'Active now' : `Scheduled (${dateRange})`;

    const notes: string[] = [
      `${statusPrefix}.`,
      `${closureType} closure${lanesClosed ? ` (${lanesClosed})` : ''}${direction ? ` · ${direction}bound` : ''}.`,
      `Work: ${workType}.`,
    ];
    if (delay > 0) notes.push(`Estimated delay: ${delay} min.`);

    // Use record timestamp for active closures, or start time clamped to now for display sorting
    const timestamp = isActiveNow
      ? Math.max(startMs, recordEpochSec > 0 ? recordEpochSec * 1000 : now)
      : recordEpochSec > 0
        ? recordEpochSec * 1000
        : now;

    dedup.set(dedupKey, {
      id: `caltrans-${lcs.index ?? dedupKey}`,
      title: `${route}${direction ? ` ${direction[0]}B` : ''} ${closureType} Closure — ${locName || city}`,
      category: 'traffic',
      city,
      neighborhood: spanText || city,
      lat,
      lng,
      timestamp,
      source: isActiveNow ? 'Caltrans D12 (Active)' : 'Caltrans D12 (Scheduled)',
      sourceUrl: 'https://quickmap.dot.ca.gov/',
      notes: notes.join(' '),
      isDemo: false,
      origin: 'live',
      isActiveNow,
      isScheduled,
    });
  }

  // Sort active closures first, then by proximity to now
  return Array.from(dedup.values())
    .sort((a, b) => {
      if (a.isActiveNow && !b.isActiveNow) return -1;
      if (!a.isActiveNow && b.isActiveNow) return 1;
      return b.timestamp - a.timestamp;
    })
    .slice(0, 35);
}

interface UsgsPayload {
  features?: Array<{
    id?: string;
    properties?: {
      mag?: number | null;
      place?: string | null;
      time?: number;
      url?: string | null;
      title?: string | null;
    };
    geometry?: {
      coordinates?: [number, number, number?];
    };
  }>;
}

async function fetchUsgsQuakes(): Promise<CivicEvent[]> {
  const payload = await fetchJsonWithTimeout<UsgsPayload>(USGS_OC_QUAKES);
  const events: CivicEvent[] = [];

  for (const f of payload.features ?? []) {
    const coords = f.geometry?.coordinates;
    if (!coords || coords.length < 2) continue;
    const [lng, lat, depthKm = 0] = coords;
    if (!isValidOcCoord(lat, lng)) continue;

    const mag = typeof f.properties?.mag === 'number' ? f.properties.mag : 0;
    const title = String(f.properties?.title || f.properties?.place || 'Earthquake').trim();
    const time = Number(f.properties?.time ?? Date.now());
    const city = closestTriCity(lat, lng);

    events.push({
      id: `usgs-${f.id ?? time}`,
      title: `Seismic: ${title}`,
      category: 'fire',
      city,
      neighborhood: String(f.properties?.place ?? city),
      lat,
      lng,
      timestamp: time,
      source: 'USGS Earthquake Catalog',
      sourceUrl: f.properties?.url || 'https://earthquake.usgs.gov/earthquakes/map/',
      notes: `Magnitude ${mag.toFixed(1)} at ${depthKm.toFixed(1)} km depth. Verified regional seismic sensor data (mapped to nearest tri-city).`,
      isDemo: false,
      origin: 'live',
    });
  }

  return events;
}

interface NwsPayload {
  features?: Array<{
    id?: string;
    properties?: {
      event?: string;
      severity?: string;
      headline?: string;
      description?: string;
      areaDesc?: string;
      sent?: string;
      expires?: string | null;
      '@id'?: string;
    };
  }>;
}

async function fetchNwsAlerts(): Promise<WeatherAlert[]> {
  const payload = await fetchJsonWithTimeout<NwsPayload>(NWS_OC_ALERTS);
  const byKey = new Map<string, WeatherAlert>();

  for (const f of payload.features ?? []) {
    const p = f.properties ?? {};
    const event = String(p.event ?? 'Weather Alert').trim();
    const headline = String(p.headline ?? event).trim();
    const dedupKey = `${event}|${headline}`;
    if (byKey.has(dedupKey)) continue;

    const sentMs = p.sent ? Date.parse(p.sent) : Date.now();
    const expiresMs = p.expires ? Date.parse(p.expires) : null;

    byKey.set(dedupKey, {
      id: String(f.id ?? dedupKey),
      event,
      severity: String(p.severity ?? 'Advisory'),
      headline,
      description: String(p.description ?? '').trim(),
      areaDesc: String(p.areaDesc ?? 'Orange County'),
      sent: Number.isFinite(sentMs) ? sentMs : Date.now(),
      expires: expiresMs && Number.isFinite(expiresMs) ? expiresMs : null,
      url: 'https://forecast.weather.gov/showsigwx.php?warnzone=CAZ554&warncounty=CAC059',
    });
  }

  return Array.from(byKey.values()).sort((a, b) => b.sent - a.sent);
}

async function fetchCnbTrafficAdvisories(): Promise<CivicEvent[]> {
  const data = await fetchJsonWithTimeout<ArcGisQueryResponse>(CNB_TRAFFIC_POINTS);
  const events: CivicEvent[] = [];

  for (const f of data.features ?? []) {
    const a = f.attributes ?? {};
    const x = Number(f.geometry?.x);
    const y = Number(f.geometry?.y);
    if (!isValidOcCoord(y, x)) continue;

    const name = String(a.ProjectName ?? 'Newport Beach Traffic Advisory').trim();
    const projectType = String(a.ProjectType ?? 'Road Advisory').trim();
    const desc = String(a.ProjectDescription ?? '').replace(/\s+/g, ' ').trim();
    const complete = String(a.ProjectAnticipateComplete ?? '').trim();
    const editDate = Number(a.EditDate ?? 0);
    const webUrl = String(a.WebURL ?? '').trim();

    const noteParts: string[] = [projectType + '.'];
    if (desc) noteParts.push(desc.slice(0, 260));
    if (complete) noteParts.push(`Est. completion: ${complete}.`);

    events.push({
      id: `cnb-traffic-${a.OBJECTID ?? name}`,
      title: name,
      category: 'traffic',
      city: 'Newport Beach',
      neighborhood: 'Newport Beach Public Works',
      lat: y,
      lng: x,
      timestamp: editDate > 0 ? editDate : Date.now(),
      source: 'City of Newport Beach (Live GIS)',
      sourceUrl: webUrl || 'https://www.arcgis.com/apps/dashboards/c09d92035178479191326f55fe1903f0',
      notes: noteParts.join(' '),
      isDemo: false,
      origin: 'live',
      isActiveNow: true,
    });
  }

  return events;
}

async function fetchCnbEvacStatus(): Promise<{ activeCount: number; totalZones: number; alert: WeatherAlert | null }> {
  const data = await fetchJsonWithTimeout<ArcGisQueryResponse>(CNB_EVAC_STATUS);
  const feats = data.features ?? [];
  const activeZones = feats
    .map((f) => ({
      tag: String(f.attributes?.TAG ?? 'Zone'),
      status: String(f.attributes?.Status ?? 'Normal').trim(),
    }))
    .filter((z) => z.status && z.status.toLowerCase() !== 'normal');

  if (activeZones.length === 0) {
    return { activeCount: 0, totalZones: feats.length, alert: null };
  }

  const summary = activeZones.map((z) => `${z.tag}: ${z.status}`).join(', ');
  return {
    activeCount: activeZones.length,
    totalZones: feats.length,
    alert: {
      id: 'cnb-evac-active',
      event: `Newport Beach Evacuation (${activeZones.length} zone${activeZones.length === 1 ? '' : 's'})`,
      severity: 'Warning',
      headline: `Active evacuation zone status in Newport Beach: ${summary}`,
      description: 'Official live feed from City of Newport Beach EvacuationStatus_view.',
      areaDesc: 'Newport Beach, CA',
      sent: Date.now(),
      expires: null,
      url: 'https://www.newportbeachca.gov/',
    },
  };
}

const NB_LANDMARK_COORDS: { pattern: RegExp; lat: number; lng: number; label: string }[] = [
  {
    pattern: /jamboree.*san joaquin hills|san joaquin hills.*jamboree/i,
    lat: 33.6263,
    lng: -117.8756,
    label: 'Jamboree Rd & San Joaquin Hills Rd (approx.)',
  },
  {
    pattern: /back bay|upper newport bay/i,
    lat: 33.6428,
    lng: -117.8902,
    label: 'Upper Newport Bay / Back Bay (approx.)',
  },
  {
    pattern: /balboa/i,
    lat: 33.6032,
    lng: -117.9022,
    label: 'Balboa Peninsula (approx.)',
  },
  {
    pattern: /corona del mar|\bcdm\b/i,
    lat: 33.5986,
    lng: -117.8732,
    label: 'Corona del Mar (approx.)',
  },
  {
    pattern: /fashion island|newport center/i,
    lat: 33.6157,
    lng: -117.8758,
    label: 'Newport Center (approx.)',
  },
  {
    pattern: /john wayne airport|\bksna\b|\bsna\b/i,
    lat: 33.6756,
    lng: -117.8682,
    label: 'John Wayne Airport corridor (approx.)',
  },
  {
    pattern: /coastline|waves|surf|flooding/i,
    lat: 33.6068,
    lng: -117.9288,
    label: 'Newport Beach Coastline (approx.)',
  },
];

function stripHtmlTags(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

function classifyPatchCategory(text: string): CivicEvent['category'] {
  if (/crash|collision|struck|pedestrian|closure|traffic|road|highway|\bpch\b|jamboree/i.test(text)) {
    return 'traffic';
  }
  if (/helicopter|aircraft|airport|flight|drone/i.test(text)) {
    return 'air';
  }
  if (/fire|smoke|waves|flood|storm|rain|evac|rescue|surf|earthquake/i.test(text)) {
    return 'fire';
  }
  return 'police';
}

function cleanPatchLink(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'https://patch.com/california/newportbeach';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:') parsed.protocol = 'https:';
    parsed.search = '';
    return parsed.toString();
  } catch {
    return 'https://patch.com/california/newportbeach';
  }
}

async function fetchPatchNewportNews(): Promise<CivicEvent[]> {
  const xmlText = await fetchTextWithTimeout(PATCH_NB_RSS);
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  const items = Array.from(doc.getElementsByTagName('item'));
  const events: CivicEvent[] = [];
  const usedCoords = new Map<string, number>();

  for (const item of items) {
    const title = stripHtmlTags(item.getElementsByTagName('title')[0]?.textContent ?? '');
    const rawLink = item.getElementsByTagName('link')[0]?.textContent ?? '';
    const link = cleanPatchLink(rawLink);
    const description = stripHtmlTags(item.getElementsByTagName('description')[0]?.textContent ?? '');
    const pubDateStr = item.getElementsByTagName('pubDate')[0]?.textContent ?? '';

    if (!title || !/\/california\/newportbeach\//i.test(link)) continue;
    const combined = `${title} ${description}`;
    const isSafetyStory =
      /crash|collision|struck|killed|injured|police|arrest|dui|burglar|robbery|theft|crime|fire|flood|wave|storm|rain|closure|evac|missing|rescue|suspect|accident|safety/i.test(
        combined
      );
    if (!isSafetyStory) continue;
    // Skip roundups specifically naming another city without Newport Beach
    if (/\b(dana point|laguna beach|san diego)\b/i.test(title) && !/newport/i.test(title)) {
      continue;
    }

    const landmark = NB_LANDMARK_COORDS.find((l) => l.pattern.test(combined));
    const latText = item.getElementsByTagNameNS('*', 'lat')[0]?.textContent;
    const lonText = item.getElementsByTagNameNS('*', 'long')[0]?.textContent;
    const rawLat = landmark ? landmark.lat : Number(latText);
    const rawLng = landmark ? landmark.lng : Number(lonText);

    let lat = isValidOcCoord(rawLat, rawLng) ? rawLat : CITY_COORDS['Newport Beach'].lat;
    let lng = isValidOcCoord(rawLat, rawLng) ? rawLng : CITY_COORDS['Newport Beach'].lng;

    // Slight deterministic fan-out only if two approximate news pins share the exact same spot
    const key = `${lat.toFixed(4)},${lng.toFixed(4)}`;
    const dupIdx = usedCoords.get(key) ?? 0;
    usedCoords.set(key, dupIdx + 1);
    if (dupIdx > 0) {
      const angle = dupIdx * 2.1;
      lat += Math.sin(angle) * 0.0028;
      lng += Math.cos(angle) * 0.0034;
    }

    const parsedDate = Date.parse(pubDateStr);
    const timestamp = Number.isFinite(parsedDate) ? parsedDate : Date.now();
    const guid = item.getElementsByTagName('guid')[0]?.textContent?.trim() || link;

    const noteParts: string[] = [];
    if (description) noteParts.push(description);
    noteParts.push(
      landmark
        ? `Approximate pin at ${landmark.label} — open article for full details.`
        : 'Approximate Newport Beach city-center pin from local news RSS — open article for exact location.'
    );

    events.push({
      id: `patch-nb-${guid}`,
      title,
      category: classifyPatchCategory(combined),
      city: 'Newport Beach',
      neighborhood: landmark ? landmark.label : 'Newport Beach (News)',
      lat,
      lng,
      timestamp,
      source: 'Patch Newport Beach (News)',
      sourceUrl: link,
      notes: noteParts.join(' '),
      isDemo: false,
      origin: 'live',
    });
  }

  return events.slice(0, 12);
}

export async function fetchAllLiveFeeds(): Promise<LiveFeedCache> {
  const [cmpdRes, cmfdRes, cnbTrafficRes, cnbEvacRes, nbNewsRes, caltransRes, nwsRes, usgsRes] =
    await Promise.allSettled([
      fetchCmpdEvents(),
      fetchCmfdCalls(),
      fetchCnbTrafficAdvisories(),
      fetchCnbEvacStatus(),
      fetchPatchNewportNews(),
      fetchCaltransClosures(),
      fetchNwsAlerts(),
      fetchUsgsQuakes(),
    ]);

  const events: CivicEvent[] = [];
  const statuses: FeedSourceStatus[] = [];

  if (cmpdRes.status === 'fulfilled') {
    events.push(...cmpdRes.value);
    statuses.push({
      id: 'cmpd',
      label: 'Costa Mesa PD',
      coverage: 'Costa Mesa · 7-day GIS',
      status: 'ok',
      count: cmpdRes.value.length,
    });
  } else {
    statuses.push({
      id: 'cmpd',
      label: 'Costa Mesa PD',
      coverage: 'Costa Mesa · 7-day GIS',
      status: 'error',
      count: 0,
      error: cmpdRes.reason instanceof Error ? cmpdRes.reason.message : 'Fetch failed',
    });
  }

  let fireCalls: FireCallEntry[] = [];
  if (cmfdRes.status === 'fulfilled') {
    fireCalls = cmfdRes.value;
    statuses.push({
      id: 'cmfd',
      label: 'Costa Mesa Fire / EMS',
      coverage: 'Costa Mesa · 24h block log',
      status: 'ok',
      count: fireCalls.length,
    });
  } else {
    statuses.push({
      id: 'cmfd',
      label: 'Costa Mesa Fire / EMS',
      coverage: 'Costa Mesa · 24h block log',
      status: 'error',
      count: 0,
      error: cmfdRes.reason instanceof Error ? cmfdRes.reason.message : 'Fetch failed',
    });
  }

  if (cnbTrafficRes.status === 'fulfilled') {
    events.push(...cnbTrafficRes.value);
    statuses.push({
      id: 'cnb_traffic',
      label: 'Newport Beach Advisories',
      coverage: 'Newport Beach · Live city GIS',
      status: 'ok',
      count: cnbTrafficRes.value.length,
    });
  } else {
    statuses.push({
      id: 'cnb_traffic',
      label: 'Newport Beach Advisories',
      coverage: 'Newport Beach · Live city GIS',
      status: 'error',
      count: 0,
      error: cnbTrafficRes.reason instanceof Error ? cnbTrafficRes.reason.message : 'Fetch failed',
    });
  }

  let weatherAlerts: WeatherAlert[] = [];
  if (cnbEvacRes.status === 'fulfilled') {
    if (cnbEvacRes.value.alert) {
      weatherAlerts.push(cnbEvacRes.value.alert);
    }
    statuses.push({
      id: 'cnb_evac',
      label: 'Newport Beach Evac Zones',
      coverage: `${cnbEvacRes.value.totalZones} zones monitored`,
      status: 'ok',
      count: cnbEvacRes.value.activeCount,
    });
  } else {
    statuses.push({
      id: 'cnb_evac',
      label: 'Newport Beach Evac Zones',
      coverage: 'Newport Beach · Live zone status',
      status: 'error',
      count: 0,
      error: cnbEvacRes.reason instanceof Error ? cnbEvacRes.reason.message : 'Fetch failed',
    });
  }

  if (nbNewsRes.status === 'fulfilled') {
    events.push(...nbNewsRes.value);
    statuses.push({
      id: 'nb_news',
      label: 'Patch Newport Beach News',
      coverage: 'Newport Beach · Safety & crash RSS',
      status: 'ok',
      count: nbNewsRes.value.length,
    });
  } else {
    statuses.push({
      id: 'nb_news',
      label: 'Patch Newport Beach News',
      coverage: 'Newport Beach · Safety & crash RSS',
      status: 'error',
      count: 0,
      error: nbNewsRes.reason instanceof Error ? nbNewsRes.reason.message : 'Fetch failed',
    });
  }

  if (caltransRes.status === 'fulfilled') {
    events.push(...caltransRes.value);
    statuses.push({
      id: 'caltrans',
      label: 'Caltrans D12 Closures',
      coverage: 'Newport Beach, Costa Mesa, Irvine',
      status: 'ok',
      count: caltransRes.value.length,
    });
  } else {
    statuses.push({
      id: 'caltrans',
      label: 'Caltrans D12 Closures',
      coverage: 'Newport Beach, Costa Mesa, Irvine',
      status: 'error',
      count: 0,
      error: caltransRes.reason instanceof Error ? caltransRes.reason.message : 'Fetch failed',
    });
  }

  if (nwsRes.status === 'fulfilled') {
    weatherAlerts.push(...nwsRes.value);
    statuses.push({
      id: 'nws',
      label: 'NWS Weather Alerts',
      coverage: 'Orange County (CAC059)',
      status: 'ok',
      count: nwsRes.value.length,
    });
  } else {
    statuses.push({
      id: 'nws',
      label: 'NWS Weather Alerts',
      coverage: 'Orange County (CAC059)',
      status: 'error',
      count: 0,
      error: nwsRes.reason instanceof Error ? nwsRes.reason.message : 'Fetch failed',
    });
  }

  if (usgsRes.status === 'fulfilled') {
    events.push(...usgsRes.value);
    statuses.push({
      id: 'usgs',
      label: 'USGS Seismic',
      coverage: 'Orange County region',
      status: 'ok',
      count: usgsRes.value.length,
    });
  } else {
    statuses.push({
      id: 'usgs',
      label: 'USGS Seismic',
      coverage: 'Orange County region',
      status: 'error',
      count: 0,
      error: usgsRes.reason instanceof Error ? usgsRes.reason.message : 'Fetch failed',
    });
  }

  return {
    fetchedAt: Date.now(),
    events: events.sort((a, b) => b.timestamp - a.timestamp),
    weatherAlerts,
    fireCalls,
    statuses,
  };
}
