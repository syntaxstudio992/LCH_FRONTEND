import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { subscribeOfflineMode } from '../../services/api';

export function OfflineBanner() {
  const [offline, setOffline] = useState(false);

  useEffect(() => subscribeOfflineMode(setOffline), []);

  if (!offline) return null;

  return (
    <div className="border-b border-rose-500/30 bg-obsidian-900 px-4 py-1.5 text-xs text-slate-200">
      <div className="mx-auto flex max-w-7xl items-center gap-2">
        <WifiOff className="h-3.5 w-3.5 text-rose-400" />
        <span>
          <strong className="font-semibold text-white">Connection Lost</strong> — Unable to reach the LCH API server. Please check your network connection.
        </span>
      </div>
    </div>
  );
}
