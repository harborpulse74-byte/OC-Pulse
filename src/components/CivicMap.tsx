import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import {
  BookOpen,
  Crosshair,
  ExternalLink,
  Flame,
  Layers,
  LocateFixed,
  Phone,
  Plus,
  Shield,
  TrafficCone,
  X,
} from 'lucide-react';
import type { CategoryFilter, CivicEvent, MapStyleId } from '../types';
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  MAP_TILE_CONFIGS,
  OFFICIAL_LOCAL_PORTALS,
  TRI_CITY_CENTER,
  TRI_CITY_DEFAULT_ZOOM,
} from '../data/seed';
import { EventDetailCard } from './EventDetailCard';
import type { NbDashboardKey } from './NewportDashboardModal';

export interface MapFocusTarget {
  lat: number;
  lng: number;
  zoom: number;
  seq: number;
}

interface CivicMapProps {
  events: CivicEvent[];
  selectedEvent: CivicEvent | null;
  activeCategory: CategoryFilter;
  onCategoryChange: (cat: CategoryFilter) => void;
  onSelectEvent: (event: CivicEvent | null) => void;
  onDeleteEvent: (id: string) => void;
  onOpenLogSighting: () => void;
  mapStyle: MapStyleId;
  onMapStyleChange: (style: MapStyleId) => void;
  focusTarget: MapFocusTarget | null;
  isPickingLocation: boolean;
  pickedCoords: { lat: number; lng: number } | null;
  onPickLocation: (lat: number, lng: number) => void;
  onCancelPickLocation: () => void;
  onOpenNbDashboard: (tab: NbDashboardKey) => void;
}

function createCategoryIcon(event: CivicEvent, isSelected: boolean): L.DivIcon {
  const meta = CATEGORY_META[event.category];
  const size = isSelected ? 42 : 34;
  const ring = isSelected
    ? `box-shadow: 0 0 0 3px #f8fafc, 0 0 0 7px ${meta.ringColor}, 0 8px 20px rgba(0,0,0,0.65);`
    : `box-shadow: 0 0 0 2px #0b1117, 0 4px 12px rgba(0,0,0,0.6);`;
  const demoOutline = event.isDemo ? 'border: 1.5px dashed rgba(248, 250, 252, 0.55);' : 'border: 1.5px solid rgba(255, 255, 255, 0.85);';

  return L.divIcon({
    className: 'civic-marker-wrapper',
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    html: `
      <div class="civic-marker-pin ${isSelected ? 'is-selected' : ''}" style="
        width:${size}px;
        height:${size}px;
        border-radius:9999px;
        background:${meta.color};
        color:#081018;
        display:flex;
        align-items:center;
        justify-content:center;
        ${demoOutline}
        ${ring}
      ">
        <svg viewBox="0 0 24 24" width="${isSelected ? 21 : 17}" height="${isSelected ? 21 : 17}" aria-hidden="true">
          ${meta.svgPath}
        </svg>
      </div>
    `,
  });
}

function createPickedPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'civic-marker-wrapper',
    iconSize: [38, 38],
    iconAnchor: [19, 19],
    html: `
      <div style="
        width:38px;
        height:38px;
        border-radius:9999px;
        background:#10b981;
        color:#062319;
        border:2.5px solid #ecfdf5;
        box-shadow:0 0 0 6px rgba(16,185,129,0.28), 0 8px 20px rgba(0,0,0,0.65);
        display:flex;
        align-items:center;
        justify-content:center;
      ">
        <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
          <path d="M12 5v14M5 12h14"/>
        </svg>
      </div>
    `,
  });
}

