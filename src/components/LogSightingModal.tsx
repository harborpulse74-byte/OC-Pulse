import { useEffect, useState } from 'react';
import { Crosshair, MapPin, X } from 'lucide-react';
import type { City, CivicEvent, EventCategory } from '../types';
import {
  CATEGORY_META,
  CATEGORY_ORDER,
  CITY_COORDS,
  SIGHTING_PRESETS,
} from '../data/seed';

interface LogSightingModalProps {
  isOpen: boolean;
  initialCity: City;
  pickedCoords: { lat: number; lng: number } | null;
  onStartPickOnMap: () => void;
  onClose: () => void;
  onSave: (event: CivicEvent) => void;
}

const CITIES: City[] = ['Newport Beach', 'Costa Mesa', 'Irvine'];

function inferClosestCity(lat: number, lng: number): City {
  let closest: City = 'Costa Mesa';
  let minDist = Infinity;
  CITIES.forEach((city) => {
    const c = CITY_COORDS[city];
    const d = (c.lat - lat) ** 2 + (c.lng - lng) ** 2;
    if (d < minDist) {
      minDist = d;
      closest = city;
    }
  });
  return closest;
}

export function LogSightingModal({
  isOpen,
  initialCity,
  pickedCoords,
  onStartPickOnMap,
  onClose,
  onSave,
}: LogSightingModalProps) {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('heli');
  const [title, setTitle] = useState<string>(SIGHTING_PRESETS[0].title);
  const [category, setCategory] = useState<EventCategory>(SIGHTING_PRESETS[0].category);
  const [city, setCity] = useState<City>(initialCity);
  const [notes, setNotes] = useState<string>(SIGHTING_PRESETS[0].defaultNotes);
  const [useCustomCoords, setUseCustomCoords] = useState<boolean>(false);

  // Sync city when pickedCoords updates from map tap
  useEffect(() => {
    if (pickedCoords) {
      setUseCustomCoords(true);
      setCity(inferClosestCity(pickedCoords.lat, pickedCoords.lng));
    }
  }, [pickedCoords]);

  // Reset only when modal opens fresh without pickedCoords returning from map tap
  useEffect(() => {
    if (isOpen && !pickedCoords) {
      setCity(initialCity);
      setUseCustomCoords(false);
    }
  }, [isOpen, initialCity, pickedCoords]);

  if (!isOpen) return null;

  const activeCoords =
    useCustomCoords && pickedCoords
      ? pickedCoords
      : {
          // Small deterministic offset keeps repeated city-center drops visible instead of stacked identically
          lat: CITY_COORDS[city].lat,
          lng: CITY_COORDS[city].lng,
        };

  const handleSelectPreset = (presetId: string) => {
    const preset = SIGHTING_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setSelectedPresetId(preset.id);
    setTitle(preset.title);
    setCategory(preset.category);
    setNotes(preset.defaultNotes);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim() || 'Manual sighting';
    const latOffset = useCustomCoords && pickedCoords ? 0 : (Math.random() - 0.5) * 0.008;
    const lngOffset = useCustomCoords && pickedCoords ? 0 : (Math.random() - 0.5) * 0.008;

    const newEvent: CivicEvent = {
      id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmedTitle,
      category,
      city,
      neighborhood: useCustomCoords && pickedCoords ? 'Custom Map Pin' : CITY_COORDS[city].neighborhood,
      lat: activeCoords.lat + latOffset,
      lng: activeCoords.lng + lngOffset,
      timestamp: Date.now(),
      source: 'Manual Sighting (Tablet)',
      notes: notes.trim(),
      isDemo: false,
      origin: 'manual',
    };

    onSave(newEvent);
    // Prepare fresh default for next sighting
    setSelectedPresetId('heli');
    setTitle(SIGHTING_PRESETS[0].title);
    setCategory(SIGHTING_PRESETS[0].category);
    setNotes(SIGHTING_PRESETS[0].defaultNotes);
    setUseCustomCoords(false);
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-end justify-center bg-black/70 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="log-sighting-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-slate-700/90 bg-[#111821] shadow-2xl shadow-black/70 sm:rounded-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-800 px-5 py-3.5">
          <div>
            <h2 id="log-sighting-title" className="text-base font-semibold text-slate-100">
              Log Sighting
            </h2>
            <p className="text-xs text-slate-400">Saves immediately to this tablet (localStorage).</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close log sighting dialog"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="civic-scroll flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Quick presets */}
          <div>
            <label className="block text-xs font-medium text-slate-300">Quick Select</label>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {SIGHTING_PRESETS.map((preset) => {
                const active = selectedPresetId === preset.id;
                const meta = CATEGORY_META[preset.category];
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset.id)}
                    className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 text-left text-xs font-medium transition-colors ${
                      active
                        ? 'border-sky-400/70 bg-sky-500/18 text-white'
                        : 'border-slate-700/80 bg-[#0d141c] text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: meta.color }}
                      aria-hidden="true"
                    />
                    <span className="leading-tight">{preset.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pin placement: City OR tap map */}
          <div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-medium text-slate-300">Pin Location</label>
              <button
                type="button"
                onClick={onStartPickOnMap}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-emerald-400/45 bg-emerald-500/12 px-3 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/20 whitespace-nowrap"
              >
                <Crosshair className="h-4 w-4" />
                {useCustomCoords && pickedCoords ? 'Move Pin on Map' : 'Tap Map to Drop Pin'}
              </button>
            </div>

            {useCustomCoords && pickedCoords ? (
              <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-200">
                <span className="inline-flex items-center gap-2 font-mono tabular-nums">
                  <MapPin className="h-4 w-4 shrink-0 text-emerald-400" />
                  {pickedCoords.lat.toFixed(5)}, {pickedCoords.lng.toFixed(5)}
                </span>
                <span className="text-emerald-300/90">Nearest: {city}</span>
              </div>
            ) : (
              <div className="mt-2 grid grid-cols-3 gap-2">
                {CITIES.map((c) => {
                  const active = city === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setCity(c);
                        setUseCustomCoords(false);
                      }}
                      className={`min-h-[44px] rounded-xl border px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'border-sky-400/70 bg-sky-500/18 text-white'
                          : 'border-slate-700/80 bg-[#0d141c] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Category */}
          <div>
            <label className="block text-xs font-medium text-slate-300">Category</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {CATEGORY_ORDER.map((catId) => {
                const meta = CATEGORY_META[catId];
                const active = category === catId;
                return (
                  <button
                    key={catId}
                    type="button"
                    onClick={() => setCategory(catId)}
                    className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'border-slate-400 bg-slate-700/85 text-white'
                        : 'border-slate-700/80 bg-[#0d141c] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: meta.color }}
                      aria-hidden="true"
                    />
                    {meta.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <label htmlFor="sighting-title" className="block text-xs font-medium text-slate-300">
              Headline
            </label>
            <input
              id="sighting-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What did you see or hear?"
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-slate-700/85 bg-[#0d141c] px-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>

          {/* Notes */}
          <div>
            <label htmlFor="sighting-notes" className="block text-xs font-medium text-slate-300">
              Notes (optional)
            </label>
            <textarea
              id="sighting-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Direction of travel, number of units, cross street..."
              className="mt-1.5 w-full resize-none rounded-xl border border-slate-700/85 bg-[#0d141c] p-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex shrink-0 items-center justify-end gap-2.5 border-t border-slate-800 bg-[#0d141c]/80 px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] rounded-xl px-4 text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-sky-500 px-5 text-sm font-semibold text-[#06121E] transition-colors hover:bg-sky-400 active:scale-[0.98]"
          >
            Save to Map
          </button>
        </div>
      </form>
    </div>
  );
}
