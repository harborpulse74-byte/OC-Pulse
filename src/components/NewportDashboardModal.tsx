import { useEffect, useState } from 'react';
import { ExternalLink, Flame, Shield, TrafficCone, X } from 'lucide-react';
import { NB_DASHBOARDS } from '../data/seed';

export type NbDashboardKey = 'police' | 'fire' | 'traffic';

interface NewportDashboardModalProps {
  isOpen: boolean;
  initialTab: NbDashboardKey;
  onClose: () => void;
}

export function NewportDashboardModal({
  isOpen,
  initialTab,
  onClose,
}: NewportDashboardModalProps) {
  const [tab, setTab] = useState<NbDashboardKey>(initialTab);
  const [isPortrait, setIsPortrait] = useState(
    typeof window !== 'undefined' ? window.innerHeight > window.innerWidth : false
  );

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, isOpen]);

  useEffect(() => {
    const updateOrientation = () => {
      setIsPortrait(window.innerHeight > window.innerWidth);
    };
    updateOrientation();
    window.addEventListener('resize', updateOrientation);
    return () => window.removeEventListener('resize', updateOrientation);
  }, []);

  if (!isOpen) return null;

  const activeUrl =
    tab === 'police'
      ? isPortrait
        ? NB_DASHBOARDS.policeMobile
        : NB_DASHBOARDS.policeDesktop
      : tab === 'fire'
        ? isPortrait
          ? NB_DASHBOARDS.fireMobile
          : NB_DASHBOARDS.fireDesktop
        : NB_DASHBOARDS.traffic;

  const activeLabel =
    tab === 'police'
      ? 'Newport Beach PD Calls for Service (Live · 10-min refresh)'
      : tab === 'fire'
        ? 'Newport Beach Fire Department Calls (Live)'
        : 'Newport Beach Traffic Advisories';

  return (
    <div
      className="fixed inset-0 z-[1050] flex items-center justify-center bg-black/80 p-2 backdrop-blur-sm sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={activeLabel}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex h-[94dvh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-700/90 bg-[#111821] shadow-2xl shadow-black/80">
        {/* Top bar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#0d141c] px-3 py-2">
          <div className="flex items-center gap-1 rounded-xl bg-[#131b24] p-1">
            <button
              type="button"
              onClick={() => setTab('police')}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'police'
                  ? 'bg-blue-500 text-[#04101d]'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Shield className="h-4 w-4 shrink-0" />
              NBPD Calls
            </button>
            <button
              type="button"
              onClick={() => setTab('fire')}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'fire'
                  ? 'bg-red-500 text-white'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Flame className="h-4 w-4 shrink-0" />
              NBFD Calls
            </button>
            <button
              type="button"
              onClick={() => setTab('traffic')}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap ${
                tab === 'traffic'
                  ? 'bg-amber-500 text-[#181002]'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <TrafficCone className="h-4 w-4 shrink-0" />
              Traffic
            </button>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={activeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/75 px-3 text-xs font-semibold text-slate-100 hover:bg-slate-700 whitespace-nowrap"
            >
              <span>Open in Browser</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Newport Beach dashboard viewer"
              className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Info strip */}
        <div className="shrink-0 border-b border-slate-800/80 bg-[#101720] px-4 py-1.5 text-[11px] text-slate-400">
          Official City of Newport Beach ArcGIS Dashboard — embedded directly because the city WAF
          blocks direct cross-origin API queries from GitHub Pages.
        </div>

        {/* Embedded official dashboard */}
        <div className="relative min-h-0 flex-1 bg-[#0b1117]">
          <iframe
            key={activeUrl}
            src={activeUrl}
            title={activeLabel}
            className="h-full w-full border-0"
            allow="geolocation"
            referrerPolicy="no-referrer-when-downgrade"
          />
        </div>
      </div>
    </div>
  );
}
