/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  List,
  Radio,
  Search,
  Settings,
  X,
} from 'lucide-react';
import type {
  CategoryFilter,
  City,
  CityFilter,
  CivicEvent,
  CustomStreamSlot,
  FeedSourceStatus,
  FireCallEntry,
  MapStyleId,
  SideTab,
  TimeFilter,
  WeatherAlert,
} from './types';
import {
  CITY_COORDS,
  DEFAULT_CUSTOM_SLOTS,
  TRI_CITY_CENTER,
  TRI_CITY_DEFAULT_ZOOM,
} from './data/seed';
import {
  exportLogsAsJson,
  loadCustomStreams,
  loadEvents,
  loadLiveCache,
  loadMapStyle,
  loadSampleDemoEvents,
  loadScratchpad,
  resetAllLocalData,
  saveCustomStreams,
  saveEvents,
  saveLiveCache,
  saveMapStyle,
  saveScratchpad,
} from './utils/storage';
import { fetchAllLiveFeeds } from './services/liveFeeds';
import { CivicMap, type MapFocusTarget } from './components/CivicMap';
import { EventFeedTab } from './components/EventFeedTab';
import { AudioStatusTab } from './components/AudioStatusTab';
import { LogSightingModal } from './components/LogSightingModal';
import { SettingsModal } from './components/SettingsModal';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { NewportDashboardModal, type NbDashboardKey } from './components/NewportDashboardModal';

const CITY_FILTERS: { id: CityFilter; label: string }[] = [
  { id: 'All', label: 'All' },
  { id: 'Newport Beach', label: 'Newport Beach' },
  { id: 'Costa Mesa', label: 'Costa Mesa' },
  { id: 'Irvine', label: 'Irvine' },
];

const TIME_FILTERS: { id: TimeFilter; label: string; windowMs: number }[] = [
  { id: 'live', label: 'Live', windowMs: 3 * 60 * 60 * 1000 },
  { id: '24h', label: '24h', windowMs: 24 * 60 * 60 * 1000 },
  { id: '7d', label: '7d', windowMs: 7 * 24 * 60 * 60 * 1000 },
];

const INITIAL_FEED_STATUSES: FeedSourceStatus[] = [
  { id: 'cmpd', label: 'Costa Mesa PD', coverage: 'Costa Mesa · 7-day GIS', status: 'idle', count: 0 },
  { id: 'cmfd', label: 'Costa Mesa Fire / EMS', coverage: 'Costa Mesa · 24h block log', status: 'idle', count: 0 },
  { id: 'cnb_traffic', label: 'Newport Beach Advisories', coverage: 'Newport Beach · Live city GIS', status: 'idle', count: 0 },
  { id: 'cnb_evac', label: 'Newport Beach Evac Zones', coverage: 'Newport Beach · Zone status', status: 'idle', count: 0 },
  { id: 'nb_news', label: 'Patch Newport Beach News', coverage: 'Newport Beach · Safety & crash RSS', status: 'idle', count: 0 },
  { id: 'caltrans', label: 'Caltrans D12 Closures', coverage: 'Newport Beach, Costa Mesa, Irvine', status: 'idle', count: 0 },
  { id: 'nws', label: 'NWS Weather Alerts', coverage: 'Orange County (CAC059)', status: 'idle', count: 0 },
  { id: 'usgs', label: 'USGS Seismic', coverage: 'Orange County region', status: 'idle', count: 0 },
];

const AUTO_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

