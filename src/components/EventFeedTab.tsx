import { useState } from 'react';
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Flame,
  MapPin,
  Phone,
  Plus,
  RefreshCw,
  RotateCcw,
  Shield,
  Trash2,
} from 'lucide-react';
import type { CategoryFilter, CivicEvent, FireCallEntry, WeatherAlert } from '../types';
import { CATEGORY_META, CATEGORY_ORDER, OFFICIAL_LOCAL_PORTALS } from '../data/seed';
import { formatRelativeTime } from '../utils/storage';
import type { NbDashboardKey } from './NewportDashboardModal';

interface EventFeedTabProps {
  events: CivicEvent[];
  weatherAlerts: WeatherAlert[];
  fireCalls: FireCallEntry[];
  lastFetchedAt: number | null;
  isRefreshing: boolean;
  onRefreshLive: () => void;
  totalDemoCount: number;
  selectedEventId: string | null;
  activeCategory: CategoryFilter;
  onCategoryChange: (category: CategoryFilter) => void;
  onJumpToEvent: (event: CivicEvent) => void;
  onClearDemoData: () => void;
  onResetFilters: () => void;
  onOpenLogSighting: () => void;
  onOpenNbDashboard: (tab: NbDashboardKey) => void;
  hasActiveFilters: boolean;
}