export function CivicMap({
  events,
  selectedEvent,
  activeCategory,
  onCategoryChange,
  onSelectEvent,
  onDeleteEvent,
  onOpenLogSighting,
  mapStyle,
  onMapStyleChange,
  focusTarget,
  isPickingLocation,
  pickedCoords,
  onPickLocation,
  onCancelPickLocation,
  onOpenNbDashboard,
}: CivicMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const pickedMarkerRef = useRef<L.Marker | null>(null);
  const isPickingRef = useRef(isPickingLocation);
  const onPickLocationRef = useRef(onPickLocation);
  const onSelectEventRef = useRef(onSelectEvent);

  const [layerMenuOpen, setLayerMenuOpen] = useState(false);
  const [sourcesMenuOpen, setSourcesMenuOpen] = useState(false);

  isPickingRef.current = isPickingLocation;
  onPickLocationRef.current = onPickLocation;
  onSelectEventRef.current = onSelectEvent;

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: TRI_CITY_CENTER,
      zoom: TRI_CITY_DEFAULT_ZOOM,
      zoomControl: true,
      attributionControl: true,
      tapTolerance: 20,
    });

    const markersLayer = L.layerGroup().addTo(map);
    mapRef.current = map;
    markersLayerRef.current = markersLayer;

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (isPickingRef.current) {
        onPickLocationRef.current(e.latlng.lat, e.latlng.lng);
      } else {
        onSelectEventRef.current(null);
        setLayerMenuOpen(false);
        setSourcesMenuOpen(false);
      }
    });

    const observer = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    observer.observe(el);

    return () => {
      observer.disconnect();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
      markersLayerRef.current = null;
      pickedMarkerRef.current = null;
    };
  }, []);

  // Swap tile layer when style changes
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }
    const cfg = MAP_TILE_CONFIGS[mapStyle];
    const layer = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: cfg.maxZoom,
      subdomains: cfg.subdomains ?? 'abc',
      crossOrigin: true,
    });
    layer.addTo(map);
    tileLayerRef.current = layer;
  }, [mapStyle]);

  // Render event markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    events.forEach((ev) => {
      const isSelected = selectedEvent?.id === ev.id;
      const marker = L.marker([ev.lat, ev.lng], {
        icon: createCategoryIcon(ev, isSelected),
        zIndexOffset: isSelected ? 1000 : ev.isDemo ? 0 : 250,
        title: ev.title,
        alt: ev.title,
      });

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        if (isPickingRef.current) {
          onPickLocationRef.current(ev.lat, ev.lng);
          return;
        }
        onSelectEventRef.current(ev);
        setLayerMenuOpen(false);
        setSourcesMenuOpen(false);
      });

      marker.addTo(layer);
    });
  }, [events, selectedEvent]);

  // Show temporary pin preview when user picked coords while modal is open or picking
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (pickedCoords && isPickingLocation) {
      if (pickedMarkerRef.current) {
        pickedMarkerRef.current.setLatLng([pickedCoords.lat, pickedCoords.lng]);
      } else {
        pickedMarkerRef.current = L.marker([pickedCoords.lat, pickedCoords.lng], {
          icon: createPickedPinIcon(),
          zIndexOffset: 1200,
        }).addTo(map);
      }
    } else if (pickedMarkerRef.current) {
      map.removeLayer(pickedMarkerRef.current);
      pickedMarkerRef.current = null;
    }
  }, [pickedCoords, isPickingLocation]);

  // Smoothly fly to target when requested (event jump / city pill / new sighting)
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusTarget) return;
    map.flyTo([focusTarget.lat, focusTarget.lng], focusTarget.zoom, {
      duration: 0.55,
      easeLinearity: 0.25,
    });
  }, [focusTarget]);

  const handleRecenter = () => {
    const map = mapRef.current;
    if (!map) return;
    map.flyTo(TRI_CITY_CENTER, TRI_CITY_DEFAULT_ZOOM, { duration: 0.5 });
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0D141C]">
      <div
        ref={containerRef}
        className={`h-full w-full ${isPickingLocation ? 'pin-drop-cursor' : ''}`}
      />

      {/* Pin-drop guidance overlay when active */}
      {isPickingLocation && (
        <div className="pointer-events-none absolute inset-x-3 top-3 z-[500] flex justify-center">
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-emerald-400/50 bg-[#0d1c19]/95 px-4 py-2 text-sm text-emerald-100 shadow-2xl shadow-black/60 backdrop-blur-md">
            <Crosshair className="h-4 w-4 shrink-0 text-emerald-400" />
            <span className="font-medium">Tap the map to place your sighting pin</span>
            <button
              type="button"
              onClick={onCancelPickLocation}
              className="ml-1 inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-100 hover:bg-emerald-500/25 whitespace-nowrap"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Top-right compact floating map controls */}
      <div className="absolute right-3 top-3 z-[450] flex flex-col items-end gap-2">
        <button
          type="button"
          onClick={handleRecenter}
          title="Recenter on Newport Beach / Costa Mesa / Irvine"
          aria-label="Recenter map"
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700/80 bg-[#111821]/92 text-slate-100 shadow-lg shadow-black/50 backdrop-blur-md transition-colors hover:bg-slate-800 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
        >
          <LocateFixed className="h-5 w-5" />
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setLayerMenuOpen((prev) => !prev);
              setSourcesMenuOpen(false);
            }}
            title="Switch map basemap"
            aria-label="Switch map basemap"
            aria-expanded={layerMenuOpen}
            className={`flex h-11 w-11 items-center justify-center rounded-xl border shadow-lg shadow-black/50 backdrop-blur-md transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
              layerMenuOpen
                ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                : 'border-slate-700/80 bg-[#111821]/92 text-slate-100 hover:bg-slate-800'
            }`}
          >
            <Layers className="h-5 w-5" />
          </button>

          {layerMenuOpen && (
            <div className="absolute right-0 top-[52px] w-52 rounded-xl border border-slate-700/90 bg-[#111821]/96 p-1.5 shadow-2xl shadow-black/65 backdrop-blur-md">
              <div className="px-2.5 pb-1 pt-1 text-[11px] font-medium text-slate-400">
                Basemap Style
              </div>
              {Object.values(MAP_TILE_CONFIGS).map((cfg) => {
                const active = cfg.id === mapStyle;
                return (
                  <button
                    key={cfg.id}
                    type="button"
                    onClick={() => {
                      onMapStyleChange(cfg.id);
                      setLayerMenuOpen(false);
                    }}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-3 text-left text-xs font-medium transition-colors ${
                      active
                        ? 'bg-sky-500/20 text-sky-200'
                        : 'text-slate-200 hover:bg-slate-800/90'
                    }`}
                  >
                    <span>{cfg.label}</span>
                    {active && (
                      <span className="h-2 w-2 rounded-full bg-sky-400" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={() => {
              setSourcesMenuOpen((prev) => !prev);
              setLayerMenuOpen(false);
            }}
            title="Local accident & police sources"
            aria-label="Open local incident and accident sources"
            aria-expanded={sourcesMenuOpen}
            className={`flex h-11 w-11 items-center justify-center rounded-xl border shadow-lg shadow-black/50 backdrop-blur-md transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
              sourcesMenuOpen
                ? 'border-sky-400/70 bg-sky-500/20 text-sky-200'
                : 'border-slate-700/80 bg-[#111821]/92 text-slate-100 hover:bg-slate-800'
            }`}
          >
            <BookOpen className="h-5 w-5" />
          </button>

          {sourcesMenuOpen && (
            <div
              role="dialog"
              aria-label="Local accident and police sources"
              className="absolute right-0 top-[52px] flex max-h-[min(62dvh,460px)] w-[min(90vw,340px)] flex-col overflow-hidden rounded-2xl border border-slate-700/90 bg-[#111821]/96 shadow-2xl shadow-black/75 backdrop-blur-md"
            >
              <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-3.5 py-2.5">
                <div>
                  <div className="text-xs font-semibold text-slate-100">
                    Accident &amp; Local Sources
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Newport Beach · Back Bay · Tri-City
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSourcesMenuOpen(false)}
                  aria-label="Close sources list"
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="civic-scroll min-h-0 flex-1 overflow-y-auto">
                <div className="border-b border-slate-800/90 bg-[#0d141c]/80 p-2.5">
                  <div className="mb-1.5 px-1 text-[11px] font-medium text-slate-400">
                    Open Live Embedded Dashboard
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSourcesMenuOpen(false);
                        onOpenNbDashboard('police');
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-blue-500/40 bg-blue-500/15 px-2 text-xs font-semibold text-blue-200 hover:bg-blue-500/25 whitespace-nowrap"
                    >
                      <Shield className="h-3.5 w-3.5 shrink-0" />
                      NBPD
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSourcesMenuOpen(false);
                        onOpenNbDashboard('fire');
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-red-500/40 bg-red-500/15 px-2 text-xs font-semibold text-red-200 hover:bg-red-500/25 whitespace-nowrap"
                    >
                      <Flame className="h-3.5 w-3.5 shrink-0" />
                      NBFD
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSourcesMenuOpen(false);
                        onOpenNbDashboard('traffic');
                      }}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border border-amber-500/40 bg-amber-500/15 px-2 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 whitespace-nowrap"
                    >
                      <TrafficCone className="h-3.5 w-3.5 shrink-0" />
                      Traffic
                    </button>
                  </div>
                </div>

                <ul className="divide-y divide-slate-800/75">
                  {OFFICIAL_LOCAL_PORTALS.map((portal) => {
                    const isTel = portal.url.startsWith('tel:');
                    return (
                      <li key={portal.id}>
                        <a
                          href={portal.url}
                          target={isTel ? undefined : '_blank'}
                          rel={isTel ? undefined : 'noopener noreferrer'}
                          className="flex min-h-[46px] items-start justify-between gap-2.5 px-3.5 py-2.5 transition-colors hover:bg-slate-800/55"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-sky-300">{portal.name}</div>
                            <div className="mt-0.5 text-[11px] text-slate-400">
                              {portal.coverage}
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500">{portal.note}</div>
                          </div>
                          {isTel ? (
                            <Phone className="mt-1 h-4 w-4 shrink-0 text-emerald-400" />
                          ) : (
                            <ExternalLink className="mt-1 h-4 w-4 shrink-0 text-slate-500" />
                          )}
                        </a>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom overlay layer: Detail card OR compact clickable legend + FAB */}
      <div className="pointer-events-none absolute inset-x-3 bottom-6 z-[450] flex items-end justify-between gap-3">
        <div className="min-w-0 flex-1">
          {selectedEvent ? (
            <EventDetailCard
              event={selectedEvent}
              onClose={() => onSelectEvent(null)}
              onDelete={onDeleteEvent}
            />
          ) : (
            <div
              aria-label="Map marker categories"
              className="pointer-events-auto inline-flex max-w-full items-center gap-1 overflow-x-auto no-scrollbar rounded-xl border border-slate-700/75 bg-[#111821]/90 p-1 shadow-lg shadow-black/50 backdrop-blur-md"
            >
              {CATEGORY_ORDER.map((catId) => {
                const meta = CATEGORY_META[catId];
                const isSelected = activeCategory === catId;
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => onCategoryChange(isSelected ? 'all' : catId)}
                    title={`Filter map to ${meta.label}`}
                    className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                      isSelected
                        ? 'bg-slate-700/90 text-white'
                        : activeCategory === 'all'
                          ? 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                          : 'text-slate-500 hover:bg-slate-800/80 hover:text-slate-200'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.color }}
                      aria-hidden="true"
                    />
                    <span>{meta.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Floating + Log Sighting CTA (bottom-right thumb zone) */}
        {!isPickingLocation && (
          <button
            type="button"
            onClick={onOpenLogSighting}
            className="pointer-events-auto inline-flex min-h-[48px] shrink-0 items-center gap-2 rounded-2xl bg-sky-500 px-4 text-sm font-semibold text-[#06121E] shadow-xl shadow-black/60 transition-transform transition-colors hover:bg-sky-400 active:scale-[0.97] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <Plus className="h-5 w-5 stroke-[2.5]" />
            <span>Log Sighting</span>
          </button>
        )}
      </div>
    </div>
  );
}
