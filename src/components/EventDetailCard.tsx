import { useEffect, useState } from 'react';
import { Clock, ExternalLink, MapPin, Trash2, X } from 'lucide-react';
import type { CivicEvent } from '../types';
import { CATEGORY_META } from '../data/seed';
import { formatFullTimestamp, formatRelativeTime } from '../utils/storage';

interface EventDetailCardProps {
  event: CivicEvent;
  onClose: () => void;
  onDelete: (id: string) => void;
}

export function EventDetailCard({ event, onClose, onDelete }: EventDetailCardProps) {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const meta = CATEGORY_META[event.category];
  const isLive = event.origin === 'live';
  const isPersonal = !event.isDemo && !isLive;

  useEffect(() => {
    setConfirmingDelete(false);
  }, [event.id]);

  return (
    <div
      role="dialog"
      aria-label={`Event details: ${event.title}`}
      className="pointer-events-auto w-full max-w-[460px] rounded-2xl border border-slate-700/80 bg-[#111821]/96 p-4 shadow-2xl shadow-black/60 backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-medium text-slate-400">
            <span className={`inline-flex items-center gap-1.5 ${meta.textClass}`}>
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: meta.color }}
                aria-hidden="true"
              />
              {meta.label}
            </span>
            <span aria-hidden="true">·</span>
            <span className="text-slate-300">{event.city}</span>
            <span aria-hidden="true">·</span>
            {isLive ? (
              <span className="font-mono text-[11px] text-sky-300">
                {event.isScheduled ? 'Scheduled' : 'Live Feed'}
              </span>
            ) : event.isDemo ? (
              <span className="font-mono text-[11px] text-amber-300/90">Demo Data</span>
            ) : (
              <span className="font-mono text-[11px] text-emerald-300">My Log</span>
            )}
          </div>
          <h3 className="mt-1.5 text-base font-semibold leading-snug text-slate-100">
            {event.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close event details"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
        {event.notes || 'No additional notes recorded.'}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-800/90 pt-3 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          <span>{formatRelativeTime(event.timestamp)}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-[11px] text-slate-400">
            {formatFullTimestamp(event.timestamp)}
          </span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-slate-400 tabular-nums">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-500" />
          {event.lat.toFixed(4)}, {event.lng.toFixed(4)}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-slate-800/90 pt-3">
        <div className="min-w-0 text-xs text-slate-400">
          <span className="text-slate-500">Source:</span>{' '}
          <span className="text-slate-300">{event.source}</span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {event.sourceUrl && (
            <a
              href={event.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/75 px-3 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 whitespace-nowrap"
            >
              <span>Open Source</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}

          {isPersonal &&
            (confirmingDelete ? (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="min-h-[44px] rounded-xl px-3 text-xs font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white whitespace-nowrap"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(event.id)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-red-600 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-red-500 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Confirm
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 text-xs font-semibold text-red-300 transition-colors hover:bg-red-500/20 hover:text-red-200 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}