export function EventFeedTab({
  events,
  weatherAlerts,
  fireCalls,
  lastFetchedAt,
  isRefreshing,
  onRefreshLive,
  totalDemoCount,
  selectedEventId,
  activeCategory,
  onCategoryChange,
  onJumpToEvent,
  onClearDemoData,
  onResetFilters,
  onOpenLogSighting,
  onOpenNbDashboard,
  hasActiveFilters,
}: EventFeedTabProps) {
  const [confirmClearDemo, setConfirmClearDemo] = useState(false);
  const [alertsExpanded, setAlertsExpanded] = useState(false);
  const [fireLogExpanded, setFireLogExpanded] = useState(false);
  const [portalsExpanded, setPortalsExpanded] = useState(false);

  const visibleDemoCount = events.filter((e) => e.isDemo).length;
  const visibleLiveCount = events.filter((e) => e.origin === 'live').length;
  const visibleUserCount = events.length - visibleDemoCount - visibleLiveCount;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Category filter + live refresh bar */}
      <div className="shrink-0 border-b border-slate-800/90 px-3 py-2">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => onCategoryChange('all')}
            className={`min-h-[44px] shrink-0 rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
              activeCategory === 'all'
                ? 'bg-sky-500/20 text-sky-200 ring-1 ring-inset ring-sky-400/40'
                : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
            }`}
          >
            All Categories
          </button>
          {CATEGORY_ORDER.map((catId) => {
            const meta = CATEGORY_META[catId];
            const active = activeCategory === catId;
            return (
              <button
                key={catId}
                type="button"
                onClick={() => onCategoryChange(active ? 'all' : catId)}
                className={`inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                  active
                    ? 'bg-slate-700/90 text-white ring-1 ring-inset ring-slate-500/60'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                <span
                  className="h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: meta.color }}
                  aria-hidden="true"
                />
                <span>{meta.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Feed summary + Live Refresh + Clear Demo Data */}
        <div className="mt-1 flex items-center justify-between gap-2 pl-1">
          <div className="min-w-0 text-xs text-slate-400 tabular-nums">
            <span className="font-semibold text-slate-200">{events.length}</span>{' '}
            {events.length === 1 ? 'event' : 'events'}
            {visibleLiveCount > 0 && (
              <>
                <span className="mx-1.5 text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-sky-300">{visibleLiveCount} live</span>
              </>
            )}
            {visibleUserCount > 0 && (
              <>
                <span className="mx-1.5 text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-emerald-300">{visibleUserCount} logged</span>
              </>
            )}
            {visibleDemoCount > 0 && (
              <>
                <span className="mx-1.5 text-slate-600" aria-hidden="true">
                  ·
                </span>
                <span className="text-amber-300">{visibleDemoCount} demo</span>
              </>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {totalDemoCount > 0 &&
              (confirmClearDemo ? (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmClearDemo(false)}
                    className="min-h-[44px] rounded-lg px-2 text-xs font-medium text-slate-300 hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearDemoData();
                      setConfirmClearDemo(false);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1 rounded-lg bg-amber-500 px-2.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap"
                  >
                    Clear
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearDemo(true)}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-lg px-2 text-xs font-medium text-amber-300/90 hover:bg-amber-500/12 whitespace-nowrap"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Demo
                </button>
              ))}

            <button
              type="button"
              onClick={onRefreshLive}
              disabled={isRefreshing}
              aria-label="Refresh live public feeds"
              title={
                lastFetchedAt
                  ? `Last updated ${formatRelativeTime(lastFetchedAt)}`
                  : 'Refresh live feeds'
              }
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700/80 bg-[#131b24] px-2.5 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-800 hover:text-white disabled:opacity-60 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-sky-400' : ''}`} />
              <span className="font-mono text-[11px] tabular-nums">
                {isRefreshing
                  ? 'Syncing'
                  : lastFetchedAt
                    ? formatRelativeTime(lastFetchedAt)
                    : 'Sync'}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable feed area */}
      <div className="civic-scroll min-h-0 flex-1 overflow-y-auto">
        {/* Direct embedded Newport Beach PD & Fire live dashboards bar */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800/85 bg-[#0d141c]/90 px-3 py-2">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold text-slate-200">Newport Beach Live Calls</div>
            <div className="truncate text-[10px] text-slate-400">
              Official ArcGIS Dashboards (10-min refresh)
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onOpenNbDashboard('police')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-500/15 px-3 text-xs font-semibold text-blue-200 transition-colors hover:bg-blue-500/25 whitespace-nowrap"
            >
              <Shield className="h-3.5 w-3.5 shrink-0" />
              NBPD
            </button>
            <button
              type="button"
              onClick={() => onOpenNbDashboard('fire')}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-500/15 px-3 text-xs font-semibold text-red-200 transition-colors hover:bg-red-500/25 whitespace-nowrap"
            >
              <Flame className="h-3.5 w-3.5 shrink-0" />
              NBFD
            </button>
          </div>
        </div>

        {/* Active NWS Weather Alerts banner */}
        {weatherAlerts.length > 0 && (
          <div className="border-b border-amber-500/25 bg-amber-500/10">
            <button
              type="button"
              onClick={() => setAlertsExpanded((prev) => !prev)}
              className="flex min-h-[44px] w-full items-center justify-between gap-2 px-3.5 py-2 text-left"
            >
              <span className="inline-flex min-w-0 items-center gap-2 text-xs font-semibold text-amber-200">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                <span className="truncate">
                  NWS Alert: {weatherAlerts[0].event}
                  {weatherAlerts.length > 1 ? ` (+${weatherAlerts.length - 1})` : ''}
                </span>
              </span>
              {alertsExpanded ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-amber-300" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-amber-300" />
              )}
            </button>
            {alertsExpanded && (
              <div className="space-y-2.5 border-t border-amber-500/20 px-3.5 py-2.5 text-xs">
                {weatherAlerts.map((alert) => (
                  <div key={alert.id} className="space-y-1">
                    <div className="font-semibold text-amber-100">{alert.headline}</div>
                    <p className="text-slate-300">{alert.areaDesc}</p>
                    <a
                      href={alert.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-sky-300 hover:underline"
                    >
                      Open NWS Advisory
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Mapped live + personal events */}
        {events.length === 0 ? (
          <div className="flex min-h-[200px] flex-col items-center justify-center px-6 py-8 text-center">
            <p className="text-sm font-semibold text-slate-200">
              {isRefreshing ? 'Loading live Orange County feeds…' : 'No matching events in this view'}
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
              {hasActiveFilters
                ? 'Try switching to 7d or All cities, or clearing your search filter.'
                : 'Tap Sync to fetch Costa Mesa PD, Caltrans D12 closures, NWS alerts, and USGS seismic feeds.'}
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={onResetFilters}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-4 text-xs font-semibold text-slate-100 hover:bg-slate-700 whitespace-nowrap"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Filters
                </button>
              )}
              <button
                type="button"
                onClick={onOpenLogSighting}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-sky-500 px-4 text-xs font-semibold text-[#06121E] hover:bg-sky-400 whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Log Sighting
              </button>
            </div>
          </div>
        ) : (
          <ul className="divide-y divide-slate-800/80">
            {events.map((ev) => {
              const meta = CATEGORY_META[ev.category];
              const isSelected = ev.id === selectedEventId;
              const isLive = ev.origin === 'live';
              return (
                <li
                  key={ev.id}
                  className={`transition-colors ${
                    isSelected ? 'bg-sky-500/10' : 'hover:bg-slate-800/45'
                  }`}
                >
                  <div className="flex items-start gap-2 px-3.5 py-3">
                    <button
                      type="button"
                      onClick={() => onJumpToEvent(ev)}
                      className="min-w-0 flex-1 rounded-lg text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
                    >
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-medium text-slate-400">
                        <span className={`inline-flex items-center gap-1.5 ${meta.textClass}`}>
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: meta.color }}
                            aria-hidden="true"
                          />
                          {meta.shortLabel}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="text-slate-300">{ev.city}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-slate-400">
                          {ev.isActiveNow
                            ? 'Active'
                            : ev.isScheduled
                              ? 'Scheduled'
                              : formatRelativeTime(ev.timestamp)}
                        </span>
                        <span aria-hidden="true">·</span>
                        {isLive ? (
                          <span className="font-mono text-[10px] text-sky-300/90">Live</span>
                        ) : ev.isDemo ? (
                          <span className="font-mono text-[10px] text-amber-300/90">Demo</span>
                        ) : (
                          <span className="font-mono text-[10px] text-emerald-300">My Log</span>
                        )}
                      </div>

                      <h4 className="mt-1 text-sm font-semibold leading-snug text-slate-100">
                        {ev.title}
                      </h4>

                      {ev.notes && (
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-400">
                          {ev.notes}
                        </p>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onJumpToEvent(ev)}
                      aria-label={`Show ${ev.title} on map`}
                      title="Jump to event on map"
                      className={`flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl border transition-colors active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                        isSelected
                          ? 'border-sky-400/60 bg-sky-500/20 text-sky-200'
                          : 'border-slate-700/80 bg-slate-800/60 text-slate-300 hover:border-slate-600 hover:bg-slate-700/80 hover:text-white'
                      }`}
                    >
                      <MapPin className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {/* Collapsible Costa Mesa Fire/EMS 24h text log (honest block-level feed without fake GPS pins) */}
        {fireCalls.length > 0 && (
          <div className="border-t border-slate-800/90 bg-[#0d141c]/70">
            <button
              type="button"
              onClick={() => setFireLogExpanded((prev) => !prev)}
              className="flex min-h-[46px] w-full items-center justify-between gap-2 px-3.5 text-left hover:bg-slate-800/40"
            >
              <span className="inline-flex min-w-0 items-center gap-2 text-xs font-semibold text-slate-200">
                <Flame className="h-4 w-4 shrink-0 text-red-400" />
                <span className="truncate">Costa Mesa Fire / EMS Log (24h)</span>
                <span className="font-mono text-[11px] font-normal text-slate-400 tabular-nums">
                  {fireCalls.length}
                </span>
              </span>
              {fireLogExpanded ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
              )}
            </button>
            {fireLogExpanded && (
              <div className="border-t border-slate-800/80">
                <p className="px-3.5 py-2 text-[11px] text-slate-400">
                  Live text log from CMFD public GIS. Exact map coordinates are omitted by the city
                  for medical privacy.
                </p>
                <ul className="divide-y divide-slate-800/70">
                  {fireCalls.map((call) => (
                    <li key={call.id} className="px-3.5 py-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-slate-200">{call.nature}</span>
                        <span className="shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                          {formatRelativeTime(call.timestamp)}
                        </span>
                      </div>
                      <div className="mt-0.5 text-slate-400">
                        {call.location}
                        {call.code ? ` · ${call.code}` : ''}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Collapsible Official Local Portals (for agencies blocking direct browser CORS fetches) */}
        <div className="border-t border-slate-800/90 bg-[#0d141c]/50">
          <button
            type="button"
            onClick={() => setPortalsExpanded((prev) => !prev)}
            className="flex min-h-[46px] w-full items-center justify-between gap-2 px-3.5 text-left hover:bg-slate-800/40"
          >
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-200">
              <ExternalLink className="h-4 w-4 shrink-0 text-slate-400" />
              Official Portals &amp; Accident Logs (NBPD, NextRequest, News)
            </span>
            {portalsExpanded ? (
              <ChevronUp className="h-4 w-4 shrink-0 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
            )}
          </button>
          {portalsExpanded && (
            <ul className="divide-y divide-slate-800/70 border-t border-slate-800/80">
              {OFFICIAL_LOCAL_PORTALS.map((portal) => {
                const isTel = portal.url.startsWith('tel:');
                return (
                  <li key={portal.id}>
                    <a
                      href={portal.url}
                      target={isTel ? undefined : '_blank'}
                      rel={isTel ? undefined : 'noopener noreferrer'}
                      className="flex min-h-[48px] items-start justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-slate-800/50"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-sky-300">{portal.name}</div>
                        <div className="mt-0.5 text-[11px] text-slate-400">{portal.coverage}</div>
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
          )}
        </div>
      </div>
    </div>
  );
}
