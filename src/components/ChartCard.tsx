import React from 'react';
import { Skeleton } from '@/src/components/ui/skeleton';
import { cn } from '@/src/lib/utils';

interface ChartCardProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  isLoading?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function ChartCard({
  title,
  description,
  action,
  isLoading = false,
  children,
  className,
}: ChartCardProps) {
  return (
    <section className={cn('soc-card soc-card-interactive flex flex-col p-5', className)}>
      <div className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            {title}
          </h3>
          {description ? (
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {description}
            </p>
          ) : null}
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>

      {isLoading ? (
        <div className="flex flex-1 flex-col justify-end gap-3 py-4">
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      ) : (
        <div className="flex-1 min-h-[240px]">{children}</div>
      )}
    </section>
  );
}