export default function App() {
  const initialCache = useMemo(() => loadLiveCache(), []);

  // Local user-created & optional demo events persisted to localStorage
  const [localEvents, setLocalEvents] = useState<CivicEvent[]>(() => loadEvents());

  // Live public Orange County feeds (hydrated from cache for instant offline-ready load)
  const [liveEvents, setLiveEvents] = useState<CivicEvent[]>(() => initialCache?.events ?? []);
  const [weatherAlerts, setWeatherAlerts] = useState<WeatherAlert[]>(() => initialCache?.weatherAlerts ?? []);
  const [fireCalls, setFireCalls] = useState<FireCallEntry[]>(() => initialCache?.fireCalls ?? []);
  const [feedStatuses, setFeedStatuses] = useState<FeedSourceStatus[]>(() => initialCache?.statuses ?? INITIAL_FEED_STATUSES);
  const [lastFetchedAt, setLastFetchedAt] = useState<number | null>(() => initialCache?.fetchedAt ?? null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const [streams, setStreams] = useState<CustomStreamSlot[]>(() => loadCustomStreams());
  const [scratchpad, setScratchpad] = useState<string>(() => loadScratchpad());
  const [mapStyle, setMapStyle] = useState<MapStyleId>(() => loadMapStyle());

  // Filters
  const [cityFilter, setCityFilter] = useState<CityFilter>('All');
  const [timeFilter, setTimeFilter] = useState<TimeFilter>('7d');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Navigation & UI state
  const [sideTab, setSideTab] = useState<SideTab>('feed');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [isPanelExpandedPortrait, setIsPanelExpandedPortrait] = useState(false);
  const [isLogModalOpen, setIsLogModalOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [nbDashboardModal, setNbDashboardModal] = useState<{ open: boolean; tab: NbDashboardKey }>({
    open: false,
    tab: 'police',
  });

  // Pin-drop state for Log Sighting
  const [isPickingLocation, setIsPickingLocation] = useState(false);
  const [pickedCoords, setPickedCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Map focus sequence counter
  const [focusTarget, setFocusTarget] = useState<MapFocusTarget | null>(null);
  const focusSeqRef = useRef(0);

  // Refresh clock so relative timestamps stay current
  const [nowTick, setNowTick] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowTick(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, []);

  // Lightweight inline toast message
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Fetch all live public Orange County feeds
  const refreshLiveFeeds = useCallback(
    async (silent = false) => {
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        if (!silent) showToast('Offline — showing last cached events.');
        return;
      }
      setIsRefreshing(true);
      setFeedStatuses((prev) => prev.map((s) => ({ ...s, status: 'loading' })));
      try {
        const result = await fetchAllLiveFeeds();
        setLiveEvents(result.events);
        setWeatherAlerts(result.weatherAlerts);
        setFireCalls(result.fireCalls);
        setFeedStatuses(result.statuses);
        setLastFetchedAt(result.fetchedAt);
        setNowTick(Date.now());
        saveLiveCache(result);
        const okCount = result.statuses.filter((s) => s.status === 'ok').length;
        if (!silent) {
          showToast(
            okCount > 0
              ? `Synced ${result.events.length} live items from ${okCount} sources.`
              : 'Live sources unavailable right now.'
          );
        }
      } catch {
        if (!silent) showToast('Could not reach live feeds. Showing cached data.');
      } finally {
        setIsRefreshing(false);
      }
    },
    [showToast]
  );

  // Auto-fetch on mount + every 5 minutes
  useEffect(() => {
    void refreshLiveFeeds(true);
    const intervalId = window.setInterval(() => {
      void refreshLiveFeeds(true);
    }, AUTO_REFRESH_INTERVAL_MS);
    return () => window.clearInterval(intervalId);
  }, [refreshLiveFeeds]);

  // Persist local state to localStorage
  useEffect(() => {
    saveEvents(localEvents);
  }, [localEvents]);

  useEffect(() => {
    saveCustomStreams(streams);
  }, [streams]);

  useEffect(() => {
    saveScratchpad(scratchpad);
  }, [scratchpad]);

  useEffect(() => {
    saveMapStyle(mapStyle);
  }, [mapStyle]);

  // Escape key cancels modals or pin picking
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isPickingLocation) {
        setIsPickingLocation(false);
        setIsLogModalOpen(true);
      } else if (isLogModalOpen) {
        setIsLogModalOpen(false);
        setPickedCoords(null);
      } else if (nbDashboardModal.open) {
        setNbDashboardModal((prev) => ({ ...prev, open: false }));
      } else if (isSettingsOpen) {
        setIsSettingsOpen(false);
      } else if (selectedEventId) {
        setSelectedEventId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isPickingLocation, isLogModalOpen, isSettingsOpen, nbDashboardModal.open, selectedEventId]);

  const triggerFocus = useCallback((lat: number, lng: number, zoom: number) => {
    focusSeqRef.current += 1;
    setFocusTarget({ lat, lng, zoom, seq: focusSeqRef.current });
  }, []);

  const allEvents = useMemo(
    () => [...localEvents, ...liveEvents].sort((a, b) => b.timestamp - a.timestamp),
    [localEvents, liveEvents]
  );

  const totalDemoCount = useMemo(() => localEvents.filter((e) => e.isDemo).length, [localEvents]);
  const userLogCount = localEvents.length - totalDemoCount;

  const filteredEvents = useMemo(() => {
    const activeWindow = TIME_FILTERS.find((t) => t.id === timeFilter)?.windowMs ?? Infinity;
    const cutoff = nowTick - activeWindow;
    const q = searchQuery.trim().toLowerCase();

    return allEvents.filter((ev) => {
      if (cityFilter !== 'All' && ev.city !== cityFilter) return false;
      if (categoryFilter !== 'all' && ev.category !== categoryFilter) return false;
      if (timeFilter === 'live') {
        if (!ev.isActiveNow && ev.timestamp < cutoff) return false;
      } else if (ev.timestamp < cutoff) {
        return false;
      }
      if (q) {
        const haystack = `${ev.title} ${ev.city} ${ev.neighborhood} ${ev.notes} ${ev.source} ${ev.category}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [allEvents, cityFilter, categoryFilter, timeFilter, searchQuery, nowTick]);

  const selectedEvent = useMemo(
    () => allEvents.find((e) => e.id === selectedEventId) ?? null,
    [allEvents, selectedEventId]
  );

  useEffect(() => {
    if (selectedEventId && !allEvents.some((e) => e.id === selectedEventId)) {
      setSelectedEventId(null);
    }
  }, [allEvents, selectedEventId]);

  const handleCitySelect = (city: CityFilter) => {
    setCityFilter(city);
    if (city === 'All') {
      triggerFocus(TRI_CITY_CENTER[0], TRI_CITY_CENTER[1], TRI_CITY_DEFAULT_ZOOM);
    } else {
      const target = CITY_COORDS[city];
      triggerFocus(target.lat, target.lng, target.zoom);
    }
  };

  const handleJumpToEvent = (ev: CivicEvent) => {
    setSelectedEventId(ev.id);
    setIsPanelExpandedPortrait(false);
    triggerFocus(ev.lat, ev.lng, 14);
  };

  const handleSaveSighting = (newEvent: CivicEvent) => {
    setLocalEvents((prev) => [newEvent, ...prev]);
    setIsLogModalOpen(false);
    setIsPickingLocation(false);
    setPickedCoords(null);
    setSelectedEventId(newEvent.id);
    setIsPanelExpandedPortrait(false);
    setNowTick(Date.now());
    if (cityFilter !== 'All' && cityFilter !== newEvent.city) {
      setCityFilter('All');
    }
    if (categoryFilter !== 'all' && categoryFilter !== newEvent.category) {
      setCategoryFilter('all');
    }
    triggerFocus(newEvent.lat, newEvent.lng, 14);
    showToast('Sighting saved to map and local storage.');
  };

  const handleDeleteEvent = (id: string) => {
    setLocalEvents((prev) => prev.filter((e) => e.id !== id));
    if (selectedEventId === id) {
      setSelectedEventId(null);
    }
    showToast('Personal sighting deleted.');
  };

  const handleClearDemoData = () => {
    setLocalEvents((prev) => prev.filter((e) => !e.isDemo));
    showToast('Demo events cleared.');
  };

  const handleRestoreDemoData = () => {
    const freshDemo = loadSampleDemoEvents();
    setLocalEvents((prev) => {
      const userLogs = prev.filter((e) => !e.isDemo);
      return [...userLogs, ...freshDemo];
    });
    setNowTick(Date.now());
    showToast('Loaded 12 sample demo events.');
  };

  const handleResetAll = () => {
    resetAllLocalData();
    setLocalEvents([]);
    setStreams(loadCustomStreams());
    setScratchpad('');
    setMapStyle('carto-dark');
    setCityFilter('All');
    setTimeFilter('7d');
    setCategoryFilter('all');
    setSearchQuery('');
    setSelectedEventId(null);
    triggerFocus(TRI_CITY_CENTER[0], TRI_CITY_CENTER[1], TRI_CITY_DEFAULT_ZOOM);
    void refreshLiveFeeds(true);
  };

  const handleUpdateStreamUrl = (id: string, url: string) => {
    setStreams((prev) => prev.map((s) => (s.id === id ? { ...s, url } : s)));
  };

  const handleResetStreams = () => {
    setStreams(DEFAULT_CUSTOM_SLOTS);
    showToast('Restored verified NOAA Weather Radio streams.');
  };

  const handleResetFilters = () => {
    setCityFilter('All');
    setTimeFilter('7d');
    setCategoryFilter('all');
    setSearchQuery('');
    triggerFocus(TRI_CITY_CENTER[0], TRI_CITY_CENTER[1], TRI_CITY_DEFAULT_ZOOM);
  };

  const hasActiveFilters =
    cityFilter !== 'All' ||
    timeFilter !== '7d' ||
    categoryFilter !== 'all' ||
    searchQuery.trim().length > 0;

  const initialModalCity: City = cityFilter === 'All' ? 'Costa Mesa' : cityFilter;

  return (
    <div className="flex h-dvh w-full flex-col overflow-hidden bg-[#0B1117] text-[#F1F5F9]">
      {/* Compact Header / Filter Bar tuned for 1340x800 landscape & 800x1340 portrait */}
      <header className="z-20 shrink-0 border-b border-slate-800/90 bg-[#0d141c]/95 backdrop-blur-md">
        {/* Landscape single-row compact bar (also desktop wide) */}
        <div className="hidden landscape:flex landscape:h-[60px] landscape:items-center landscape:gap-2.5 landscape:px-3">
          <div className="shrink-0 pr-1 text-base font-bold tracking-tight text-slate-100 whitespace-nowrap">
            CivicPulse OC
          </div>

          <div
            className="flex shrink-0 items-center gap-1 rounded-xl bg-[#131b24] p-1"
            role="group"
            aria-label="Filter by city"
          >
            {CITY_FILTERS.map((c) => {
              const active = cityFilter === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleCitySelect(c.id)}
                  className={`min-h-[44px] shrink-0 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                    active
                      ? 'bg-sky-500 text-[#06121E]'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {c.label}
                </button>
              );
            })}
          </div>

          <div
            className="flex shrink-0 items-center gap-1 rounded-xl bg-[#131b24] p-1"
            role="group"
            aria-label="Filter by time window"
          >
            {TIME_FILTERS.map((t) => {
              const active = timeFilter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTimeFilter(t.id)}
                  className={`min-h-[44px] shrink-0 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                    active
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>

          <div className="relative min-w-[140px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search street, agency, notes..."
              aria-label="Search events"
              className="min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#131b24] pl-9 pr-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-0 top-0 flex h-[44px] w-[44px] items-center justify-center rounded-xl text-slate-400 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <PWAInstallButton variant="header" />

          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            aria-label="Open settings and export"
            title="Settings, Sources & Export JSON"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-[#131b24] text-slate-200 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            <Settings className="h-5 w-5" />
          </button>
        </div>

        {/* Portrait compact 2-row header */}
        <div className="flex flex-col gap-1.5 px-3 py-2 landscape:hidden">
          <div className="flex items-center gap-2">
            <div className="shrink-0 text-base font-bold tracking-tight text-slate-100 whitespace-nowrap">
              CivicPulse OC
            </div>

            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search events..."
                aria-label="Search events"
                className="min-h-[44px] w-full rounded-xl border border-slate-700/80 bg-[#131b24] pl-9 pr-9 text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-0 top-0 flex h-[44px] w-[44px] items-center justify-center rounded-xl text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <PWAInstallButton variant="header" />

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label="Open settings and export"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-[#131b24] text-slate-200 hover:bg-slate-800 hover:text-white"
            >
              <Settings className="h-5 w-5" />
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 overflow-x-auto no-scrollbar">
            <div className="flex shrink-0 items-center gap-1" role="group" aria-label="Filter by city">
              {CITY_FILTERS.map((c) => {
                const active = cityFilter === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleCitySelect(c.id)}
                    className={`min-h-[44px] shrink-0 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-sky-500 text-[#06121E]'
                        : 'bg-[#131b24] text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>

            <div className="flex shrink-0 items-center gap-1 rounded-xl bg-[#131b24] p-0.5" role="group" aria-label="Filter by time window">
              {TIME_FILTERS.map((t) => {
                const active = timeFilter === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTimeFilter(t.id)}
                    className={`min-h-[44px] shrink-0 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-slate-700 text-white'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="relative flex min-h-0 flex-1 flex-col landscape:flex-row">
        <section
          aria-label="Interactive incident map"
          className={`relative min-h-0 w-full shrink-0 transition-none landscape:h-full landscape:w-[60%] ${
            isPanelExpandedPortrait ? 'h-[30%]' : 'h-[55%]'
          }`}
        >
          <CivicMap
            events={filteredEvents}
            selectedEvent={selectedEvent}
            activeCategory={categoryFilter}
            onCategoryChange={setCategoryFilter}
            onSelectEvent={(ev) => setSelectedEventId(ev ? ev.id : null)}
            onDeleteEvent={handleDeleteEvent}
            onOpenLogSighting={() => {
              setPickedCoords(null);
              setIsPickingLocation(false);
              setIsLogModalOpen(true);
            }}
            mapStyle={mapStyle}
            onMapStyleChange={setMapStyle}
            focusTarget={focusTarget}
            isPickingLocation={isPickingLocation}
            pickedCoords={pickedCoords}
            onPickLocation={(lat, lng) => {
              setPickedCoords({ lat, lng });
              setIsPickingLocation(false);
              setIsLogModalOpen(true);
            }}
            onCancelPickLocation={() => {
              setIsPickingLocation(false);
              setIsLogModalOpen(true);
            }}
            onOpenNbDashboard={(tab) => setNbDashboardModal({ open: true, tab })}
          />
        </section>

        <aside
          aria-label="Event feed and scanner status"
          className="flex min-h-0 w-full flex-1 flex-col border-t border-slate-800/90 bg-[#111821] landscape:h-full landscape:w-[40%] landscape:border-l landscape:border-t-0"
        >
          <div className="flex shrink-0 items-center gap-1 border-b border-slate-800/90 bg-[#0d141c]/90 px-2 py-1.5">
            <div className="grid flex-1 grid-cols-2 gap-1" role="tablist" aria-label="Side panel sections">
              <button
                type="button"
                role="tab"
                aria-selected={sideTab === 'feed'}
                onClick={() => setSideTab('feed')}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                  sideTab === 'feed'
                    ? 'bg-slate-800 text-white shadow-inner'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <List className="h-4 w-4 shrink-0" />
                <span>Event Feed</span>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {filteredEvents.length}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={sideTab === 'audio'}
                onClick={() => setSideTab('audio')}
                className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                  sideTab === 'audio'
                    ? 'bg-slate-800 text-white shadow-inner'
                    : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
                }`}
              >
                <Radio className="h-4 w-4 shrink-0" />
                <span>Audio Status</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setIsPanelExpandedPortrait((prev) => !prev)}
              aria-label={isPanelExpandedPortrait ? 'Restore map height' : 'Expand panel height'}
              title={isPanelExpandedPortrait ? 'Restore split' : 'Expand panel'}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-[#131b24] text-slate-200 hover:bg-slate-800 landscape:hidden"
            >
              {isPanelExpandedPortrait ? (
                <ChevronDown className="h-5 w-5" />
              ) : (
                <ChevronUp className="h-5 w-5" />
              )}
            </button>
          </div>

          <div className="min-h-0 flex-1 overflow-hidden">
            {sideTab === 'feed' ? (
              <EventFeedTab
                events={filteredEvents}
                weatherAlerts={weatherAlerts}
                fireCalls={fireCalls}
                lastFetchedAt={lastFetchedAt}
                isRefreshing={isRefreshing}
                onRefreshLive={() => void refreshLiveFeeds(false)}
                totalDemoCount={totalDemoCount}
                selectedEventId={selectedEventId}
                activeCategory={categoryFilter}
                onCategoryChange={setCategoryFilter}
                onJumpToEvent={handleJumpToEvent}
                onClearDemoData={handleClearDemoData}
                onResetFilters={handleResetFilters}
                onOpenLogSighting={() => {
                  setPickedCoords(null);
                  setIsPickingLocation(false);
                  setIsLogModalOpen(true);
                }}
                onOpenNbDashboard={(tab) => setNbDashboardModal({ open: true, tab })}
                hasActiveFilters={hasActiveFilters}
              />
            ) : (
              <AudioStatusTab
                streams={streams}
                onUpdateStreamUrl={handleUpdateStreamUrl}
                onResetStreams={handleResetStreams}
                scratchpad={scratchpad}
                onScratchpadChange={setScratchpad}
              />
            )}
          </div>
        </aside>
      </main>

      <LogSightingModal
        isOpen={isLogModalOpen}
        initialCity={initialModalCity}
        pickedCoords={pickedCoords}
        onStartPickOnMap={() => {
          setIsLogModalOpen(false);
          setIsPanelExpandedPortrait(false);
          setIsPickingLocation(true);
        }}
        onClose={() => {
          setIsLogModalOpen(false);
          setPickedCoords(null);
        }}
        onSave={handleSaveSighting}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        userLogCount={userLogCount}
        demoEventCount={totalDemoCount}
        feedStatuses={feedStatuses}
        isRefreshingFeeds={isRefreshing}
        onRefreshFeeds={() => void refreshLiveFeeds(false)}
        mapStyle={mapStyle}
        onMapStyleChange={setMapStyle}
        onExportLogs={(includeAll) => exportLogsAsJson(allEvents, scratchpad, includeAll)}
        onClearDemoData={handleClearDemoData}
        onRestoreDemoData={handleRestoreDemoData}
        onResetAll={handleResetAll}
      />

      <NewportDashboardModal
        isOpen={nbDashboardModal.open}
        initialTab={nbDashboardModal.tab}
        onClose={() => setNbDashboardModal((prev) => ({ ...prev, open: false }))}
      />

      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed left-1/2 top-[72px] z-[1100] -translate-x-1/2 rounded-xl border border-slate-600/80 bg-[#17202b]/95 px-4 py-2.5 text-xs font-medium text-slate-100 shadow-xl shadow-black/60 backdrop-blur-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
