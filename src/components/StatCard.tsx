import { useEffect, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import { Skeleton } from '@/src/components/ui/skeleton';
import { cn } from '@/src/lib/utils';

interface StatCardProps {
  title: string;
  value: number;
  decimals?: number;
  suffix?: string;
  subtitle?: string;
  icon: LucideIcon;
  accent?: 'cyan' | 'rose' | 'orange' | 'emerald';
  isLoading?: boolean;
  className?: string;
}

const ACCENT_MAP = {
  cyan: 'text-cyan-600 dark:text-cyan-400 bg-cyan-500/10 border-cyan-500/25',
  rose: 'text-rose-600 dark:text-rose-400 bg-rose-500/10 border-rose-500/25',
  orange: 'text-orange-600 dark:text-orange-400 bg-orange-500/10 border-orange-500/25',
  emerald: 'text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border-emerald-500/25',
};

function useCountUp(target: number, durationMs = 550) {
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplay(target);
      return;
    }

    let rafId = 0;
    const startVal = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(startVal + (target - startVal) * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}

export function StatCard({
  title,
  value,
  decimals = 0,
  suffix = '',
  subtitle,
  icon: Icon,
  accent = 'cyan',
  isLoading = false,
  className,
}: StatCardProps) {
  const animatedValue = useCountUp(value);

  if (isLoading) {
    return (
      <div className={cn('soc-card p-5', className)}>
        <div className="flex items-start justify-between">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-9 w-9 rounded-xl" />
        </div>
        <Skeleton className="mt-4 h-9 w-24" />
        <Skeleton className="mt-2 h-3.5 w-36" />
      </div>
    );
  }

  const formatted =
    decimals > 0
      ? animatedValue.toFixed(decimals)
      : Math.round(animatedValue).toLocaleString('en-US');

  return (
    <div className={cn('soc-card soc-card-interactive p-5', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
          {title}
        </p>
        <div
          className={cn(
            'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border',
            ACCENT_MAP[accent]
          )}
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </div>
      </div>
      <div className="mt-3 flex items-baseline gap-1 font-mono text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
        <span>{formatted}</span>
        {suffix ? <span className="text-xl font-semibold text-slate-500 dark:text-slate-400">{suffix}</span> : null}
      </div>
      {subtitle ? (
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          {subtitle}
        </p>
      ) : null}
    </div>
  );
}
