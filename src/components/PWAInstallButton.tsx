import { useState } from 'react';
import { Check, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'settings';
}

export function PWAInstallButton({ variant = 'header' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (variant === 'header') {
    if (isInstalled || !isInstallable) {
      return null;
    }
    return (
      <button
        type="button"
        onClick={() => void install()}
        aria-label="Install CivicPulse OC app"
        title="Install as standalone app"
        className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 text-xs font-semibold text-emerald-200 transition-colors hover:bg-emerald-500/25 hover:text-white whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
      >
        <Download className="h-4 w-4 shrink-0" />
        <span className="hidden sm:inline">Install App</span>
      </button>
    );
  }

  // Settings variant: always gives clear, honest status + install trigger or instructions
  if (isInstalled) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-3 text-xs text-emerald-200">
        <Check className="h-4 w-4 shrink-0 text-emerald-400" />
        <span>Installed as a standalone app on this device.</span>
      </div>
    );
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 text-sm font-semibold text-[#041d14] transition-colors hover:bg-emerald-400 whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
      >
        <Download className="h-4 w-4 shrink-0" />
        Install CivicPulse OC on Tablet
      </button>
    );
  }

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        onClick={() => setShowGuide((prev) => !prev)}
        className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800/70 px-4 text-xs font-semibold text-slate-100 transition-colors hover:bg-slate-700 whitespace-nowrap"
      >
        <Smartphone className="h-4 w-4 shrink-0" />
        {showGuide ? 'Hide Install Steps' : 'How to Install as App'}
      </button>

      {showGuide && (
        <div className="rounded-xl border border-slate-700/80 bg-[#0d141c] p-3.5 text-xs leading-relaxed text-slate-300">
          <div className="flex items-start justify-between gap-2">
            <span className="font-semibold text-slate-100">
              {isIOS ? 'Safari (iPhone / iPad)' : 'Chrome / Samsung Internet (Android Tablet)'}
            </span>
            <button
              type="button"
              onClick={() => setShowGuide(false)}
              aria-label="Close install instructions"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {isIOS ? (
            <p className="mt-1.5 text-slate-400">
              Tap the <strong className="text-slate-200">Share</strong> button in Safari, then choose{' '}
              <strong className="text-slate-200">Add to Home Screen</strong>.
            </p>
          ) : (
            <p className="mt-1.5 text-slate-400">
              Open this app from an HTTPS static host (like Cloudflare Pages, Netlify Drop, or
              GitHub Pages) or <code className="font-mono text-slate-200">http://localhost:3000</code>
              , then tap the browser menu (<strong className="text-slate-200">⋮</strong> or{' '}
              <strong className="text-slate-200">≡</strong>) and choose{' '}
              <strong className="text-slate-200">Install app</strong> or{' '}
              <strong className="text-slate-200">Add to Home screen</strong>.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
