import type {
  City,
  CustomStreamSlot,
  EventCategory,
  MapTileConfig,
  OfficialPortalLink,
  ScannerAgencyStatus,
  SightingPreset,
  CivicEvent,
} from '../types';

export const TRI_CITY_CENTER: [number, number] = [33.658, -117.878];
export const TRI_CITY_DEFAULT_ZOOM = 12;

export const CITY_COORDS: Record<City, { lat: number; lng: number; neighborhood: string; zoom: number }> = {
  'Newport Beach': {
    lat: 33.6189,
    lng: -117.9289,
    neighborhood: 'Balboa / PCH Corridor',
    zoom: 13,
  },
  'Costa Mesa': {
    lat: 33.6638,
    lng: -117.9047,
    neighborhood: 'Harbor / 17th St Corridor',
    zoom: 13,
  },
  Irvine: {
    lat: 33.6846,
    lng: -117.8265,
    neighborhood: 'Civic Center / Jamboree',
    zoom: 13,
  },
};

export interface CategoryMeta {
  id: EventCategory;
  label: string;
  shortLabel: string;
  color: string;
  ringColor: string;
  textClass: string;
  bgTintClass: string;
  svgPath: string;
}

export const CATEGORY_META: Record<EventCategory, CategoryMeta> = {
  police: {
    id: 'police',
    label: 'Police Activity',
    shortLabel: 'Police',
    color: '#3B82F6',
    ringColor: 'rgba(59, 130, 246, 0.35)',
    textClass: 'text-blue-400',
    bgTintClass: 'bg-blue-500/15',
    // Shield
    svgPath: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  air: {
    id: 'air',
    label: 'Helicopter / Air',
    shortLabel: 'Air',
    color: '#22D3EE',
    ringColor: 'rgba(34, 211, 238, 0.35)',
    textClass: 'text-cyan-400',
    bgTintClass: 'bg-cyan-500/15',
    // Crosshair / Rotor
    svgPath: '<path d="M4 7h16M12 7v5m0 0-3 4h6l-3-4Zm-6 7h12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  fire: {
    id: 'fire',
    label: 'Fire / EMS',
    shortLabel: 'Fire / EMS',
    color: '#EF4444',
    ringColor: 'rgba(239, 68, 68, 0.35)',
    textClass: 'text-red-400',
    bgTintClass: 'bg-red-500/15',
    // Flame
    svgPath: '<path d="M12 22c4.1 0 7-2.8 7-6.8 0-3.3-2.1-6.1-4.5-8.4-.4 1.8-1.4 3.1-2.5 3.7C11.4 7.7 9.8 5.2 9.4 3 6.9 5.5 5 8.8 5 15.2 5 19.2 7.9 22 12 22Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  traffic: {
    id: 'traffic',
    label: 'Traffic / Closure',
    shortLabel: 'Traffic',
    color: '#F59E0B',
    ringColor: 'rgba(245, 158, 11, 0.35)',
    textClass: 'text-amber-400',
    bgTintClass: 'bg-amber-500/15',
    // Triangle alert
    svgPath: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3ZM12 9v4m0 4h.01" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/>',
  },
  manual: {
    id: 'manual',
    label: 'Manual Sighting',
    shortLabel: 'Sighting',
    color: '#10B981',
    ringColor: 'rgba(16, 185, 129, 0.35)',
    textClass: 'text-emerald-400',
    bgTintClass: 'bg-emerald-500/15',
    // Eye
    svgPath: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7Z" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/>',
  },
};

export const CATEGORY_ORDER: EventCategory[] = ['police', 'air', 'fire', 'traffic', 'manual'];

export const MAP_TILE_CONFIGS: Record<MapTileConfig['id'], MapTileConfig> = {
  'carto-dark': {
    id: 'carto-dark',
    label: 'Dark Matter',
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 19,
  },
  'carto-voyager': {
    id: 'carto-voyager',
    label: 'High-Contrast Streets',
    url: 'https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png',
    attribution: '&copy; OpenStreetMap &copy; CARTO',
    subdomains: 'abcd',
    maxZoom: 19,
  },
  osm: {
    id: 'osm',
    label: 'OpenStreetMap',
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19,
  },
};

export const SIGHTING_PRESETS: SightingPreset[] = [
  {
    id: 'heli',
    label: 'Helicopter Overhead',
    title: 'Helicopter circling overhead',
    category: 'air',
    defaultNotes: 'Low-altitude rotorcraft making repeated passes.',
  },
  {
    id: 'sirens',
    label: 'Sirens',
    title: 'Multiple sirens heard nearby',
    category: 'fire',
    defaultNotes: 'Two or more emergency units passing through the area.',
  },
  {
    id: 'closure',
    label: 'Road Closure',
    title: 'Roadway blocked / traffic detour',
    category: 'traffic',
    defaultNotes: 'Cones or patrol cars diverting traffic.',
  },
  {
    id: 'police',
    label: 'Police Presence',
    title: 'Heavy police presence observed',
    category: 'police',
    defaultNotes: 'Multiple marked units stopped with lights active.',
  },
  {
    id: 'smoke',
    label: 'Smoke / Fire',
    title: 'Visible smoke or odor of fire',
    category: 'fire',
    defaultNotes: 'Light haze/smoke visible looking toward the horizon.',
  },
  {
    id: 'other',
    label: 'Other Sighting',
    title: 'Neighborhood observation',
    category: 'manual',
    defaultNotes: '',
  },
];

export const ENCRYPTED_AGENCIES: ScannerAgencyStatus[] = [
  {
    id: 'nbpd',
    agency: 'Newport Beach PD',
    city: 'Newport Beach',
    system: 'OC CCCS · 800 MHz Trunked',
    statusLabel: 'Encrypted / Unavailable (P25 AES-256)',
    detail: 'All primary patrol and tactical talkgroups operate with full AES-256 encryption. Public scanner audio is not available.',
  },
  {
    id: 'cmpd',
    agency: 'Costa Mesa PD',
    city: 'Costa Mesa',
    system: 'OC CCCS · 800 MHz Trunked',
    statusLabel: 'Encrypted / Unavailable (P25 AES-256)',
    detail: 'Law enforcement dispatch and car-to-car channels are encrypted countywide. No live public stream exists.',
  },
  {
    id: 'irvinepd',
    agency: 'Irvine PD',
    city: 'Irvine',
    system: 'OC CCCS · 800 MHz Trunked',
    statusLabel: 'Encrypted / Unavailable (P25 AES-256)',
    detail: 'Dispatch and investigative talkgroups remain encrypted under Orange County CCCS policy.',
  },
];

export const DEFAULT_CUSTOM_SLOTS: CustomStreamSlot[] = [
  {
    id: 'slot-nwr-kwo37',
    label: 'NOAA Weather Radio · KWO37 (LA / OC)',
    description: '162.550 MHz Mt. Lukens · Live verified relay covering Newport Beach, Costa Mesa & Irvine.',
    url: 'https://wxr.gwes-cdn.net/KWO37',
    formatHint: 'MP3 or HLS (.m3u8)',
  },
  {
    id: 'slot-nwr-kig78',
    label: 'NOAA Weather Radio · KIG78 (Inland SoCal)',
    description: 'Live verified Southern California weather & hazard broadcast relay.',
    url: 'https://wxr.gwes-cdn.net/KIG78',
    formatHint: 'MP3 or HLS (.m3u8)',
  },
  {
    id: 'slot-nwr-kih31',
    label: 'NOAA Weather Radio · KIH31 (Central Coast)',
    description: 'Live verified coastal marine weather relay (or replace with any MP3/HLS URL).',
    url: 'https://wxr.gwes-cdn.net/KIH31',
    formatHint: 'MP3 or HLS (.m3u8)',
  },
];

export const NB_DASHBOARDS = {
  policeDesktop: 'https://www.arcgis.com/apps/dashboards/876fa67b39db43d18b290db16033e2c3',
  policeMobile: 'https://www.arcgis.com/apps/dashboards/941fb0fd18164e30a8606731b31bcbea',
  fireDesktop: 'https://www.arcgis.com/apps/dashboards/ab28207392c640c0b6aab674264ac62b',
  fireMobile: 'https://www.arcgis.com/apps/dashboards/84736e3772ce41f594e975d3e1808435',
  traffic: 'https://www.arcgis.com/apps/dashboards/c09d92035178479191326f55fe1903f0',
  flightPath: 'https://www.arcgis.com/apps/dashboards/ab66d438b9304bdfb7eed557316645aa',
} as const;

export const OFFICIAL_AUDIO_PORTALS: OfficialPortalLink[] = [
  {
    id: 'broadcastify-oc',
    name: 'Broadcastify — Orange County Fire & Tactical',
    coverage: 'OCFA, MetroNet & Newport Beach Fire-Tac',
    note: 'Direct CDN stream URLs rotate; open in official web player.',
    url: 'https://www.broadcastify.com/listen/ctid/203',
  },
  {
    id: 'liveatc-ksna',
    name: 'LiveATC — John Wayne Airport (KSNA)',
    coverage: 'Tower / Ground / Approach · Costa Mesa & Irvine',
    note: 'Live aviation & helicopter corridor audio in browser.',
    url: 'https://www.liveatc.net/search/?icao=ksna',
  },
];

export const OFFICIAL_LOCAL_PORTALS: OfficialPortalLink[] = [
  {
    id: 'nbpd-dashboard',
    name: 'NBPD Calls for Service (14-Day Live)',
    coverage: 'Newport Beach · Refreshes every 10 min',
    note: 'Official ArcGIS Dashboard with traffic & police calls.',
    url: 'https://www.nbpd.org/what-we-do/information/calls-for-service',
  },
  {
    id: 'nbpd-recent-alerts',
    name: 'NBPD Recent Alerts (Newport Notified)',
    coverage: 'Newport Beach · Closures & crime alerts',
    note: 'Official traffic collision closures & safety advisories.',
    url: 'https://www.nbpd.org/what-s-new/newport-notified/recent-alerts',
  },
  {
    id: 'nbpd-press-releases',
    name: 'NBPD Press Releases',
    coverage: 'Newport Beach · Major incidents',
    note: 'Official statements on serious crashes, arrests & safety.',
    url: 'https://www.nbpd.org/what-s-new/press-releases',
  },
  {
    id: 'nb-nextrequest',
    name: 'Newport Beach Public Records (NextRequest)',
    coverage: 'City of Newport Beach · CPRA Portal',
    note: 'Search released logs or request CAD/call summaries free.',
    url: 'https://newportbeachca.nextrequest.com/',
  },
  {
    id: 'nbpd-records-phone',
    name: 'NBPD Front Desk / Records (949-644-3681)',
    coverage: 'Daily 8:00 a.m. – 6:00 p.m.',
    note: 'Call to report witness info or ask about a recent incident.',
    url: 'tel:9496443681',
  },
  {
    id: 'stu-news-nb',
    name: 'Stu News Newport — Police Files',
    coverage: 'Newport Beach · Weekly local log',
    note: 'Local paper digest covering crashes, DUIs & arrests (delayed).',
    url: 'https://www.stunewsnewport.com/',
  },
  {
    id: 'nb-indy',
    name: 'Newport Beach Independent',
    coverage: 'Newport Beach · Local news & safety',
    note: 'Community reporting on local traffic & public safety.',
    url: 'https://newportbeachindy.com/',
  },
  {
    id: 'nbfd-dashboard',
    name: 'Newport Beach Fire Department Calls (Live)',
    coverage: 'Newport Beach · Official NBFD Dashboard',
    note: 'Live municipal fire & EMS incident dashboard.',
    url: 'https://www.arcgis.com/apps/dashboards/ab28207392c640c0b6aab674264ac62b',
  },
  {
    id: 'nb-traffic-dash',
    name: 'Newport Beach Traffic Advisories',
    coverage: 'Newport Beach · City Construction & Closures',
    note: 'Full map backing the live Newport Beach advisory pins above.',
    url: 'https://www.arcgis.com/apps/dashboards/c09d92035178479191326f55fe1903f0',
  },
  {
    id: 'nb-flight-dash',
    name: 'Newport Beach Flight Path Tracker',
    coverage: 'Newport Beach / KSNA Corridor',
    note: 'Official city aviation & flight corridor dashboard.',
    url: 'https://www.arcgis.com/apps/dashboards/ab66d438b9304bdfb7eed557316645aa',
  },
  {
    id: 'pulsepoint',
    name: 'PulsePoint Respond',
    coverage: 'Orange County Fire / EMS',
    note: 'Live Fire & EMS dispatch feed for recent collision calls.',
    url: 'https://web.pulsepoint.org/',
  },
  {
    id: 'cmpd-viewer',
    name: 'Costa Mesa PD Incident Viewer',
    coverage: 'Costa Mesa · Official map',
    note: 'Full city GIS viewer backing the live Costa Mesa feed above.',
    url: 'https://apps.costamesaca.gov/gismaps1/index.html?appid=906826b049794ca493700acc0f2e91ac',
  },
  {
    id: 'irvine-pd',
    name: 'Irvine PD Crime Map Portal',
    coverage: 'Irvine · LexisNexis portal',
    note: 'Official Irvine PD public crime mapping & advisory portal.',
    url: 'https://irvinepd.gov/',
  },
  {
    id: 'caltrans-quickmap',
    name: 'Caltrans QuickMap',
    coverage: 'Orange County · Live cameras & CHP',
    note: 'Official state traffic map with live freeway cameras and CHP incidents.',
    url: 'https://quickmap.dot.ca.gov/',
  },
];

/**
 * Generates 12 realistic demo events dynamically anchored relative to now
 * so Live (last 3h), 24h, and 7d filters always have realistic coverage.
 */
export function buildDemoEvents(now: number = Date.now()): CivicEvent[] {
  const min = 60 * 1000;
  const hr = 60 * min;
  const day = 24 * hr;

  return [
    // --- LIVE WINDOW (last 3 hours: 4 events) ---
    {
      id: 'demo-01',
      title: 'Helicopter orbiting near Back Bay Loop',
      category: 'air',
      city: 'Newport Beach',
      neighborhood: 'Upper Newport Bay',
      lat: 33.6428,
      lng: -117.8902,
      timestamp: now - 18 * min,
      source: 'ADSB / Resident Log',
      notes: 'Steady counter-clockwise orbit around 850 ft AGL east of Jamboree Rd. No spotlight visible in daylight.',
      isDemo: true,
    },
    {
      id: 'demo-02',
      title: 'Multi-unit fire engine response on E 17th St',
      category: 'fire',
      city: 'Costa Mesa',
      neighborhood: 'Eastside Costa Mesa',
      lat: 33.6355,
      lng: -117.9125,
      timestamp: now - 42 * min,
      source: 'PulsePoint Demo',
      notes: 'Two engines and one medic unit staged near Newport Blvd & E 17th St for a reported commercial alarm.',
      isDemo: true,
    },
    {
      id: 'demo-03',
      title: 'Lane closure on Jamboree Rd southbound',
      category: 'traffic',
      city: 'Irvine',
      neighborhood: 'Irvine Business Complex',
      lat: 33.6798,
      lng: -117.8481,
      timestamp: now - 74 * min,
      source: 'DOT / Traffic Advisory',
      notes: 'Right two lanes blocked south of Michelson Dr following a two-vehicle fender bender. Expect 12–15 min delay.',
      isDemo: true,
    },
    {
      id: 'demo-04',
      title: 'Units staged near Triangle Square parking deck',
      category: 'police',
      city: 'Costa Mesa',
      neighborhood: 'Downtown Costa Mesa',
      lat: 33.6425,
      lng: -117.9191,
      timestamp: now - 125 * min,
      source: 'Public Advisory Demo',
      notes: 'Four marked units parked along Harbor Blvd entrance. Pedestrian access on 19th St remains open.',
      isDemo: true,
    },

    // --- 24H WINDOW (4–22 hours ago: 4 events) ---
    {
      id: 'demo-05',
      title: 'Perimeter check near Fashion Island transit stop',
      category: 'police',
      city: 'Newport Beach',
      neighborhood: 'Newport Center',
      lat: 33.6157,
      lng: -117.8758,
      timestamp: now - 5 * hr,
      source: 'Neighborhood Note',
      notes: 'Brief patrol presence near Newport Center Dr. Cleared within 25 minutes without road closures.',
      isDemo: true,
    },
    {
      id: 'demo-06',
      title: 'Brush inspection on Jeffrey Open Space Trail',
      category: 'fire',
      city: 'Irvine',
      neighborhood: 'Cypress Village',
      lat: 33.6942,
      lng: -117.7755,
      timestamp: now - 9 * hr,
      source: 'OCFA Demo',
      notes: 'Small mulch smolder near trail lighting post extinguished quickly. Trail reopened to walkers.',
      isDemo: true,
    },
    {
      id: 'demo-07',
      title: 'Utility work causing backup on PCH at Dover Dr',
      category: 'traffic',
      city: 'Newport Beach',
      neighborhood: 'Mariner’s Mile',
      lat: 33.6164,
      lng: -117.9041,
      timestamp: now - 14 * hr,
      source: 'City Works Demo',
      notes: 'Cones blocking westbound outer lane for underground conduit work. Flaggers directing left turns.',
      isDemo: true,
    },
    {
      id: 'demo-08',
      title: 'Low-pass rotorcraft transiting John Wayne corridor',
      category: 'air',
      city: 'Irvine',
      neighborhood: 'Airport Area',
      lat: 33.6756,
      lng: -117.8682,
      timestamp: now - 20 * hr,
      source: 'ADSB / Spotter',
      notes: 'Twin-engine helicopter departed west of the runway pattern heading south toward coastal corridor.',
      isDemo: true,
    },

    // --- 7D WINDOW (2–6 days ago: 4 events) ---
    {
      id: 'demo-09',
      title: 'Signal outage at Bristol St & Sunflower Ave',
      category: 'traffic',
      city: 'Costa Mesa',
      neighborhood: 'South Coast Metro',
      lat: 33.6914,
      lng: -117.8856,
      timestamp: now - 2 * day - 3 * hr,
      source: 'Traffic Feed Demo',
      notes: 'Intersection flashed red during power transfer before resetting to normal timing after ~30 minutes.',
      isDemo: true,
    },
    {
      id: 'demo-10',
      title: 'Evening sirens heard heading toward Balboa Pier',
      category: 'manual',
      city: 'Newport Beach',
      neighborhood: 'Balboa Peninsula',
      lat: 33.5999,
      lng: -117.8992,
      timestamp: now - 3 * day - 6 * hr,
      source: 'My Field Log (Demo)',
      notes: 'Lifeguard truck and engine traveled west on Balboa Blvd with sirens. Surf rescue response concluded safely.',
      isDemo: true,
    },
    {
      id: 'demo-11',
      title: 'Patrol sweep near Irvine Spectrum parking structure',
      category: 'police',
      city: 'Irvine',
      neighborhood: 'Spectrum',
      lat: 33.6508,
      lng: -117.7438,
      timestamp: now - 4 * day - 11 * hr,
      source: 'Public Advisory Demo',
      notes: 'Routine high-visibility patrol presence during Friday evening crowd peak along Alton Pkwy.',
      isDemo: true,
    },
    {
      id: 'demo-12',
      title: 'Medical aid staging near TeWinkle Park fields',
      category: 'fire',
      city: 'Costa Mesa',
      neighborhood: 'Mesa Verde',
      lat: 33.6712,
      lng: -117.9021,
      timestamp: now - 6 * day - 2 * hr,
      source: 'PulsePoint Demo',
      notes: 'Engine and rescue ambulance staged along Arlington Dr near ballfield access gate.',
      isDemo: true,
    },
  ];
}
