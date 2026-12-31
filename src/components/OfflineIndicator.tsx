import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-[70px] z-[1050] flex -translate-x-1/2 items-center gap-2 rounded-xl border border-amber-500/45 bg-[#23190b]/95 px-3.5 py-2 text-xs font-medium text-amber-100 shadow-xl shadow-black/60 backdrop-blur-md whitespace-nowrap"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-400" />
      <span>Offline mode — local logs and cached tiles remain available</span>
    </div>
  );
}
