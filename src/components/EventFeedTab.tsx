import { useState } from 'react';
import { MapPin, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { CategoryFilter, CivicEvent } from '../types';
import { CATEGORY_META, CATEGORY_ORDER } from '../data/seed';
import { formatRelativeTime } from '../utils/storage';

interface EventFeedTabProps {
  events: CivicEvent[];
  totalDemoCount: number;
  selectedEventId: string | null;
  activeCategory: CategoryFilter;
  onCategoryChange: (category: CategoryFilter) => void;
  onJumpToEvent: (event: CivicEvent) => void;
  onClearDemoData: () => void;
  onResetFilters: () => void;
  onOpenLogSighting: () => void;
  hasActiveFilters: boolean;
}

export function EventFeedTab({
  events,
  totalDemoCount,
  selectedEventId,
  activeCategory,
  onCategoryChange,
  onJumpToEvent,
  onClearDemoData,
  onResetFilters,
  onOpenLogSighting,
  hasActiveFilters,
}: EventFeedTabProps) {
  const [confirmClearDemo, setConfirmClearDemo] = useState(false);

  const visibleDemoCount = events.filter((e) => e.isDemo).length;
  const visibleUserCount = events.length - visibleDemoCount;

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Category filter row */}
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

        {/* Feed summary + Clear Demo Data action */}
        <div className="mt-1.5 flex items-center justify-between gap-2 px-1">
          <div className="min-w-0 text-xs text-slate-400 tabular-nums">
            <span className="font-semibold text-slate-200">{events.length}</span>{' '}
            {events.length === 1 ? 'event' : 'events'}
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
                <span>{visibleDemoCount} demo</span>
              </>
            )}
          </div>

          {totalDemoCount > 0 && (
            <div className="flex shrink-0 items-center gap-1.5">
              {confirmClearDemo ? (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmClearDemo(false)}
                    className="min-h-[44px] rounded-lg px-2.5 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white whitespace-nowrap"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClearDemoData();
                      setConfirmClearDemo(false);
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg bg-amber-500 px-3 text-xs font-semibold text-slate-950 hover:bg-amber-400 whitespace-nowrap"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Confirm Clear
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearDemo(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-amber-300/90 transition-colors hover:bg-amber-500/12 hover:text-amber-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Demo Data
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Scrollable feed rows */}
      <div className="civic-scroll min-h-0 flex-1 overflow-y-auto">
        {events.length === 0 ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center px-6 py-8 text-center">
            <p className="text-sm font-semibold text-slate-200">
              No matching events in this view
            </p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-400">
              {hasActiveFilters
                ? 'Try widening your time window, picking All cities, or clearing the search filter.'
                : 'Your feed is clear. Log a sighting from the map to keep track of local activity.'}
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
                      className="min-w-0 flex-1 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 rounded-lg"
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
                          {formatRelativeTime(ev.timestamp)}
                        </span>
                        {ev.isDemo ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[10px] text-amber-300/90">
                              Demo Data
                            </span>
                          </>
                        ) : (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono text-[10px] text-emerald-300">
                              My Log
                            </span>
                          </>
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
      </div>
    </div>
  );
}
