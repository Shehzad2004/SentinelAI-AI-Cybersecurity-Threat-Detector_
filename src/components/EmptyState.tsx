import React from 'react';
import { Link } from 'react-router-dom';
import { UploadCloud, Sparkles } from 'lucide-react';
import { Button } from '@/src/components/ui/button';

interface EmptyStateProps {
  title?: string;
  description?: string;
  onRunSample?: () => void;
  isRunningSample?: boolean;
  action?: React.ReactNode;
}

export function EmptyState({
  title = 'No network traffic scanned yet',
  description = 'Upload a UNSW-NB15 CSV capture or run our built-in sample dataset to populate threat telemetry, attack classifications, and analyst alerts.',
  onRunSample,
  isRunningSample = false,
  action,
}: EmptyStateProps) {
  return (
    <div className="soc-card flex flex-col items-center justify-center px-6 py-16 text-center">
      {/* Custom lightweight SOC radar/shield illustration */}
      <div className="mb-6 flex h-24 w-24 items-center justify-center rounded-2xl border border-cyan-500/20 bg-cyan-500/5">
        <svg
          viewBox="0 0 80 80"
          className="h-14 w-14 text-cyan-500 dark:text-cyan-400"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="40" cy="40" r="30" stroke="currentColor" strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="40" cy="40" r="20" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />
          <path
            d="M40 16L58 24V39C58 50.2 50.3 59.8 40 63C29.7 59.8 22 50.2 22 39V24L40 16Z"
            stroke="currentColor"
            strokeWidth="2"
            fill="currentColor"
            fillOpacity="0.08"
          />
          <path
            d="M33 40L38 45L48 34"
            stroke="currentColor"
            strokeWidth="2.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
        {title}
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
        {description}
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        {action ? (
          action
        ) : (
          <>
            <Button asChild variant="primary" size="lg">
              <Link to="/scan">
                <UploadCloud className="h-4 w-4" aria-hidden="true" />
                <span>Upload traffic</span>
              </Link>
            </Button>
            {onRunSample ? (
              <Button
                variant="outline"
                size="lg"
                onClick={onRunSample}
                disabled={isRunningSample}
              >
                <Sparkles className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                <span>{isRunningSample ? 'Running sample...' : 'Run sample traffic'}</span>
              </Button>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
