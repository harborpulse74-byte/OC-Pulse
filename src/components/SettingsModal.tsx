import { useState } from 'react';
import { Download, RefreshCw, RotateCcw, Trash2, X } from 'lucide-react';
import type { FeedSourceStatus, MapStyleId } from '../types';
import { MAP_TILE_CONFIGS } from '../data/seed';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  userLogCount: number;
  demoEventCount: number;
  feedStatuses: FeedSourceStatus[];
  isRefreshingFeeds: boolean;
  onRefreshFeeds: () => void;
  mapStyle: MapStyleId;
  onMapStyleChange: (style: MapStyleId) => void;
  onExportLogs: (includeAll: boolean) => number;
  onClearDemoData: () => void;
  onRestoreDemoData: () => void;
  onResetAll: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  userLogCount,
  demoEventCount,
  feedStatuses,
  isRefreshingFeeds,
  onRefreshFeeds,
  mapStyle,
  onMapStyleChange,
  onExportLogs,
  onClearDemoData,
  onRestoreDemoData,
  onResetAll,
}: SettingsModalProps) {
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  if (!isOpen) return null;

  const handleExport = (includeAll: boolean) => {
    const count = onExportLogs(includeAll);
    setExportMessage(
      count === 0 && !includeAll
        ? 'Exported JSON (0 personal logs + scratchpad).'
        : `Downloaded JSON with ${count} ${count === 1 ? 'entry' : 'entries'} and scratchpad.`
    );
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          setConfirmReset(false);
          onClose();
        }
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-slate-700/90 bg-[#111821] shadow-2xl shadow-black/70 sm:rounded-2xl">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 id="settings-modal-title" className="text-base font-semibold text-slate-100">
              Settings &amp; Data
            </h2>
            <p className="text-xs text-slate-400">
              Client-side live public feeds + local storage. No account required.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onClose();
            }}
            aria-label="Close settings"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="civic-scroll flex-1 space-y-5 overflow-y-auto px-5 py-4">
          {/* Live Data Sources status */}
          <section>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-semibold text-slate-200">Live Public Data Sources</h3>
              <button
                type="button"
                onClick={onRefreshFeeds}
                disabled={isRefreshingFeeds}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3 text-xs font-semibold text-slate-100 hover:bg-slate-700 disabled:opacity-60"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isRefreshingFeeds ? 'animate-spin text-sky-400' : ''}`} />
                Refresh Now
              </button>
            </div>
            <ul className="mt-2 divide-y divide-slate-800/80 rounded-xl border border-slate-800 bg-[#0d141c]">
              {feedStatuses.map((s) => (
                <li key={s.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-slate-200">{s.label}</div>
                    <div className="text-[11px] text-slate-500">{s.coverage}</div>
                  </div>
                  <span
                    className={`shrink-0 font-mono text-[11px] tabular-nums ${
                      s.status === 'ok'
                        ? 'text-emerald-300'
                        : s.status === 'error'
                          ? 'text-red-300'
                          : 'text-slate-400'
                    }`}
                  >
                    {s.status === 'ok'
                      ? `${s.count} items`
                      : s.status === 'loading'
                        ? 'Syncing…'
                        : s.status === 'error'
                          ? 'Unavailable'
                          : 'Pending'}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
              Newport Beach PD&apos;s raw API blocks direct browser requests (HTTP 403), so tap the{' '}
              <strong>Sources</strong> button on the map or <strong>NBPD</strong> /{' '}
              <strong>NBFD</strong> in the Event Feed for embedded official calls, alerts, press
              releases, NextRequest public records, and local news logs. Patch Newport Beach safety
              stories plot directly on the map with approximate pins.
            </p>
          </section>

          {/* App Install (PWA) */}
          <section className="border-t border-slate-800 pt-4">
            <h3 className="text-xs font-semibold text-slate-200">Install as Tablet App</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Run CivicPulse OC fullscreen with its own home-screen icon and cached offline shell.
            </p>
            <div className="mt-3">
              <PWAInstallButton variant="settings" />
            </div>
          </section>

          {/* Export section */}
          <section className="border-t border-slate-800 pt-4">
            <h3 className="text-xs font-semibold text-slate-200">Export Logs</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Download your sightings and field scratchpad as a JSON file stored on your device.
            </p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row">
              <button
                type="button"
                onClick={() => handleExport(false)}
                className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-sky-500 px-4 text-sm font-semibold text-[#06121E] transition-colors hover:bg-sky-400 whitespace-nowrap"
              >
                <Download className="h-4 w-4" />
                Export My Logs (JSON)
              </button>
              <button
                type="button"
                onClick={() => handleExport(true)}
                className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 text-xs font-semibold text-slate-100 hover:bg-slate-700 whitespace-nowrap"
              >
                Export All Events
              </button>
            </div>
            {exportMessage && (
              <p className="mt-2 text-xs font-medium text-emerald-300">{exportMessage}</p>
            )}
          </section>

          {/* Local Data Summary & Demo Controls */}
          <section className="border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-200">Stored on This Tablet</h3>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {userLogCount} personal · {demoEventCount} demo
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {demoEventCount > 0 ? (
                <button
                  type="button"
                  onClick={onClearDemoData}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 text-xs font-semibold text-amber-200 hover:bg-amber-500/20"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear Demo Data
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onRestoreDemoData}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/70 px-3.5 text-xs font-semibold text-slate-100 hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Load Sample Demo Events
                </button>
              )}

              {confirmReset ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="min-h-[44px] rounded-xl px-3 text-xs font-medium text-slate-300 hover:bg-slate-800"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onResetAll();
                      setConfirmReset(false);
                      setExportMessage('Local data cleared.');
                    }}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-red-600 px-3.5 text-xs font-semibold text-white hover:bg-red-500"
                  >
                    Confirm Full Reset
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                >
                  Reset All Local Data
                </button>
              )}
            </div>
          </section>

          {/* Basemap Style */}
          <section className="border-t border-slate-800 pt-4">
            <h3 className="text-xs font-semibold text-slate-200">Map Basemap</h3>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {Object.values(MAP_TILE_CONFIGS).map((cfg) => {
                const active = cfg.id === mapStyle;
                return (
                  <button
                    key={cfg.id}
                    type="button"
                    onClick={() => onMapStyleChange(cfg.id)}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-medium transition-colors ${
                      active
                        ? 'border-sky-400/70 bg-sky-500/18 text-white'
                        : 'border-slate-700/80 bg-[#0d141c] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {cfg.label}
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="flex shrink-0 justify-end border-t border-slate-800 bg-[#0d141c]/80 px-5 py-3">
          <button
            type="button"
            onClick={() => {
              setConfirmReset(false);
              onClose();
            }}
            className="min-h-[44px] rounded-xl border border-slate-700 px-5 text-sm font-medium text-slate-200 hover:bg-slate-800 hover:text-white"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
