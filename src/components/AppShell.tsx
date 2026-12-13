import React from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Cpu,
  Home,
  LayoutDashboard,
  Shield,
  UploadCloud,
} from 'lucide-react';
import { ApiStatusPill } from '@/src/components/ApiStatusPill';
import { ThemeToggle } from '@/src/components/ThemeToggle';
import { Button } from '@/src/components/ui/button';
import { useScan } from '@/src/context/ScanContext';
import { cn } from '@/src/lib/utils';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', shortLabel: 'Overview', icon: LayoutDashboard },
  { to: '/scan', label: 'Scan Traffic', shortLabel: 'Scan', icon: UploadCloud },
  { to: '/alerts', label: 'Alerts', shortLabel: 'Alerts', icon: AlertTriangle },
  { to: '/analyze', label: 'Flow Analyzer', shortLabel: 'Analyze', icon: Activity },
  { to: '/model', label: 'Model Insights', shortLabel: 'Model', icon: Cpu },
];

const PAGE_TITLES: Record<string, string> = {
  '/dashboard': 'Security Overview',
  '/scan': 'Scan Network Traffic',
  '/alerts': 'Alert Triage & Forensics',
  '/analyze': 'Single Flow Analyzer',
  '/model': 'Model Insights & Architecture',
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const { session } = useScan();
  const pageTitle = PAGE_TITLES[location.pathname] ?? 'SentinelAI';

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070B14] dark:text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-cyan-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-slate-950"
      >
        Skip to content
      </a>

      {/* Desktop Fixed Left Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white dark:border-[#1E2A44] dark:bg-[#0B1120] lg:flex"
      >
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-200 px-5 dark:border-[#1E2A44]">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-blue-500 text-slate-950 shadow-sm">
              <Shield className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <span>SentinelAI</span>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-150 whitespace-nowrap',
                    isActive
                      ? 'bg-gradient-to-r from-cyan-400/15 to-blue-500/10 text-cyan-700 dark:text-cyan-300 border border-cyan-500/25'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100 border border-transparent'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4 dark:border-[#1E2A44] space-y-3">
          {session ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs dark:border-[#1E2A44] dark:bg-[#0F1626]">
              <p className="font-medium text-slate-700 dark:text-slate-200 truncate">
                {session.fileName}
              </p>
              <p className="mt-1 font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                {session.totalFlows.toLocaleString()} flows · {session.isDemo ? 'Demo data' : 'Live API'}
              </p>
            </div>
          ) : null}

          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/60 dark:hover:text-slate-100"
          >
            <Home className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to Overview Page</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-h-screen flex-col lg:pl-64">
        {/* Top Glassmorphic Navbar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/80 px-4 backdrop-blur-md dark:border-[#1E2A44]/80 dark:bg-[#070B14]/80 sm:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-blue-500 text-slate-950 lg:hidden"
              aria-label="SentinelAI Home"
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
            </Link>
            <h1 className="font-display text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 truncate">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <ApiStatusPill />
            <ThemeToggle />
            <Button asChild variant="primary" size="sm" className="hidden sm:inline-flex">
              <Link to="/scan">
                <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                <span>New Scan</span>
              </Link>
            </Button>
          </div>
        </header>

        {/* Main Viewport */}
        <main
          id="main-content"
          className="flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-10"
        >
          <div className="mx-auto max-w-[1360px]">{children}</div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar (<= 15% viewport height) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-around border-t border-slate-200 bg-white/95 px-1 backdrop-blur-md dark:border-[#1E2A44] dark:bg-[#0B1120]/95 lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                cn(
                  'flex min-h-[44px] min-w-[56px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 text-[11px] font-medium transition-colors',
                  isActive
                    ? 'text-cyan-600 dark:text-cyan-400'
                    : 'text-slate-500 dark:text-slate-400'
                )
              }
            >
              <Icon className="h-4.5 w-4.5" aria-hidden="true" />
              <span>{item.shortLabel}</span>
            </NavLink>
          );
        })}
      </nav>
    </div>
  );
}
