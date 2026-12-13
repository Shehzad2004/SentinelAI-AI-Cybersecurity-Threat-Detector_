import { RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useScan } from '@/src/context/ScanContext';
import { cn } from '@/src/lib/utils';

export function ApiStatusPill({ className }: { className?: string }) {
  const { apiOnline, isCheckingApi, recheckApi } = useScan();

  const statusText = isCheckingApi
    ? 'Checking model'
    : apiOnline
      ? 'Model online'
      : 'Model offline';

  return (
    <button
      type="button"
      onClick={recheckApi}
      title={
        apiOnline
          ? 'Trained UNSW-NB15 ML inference API is connected. Click to recheck.'
          : 'ML inference API is unreachable. Demo Mode fallback is available. Click to retry.'
      }
      aria-label={`${statusText}. Click to refresh connection status.`}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer',
        isCheckingApi
          ? 'border-slate-200 bg-slate-100 text-slate-600 dark:border-[#1E2A44] dark:bg-[#0F1626] dark:text-slate-300'
          : apiOnline
            ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:text-emerald-300'
            : 'border-rose-500/30 bg-rose-500/10 text-rose-700 hover:bg-rose-500/15 dark:text-rose-300',
        className
      )}
    >
      {isCheckingApi ? (
        <RefreshCw className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />
      ) : apiOnline ? (
        <Wifi className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{statusText}</span>
    </button>
  );
}
