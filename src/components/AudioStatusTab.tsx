import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Clock,
  ExternalLink,
  Lock,
  Play,
  Radio,
  RotateCcw,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { CustomStreamSlot } from '../types';
import { ENCRYPTED_AGENCIES, OFFICIAL_AUDIO_PORTALS } from '../data/seed';

interface AudioStatusTabProps {
  streams: CustomStreamSlot[];
  onUpdateStreamUrl: (id: string, url: string) => void;
  onResetStreams: () => void;
  scratchpad: string;
  onScratchpadChange: (text: string) => void;
}

type PlaybackState = 'idle' | 'connecting' | 'playing' | 'error';

export function AudioStatusTab({
  streams,
  onUpdateStreamUrl,
  onResetStreams,
  scratchpad,
  onScratchpadChange,
}: AudioStatusTabProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [activeSlotId, setActiveSlotId] = useState<string | null>(null);
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [volume, setVolume] = useState(0.8);
  const [confirmClearPad, setConfirmClearPad] = useState(false);

  // Stop playback helper
  const stopPlayback = () => {
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    setActiveSlotId(null);
    setPlaybackState('idle');
    setErrorMessage(null);
  };

  useEffect(() => {
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const handleTogglePlay = async (slot: CustomStreamSlot) => {
    const trimmed = slot.url.trim();
    if (!trimmed) {
      setActiveSlotId(slot.id);
      setPlaybackState('error');
      setErrorMessage('Paste a valid MP3 or HLS (.m3u8) URL first.');
      return;
    }

    if (activeSlotId === slot.id && (playbackState === 'playing' || playbackState === 'connecting')) {
      stopPlayback();
      return;
    }

    if (!/^https?:\/\//i.test(trimmed)) {
      setActiveSlotId(slot.id);
      setPlaybackState('error');
      setErrorMessage('Stream URL must start with http:// or https://');
      return;
    }

    stopPlayback();
    setActiveSlotId(slot.id);
    setPlaybackState('connecting');
    setErrorMessage(null);

    const audio = audioRef.current;
    if (!audio) return;

    const isHls = /\.m3u8(\?.*)?$/i.test(trimmed);

    try {
      if (isHls && Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: true,
          lowLatencyMode: true,
        });
        hlsRef.current = hls;
        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          audio
            .play()
            .then(() => setPlaybackState('playing'))
            .catch(() => {
              setPlaybackState('error');
              setErrorMessage('Browser blocked autoplay or stream failed to start.');
            });
        });
        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (data.fatal) {
            setPlaybackState('error');
            setErrorMessage('HLS stream unreachable, invalid format, or blocked by CORS.');
            hls.destroy();
            hlsRef.current = null;
          }
        });
        hls.loadSource(trimmed);
        hls.attachMedia(audio);
      } else {
        audio.src = trimmed;
        audio.load();
        await audio.play();
        setPlaybackState('playing');
      }
    } catch {
      setPlaybackState('error');
      setErrorMessage('Unable to play this URL. Verify format (MP3/HLS) and CORS headers.');
    }
  };

  const handleInsertTimestamp = () => {
    const stamp = new Date().toLocaleTimeString(undefined, {
      hour: 'numeric',
      minute: '2-digit',
    });
    const prefix = scratchpad.length > 0 && !scratchpad.endsWith('\n') ? '\n' : '';
    onScratchpadChange(`${scratchpad}${prefix}[${stamp}] `);
  };

  return (
    <div className="civic-scroll h-full min-h-0 overflow-y-auto px-3.5 py-3">
      {/* Hidden real HTML5 audio engine */}
      <audio
        ref={audioRef}
        onPlaying={() => setPlaybackState('playing')}
        onWaiting={() => {
          if (activeSlotId) setPlaybackState('connecting');
        }}
        onError={() => {
          if (activeSlotId) {
            setPlaybackState('error');
            setErrorMessage('Audio source failed to load. Check URL or CORS policy.');
          }
        }}
        onEnded={() => {
          if (activeSlotId) setPlaybackState('idle');
        }}
      />

      {/* Section 1: Honest Encrypted PD Status */}
      <section aria-labelledby="scanner-status-heading">
        <div className="flex items-baseline justify-between gap-2">
          <h3 id="scanner-status-heading" className="text-sm font-semibold text-slate-100">
            Police Radio Status (OC CCCS)
          </h3>
          <span className="font-mono text-[11px] text-slate-400">No simulated audio</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          CivicPulse OC does not fabricate live scanner feeds. Municipal police voice traffic in
          this tri-city corridor is encrypted and unavailable to public web scanners.
        </p>

        <ul className="mt-2.5 divide-y divide-slate-800/85 rounded-xl border border-slate-800 bg-[#0d141c]">
          {ENCRYPTED_AGENCIES.map((item) => (
            <li key={item.id} className="px-3.5 py-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-100">{item.agency}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-slate-400">{item.system}</div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-right text-[11px] font-medium text-amber-300/95">
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span>Encrypted</span>
                </span>
              </div>
              <p className="mt-1.5 text-xs font-medium text-amber-200/90">{item.statusLabel}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* Section 2: Prefilled Verified NOAA Streams + Custom Stream Tester */}
      <section aria-labelledby="custom-streams-heading" className="mt-5 border-t border-slate-800/90 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 id="custom-streams-heading" className="text-sm font-semibold text-slate-100">
              Verified Live Streams &amp; Custom Tester
            </h3>
            <p className="text-[11px] text-slate-400">
              Prefilled with live NOAA Weather Radio relays — edit any URL to test your own MP3/HLS stream.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResetStreams}
              title="Restore default NOAA Weather Radio streams"
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-slate-700/80 bg-slate-800/60 px-2.5 text-[11px] font-medium text-slate-300 hover:bg-slate-700 hover:text-white whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Defaults
            </button>
            <label className="inline-flex items-center gap-1.5 text-xs text-slate-400">
              <Volume2 className="h-4 w-4 text-slate-400" />
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Stream volume"
                className="h-2 w-16 accent-sky-400"
              />
            </label>
          </div>
        </div>

        <div className="mt-2.5 space-y-2.5">
          {streams.map((slot) => {
            const isActive = activeSlotId === slot.id;
            const isPlaying = isActive && playbackState === 'playing';
            const isConnecting = isActive && playbackState === 'connecting';
            const hasError = isActive && playbackState === 'error';

            return (
              <div
                key={slot.id}
                className="rounded-xl border border-slate-800 bg-[#0d141c] p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <Radio className="h-4 w-4 shrink-0 text-slate-400" />
                    <span className="truncate text-sm font-semibold text-slate-100">
                      {slot.label}
                    </span>
                  </div>
                  <span
                    className={`font-mono text-[11px] whitespace-nowrap ${
                      isPlaying
                        ? 'text-emerald-300'
                        : isConnecting
                          ? 'text-sky-300'
                          : hasError
                            ? 'text-red-300'
                            : 'text-slate-500'
                    }`}
                  >
                    {isPlaying
                      ? 'Playing'
                      : isConnecting
                        ? 'Connecting…'
                        : hasError
                          ? 'Error'
                          : 'Ready'}
                  </span>
                </div>
                {slot.description && (
                  <p className="mt-1 text-[11px] leading-snug text-slate-400">{slot.description}</p>
                )}

                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="url"
                    inputMode="url"
                    value={slot.url}
                    onChange={(e) => onUpdateStreamUrl(slot.id, e.target.value)}
                    placeholder={`Paste ${slot.formatHint} URL...`}
                    aria-label={`${slot.label} URL`}
                    className="min-h-[44px] min-w-0 flex-1 rounded-xl border border-slate-700/85 bg-[#131b24] px-3 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleTogglePlay(slot)}
                    aria-label={
                      isPlaying || isConnecting ? `Stop ${slot.label}` : `Play ${slot.label}`
                    }
                    className={`inline-flex min-h-[44px] min-w-[82px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 ${
                      isPlaying || isConnecting
                        ? 'bg-red-500/90 text-white hover:bg-red-500'
                        : 'bg-sky-500 text-[#06121E] hover:bg-sky-400'
                    }`}
                  >
                    {isPlaying || isConnecting ? (
                      <>
                        <Square className="h-3.5 w-3.5 fill-current" />
                        Stop
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5 fill-current" />
                        Play
                      </>
                    )}
                  </button>
                </div>

                {hasError && errorMessage && (
                  <p className="mt-1.5 text-xs text-red-300">{errorMessage}</p>
                )}
              </div>
            );
          })}
        </div>

        {/* Official OC Fire / Air web players */}
        <div className="mt-3 rounded-xl border border-slate-800 bg-[#0d141c] divide-y divide-slate-800/80">
          {OFFICIAL_AUDIO_PORTALS.map((portal) => (
            <a
              key={portal.id}
              href={portal.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[48px] items-center justify-between gap-3 px-3.5 py-2.5 transition-colors hover:bg-slate-800/50"
            >
              <div className="min-w-0">
                <div className="text-xs font-semibold text-sky-300">{portal.name}</div>
                <div className="text-[11px] text-slate-400">{portal.coverage}</div>
              </div>
              <ExternalLink className="h-4 w-4 shrink-0 text-slate-500" />
            </a>
          ))}
        </div>
      </section>

      {/* Section 3: Quick Field Scratchpad */}
      <section aria-labelledby="scratchpad-heading" className="mt-5 border-t border-slate-800/90 pt-4 pb-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 id="scratchpad-heading" className="text-sm font-semibold text-slate-100">
              Field Scratchpad
            </h3>
            <p className="text-xs text-slate-400">
              Auto-saved locally for notes while watching or listening.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleInsertTimestamp}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-800/60 px-3 text-xs font-medium text-slate-200 hover:bg-slate-700/80 hover:text-white whitespace-nowrap"
            >
              <Clock className="h-3.5 w-3.5" />
              Stamp Time
            </button>
            {scratchpad.length > 0 &&
              (confirmClearPad ? (
                <button
                  type="button"
                  onClick={() => {
                    onScratchpadChange('');
                    setConfirmClearPad(false);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1 rounded-xl bg-red-600 px-3 text-xs font-semibold text-white hover:bg-red-500 whitespace-nowrap"
                >
                  Confirm Clear
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmClearPad(true)}
                  aria-label="Clear scratchpad"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-slate-700/80 text-slate-400 hover:bg-slate-800 hover:text-red-300"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              ))}
          </div>
        </div>

        <textarea
          value={scratchpad}
          onChange={(e) => {
            onScratchpadChange(e.target.value);
            if (confirmClearPad) setConfirmClearPad(false);
          }}
          rows={5}
          placeholder="Jot down helicopter direction, siren count, tail numbers, or street intersections..."
          className="mt-2.5 w-full resize-y rounded-xl border border-slate-700/85 bg-[#0d141c] p-3 text-sm leading-relaxed text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
        />
        <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 tabular-nums">
          <span>Saved on device</span>
          <span className="font-mono">{scratchpad.length} chars</span>
        </div>
      </section>
    </div>
  );
}
