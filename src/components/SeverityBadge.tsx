import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Info,
  ShieldAlert,
} from 'lucide-react';
import { cn } from '@/src/lib/utils';
import type { SeverityLevel } from '@/src/types/sentinel';

interface SeverityBadgeProps {
  severity: SeverityLevel;
  className?: string;
}

const SEVERITY_CONFIG: Record<
  SeverityLevel,
  {
    label: string;
    Icon: typeof ShieldAlert;
    classes: string;
  }
> = {
  Critical: {
    label: 'Critical',
    Icon: AlertOctagon,
    classes:
      'border-rose-500/35 bg-rose-500/12 text-rose-700 dark:text-rose-300',
  },
  High: {
    label: 'High',
    Icon: ShieldAlert,
    classes:
      'border-orange-500/35 bg-orange-500/12 text-orange-700 dark:text-orange-300',
  },
  Medium: {
    label: 'Medium',
    Icon: AlertTriangle,
    classes:
      'border-amber-500/35 bg-amber-500/12 text-amber-800 dark:text-amber-300',
  },
  Low: {
    label: 'Low',
    Icon: Info,
    classes:
      'border-sky-400/35 bg-sky-400/12 text-sky-700 dark:text-sky-300',
  },
  None: {
    label: 'Safe',
    Icon: CheckCircle2,
    classes:
      'border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  },
};

export function SeverityBadge({ severity, className }: SeverityBadgeProps) {
  const cfg = SEVERITY_CONFIG[severity] ?? SEVERITY_CONFIG.Medium;
  const Icon = cfg.Icon;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap shrink-0',
        cfg.classes,
        className
      )}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
