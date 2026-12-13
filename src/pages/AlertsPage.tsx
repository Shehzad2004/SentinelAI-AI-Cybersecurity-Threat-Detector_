import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Search,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/src/components/AppShell';
import { EmptyState } from '@/src/components/EmptyState';
import { SeverityBadge } from '@/src/components/SeverityBadge';
import { Button } from '@/src/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
} from '@/src/components/ui/sheet';
import { useScan } from '@/src/context/ScanContext';
import { exportAlertsToCsv, exportReportToPdf } from '@/src/lib/exportReport';
import {
  cn,
  formatBytes,
  formatDuration,
  formatNumber,
  getAttackMeta,
  SEVERITY_COLORS,
  SEVERITY_ORDER,
} from '@/src/lib/utils';
import type { AnalyzedFlow, SeverityLevel } from '@/src/types/sentinel';

type SortField =
  | 'row'
  | 'proto'
  | 'service'
  | 'attack_type'
  | 'severity'
  | 'attack_probability';

const PAGE_SIZE = 20;

export default function AlertsPage() {
  const { session, runQuickDemoScan, isRunningQuickDemo } = useScan();
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<SeverityLevel | 'ALL'>('ALL');
  const [attackFilter, setAttackFilter] = useState<string>('ALL');
  const [threatsOnly, setThreatsOnly] = useState<boolean>(false);

  const [sortField, setSortField] = useState<SortField>('severity');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);

  const [selectedFlow, setSelectedFlow] = useState<AnalyzedFlow | null>(null);

  // Open drawer automatically if ?row= is present
  useEffect(() => {
    const rowParam = searchParams.get('row');
    if (rowParam && session) {
      const targetRow = Number(rowParam);
      const match = session.results.find((r) => r.row === targetRow);
      if (match) {
        setSelectedFlow(match);
      }
    }
  }, [searchParams, session]);

  const attackTypes = useMemo(() => {
    if (!session) return [];
    const unique = new Set(session.results.map((r) => r.attack_type));
    return Array.from(unique).sort();
  }, [session]);

  const filteredAndSorted = useMemo(() => {
    if (!session) return [];
    const q = searchQuery.trim().toLowerCase();

    const filtered = session.results.filter((item) => {
      if (threatsOnly && !item.is_attack) return false;
      if (severityFilter !== 'ALL' && item.severity !== severityFilter) return false;
      if (attackFilter !== 'ALL' && item.attack_type !== attackFilter) return false;

      if (q) {
        const haystack = `${item.row} ${item.flow.proto} ${item.flow.service} ${item.flow.state} ${item.attack_type} ${item.severity}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return filtered.sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'row':
          cmp = a.row - b.row;
          break;
        case 'proto':
          cmp = a.flow.proto.localeCompare(b.flow.proto);
          break;
        case 'service':
          cmp = a.flow.service.localeCompare(b.flow.service);
          break;
        case 'attack_type':
          cmp = a.attack_type.localeCompare(b.attack_type);
          break;
        case 'severity':
          cmp = SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity];
          break;
        case 'attack_probability':
          cmp = a.attack_probability - b.attack_probability;
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [session, searchQuery, severityFilter, attackFilter, threatsOnly, sortField, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginatedRows = filteredAndSorted.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'row' ? 'asc' : 'desc');
    }
    setPage(1);
  };

  const handleCloseDrawer = (open: boolean) => {
    if (!open) {
      setSelectedFlow(null);
      if (searchParams.has('row')) {
        searchParams.delete('row');
        setSearchParams(searchParams, { replace: true });
      }
    }
  };

  if (!session) {
    return (
      <AppShell>
        <EmptyState
          title="No alerts to display"
          description="Scan a UNSW-NB15 CSV file or run our sample traffic capture to inspect flow-level threat alerts."
          onRunSample={() => void runQuickDemoScan()}
          isRunningSample={isRunningQuickDemo}
        />
      </AppShell>
    );
  }

  const selectedMeta = selectedFlow ? getAttackMeta(selectedFlow.attack_type) : null;

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Header & Export Actions */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                Flow Alerts Inspector
              </h2>
              {session.isDemo ? (
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Demo data
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Showing {formatNumber(filteredAndSorted.length)} of {formatNumber(session.totalFlows)} analyzed flows from{' '}
              <span className="font-mono">{session.fileName}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                exportAlertsToCsv(filteredAndSorted);
                toast.success(`Exported ${formatNumber(filteredAndSorted.length)} rows to CSV`);
              }}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => {
                exportReportToPdf(session.results, session.fileName, session.isDemo);
                toast.success('Generated PDF security report');
              }}
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export PDF report</span>
            </Button>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="soc-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search row #, protocol, service, attack type..."
              aria-label="Search alerts"
              className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-400 focus:outline-none dark:border-[#1E2A44] dark:bg-[#070B14] dark:text-slate-100"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={severityFilter}
              onChange={(e) => {
                setSeverityFilter(e.target.value as SeverityLevel | 'ALL');
                setPage(1);
              }}
              aria-label="Filter by severity"
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 dark:border-[#1E2A44] dark:bg-[#070B14] dark:text-slate-200"
            >
              <option value="ALL">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
              <option value="None">Safe</option>
            </select>

            <select
              value={attackFilter}
              onChange={(e) => {
                setAttackFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by attack type"
              className="h-10 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 dark:border-[#1E2A44] dark:bg-[#070B14] dark:text-slate-200"
            >
              <option value="ALL">All Attack Types</option>
              {attackTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => {
                setThreatsOnly((prev) => !prev);
                setPage(1);
              }}
              className={cn(
                'h-10 rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer',
                threatsOnly
                  ? 'border-cyan-500/40 bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:text-slate-900 dark:border-[#1E2A44] dark:bg-[#070B14] dark:text-slate-400 dark:hover:text-slate-100'
              )}
            >
              Threats only
            </button>
          </div>
        </div>

        {/* Data Table */}
        <div className="soc-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/90 text-xs text-slate-500 dark:border-[#1E2A44] dark:bg-[#0B1120] dark:text-slate-400">
                <tr>
                  {(
                    [
                      { key: 'row', label: 'Row #' },
                      { key: 'proto', label: 'Protocol' },
                      { key: 'service', label: 'Service' },
                      { key: 'attack_type', label: 'Attack Type' },
                      { key: 'severity', label: 'Severity' },
                      { key: 'attack_probability', label: 'Confidence' },
                    ] as { key: SortField; label: string }[]
                  ).map((col) => (
                    <th key={col.key} className="px-5 py-3.5 font-medium">
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="inline-flex items-center gap-1.5 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        <span>{col.label}</span>
                        <ArrowUpDown
                          className={cn(
                            'h-3.5 w-3.5',
                            sortField === col.key ? 'text-cyan-500' : 'opacity-40'
                          )}
                          aria-hidden="true"
                        />
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-[#1E2A44]/70">
                {paginatedRows.length > 0 ? (
                  paginatedRows.map((item) => {
                    const pct = Math.round(item.attack_probability * 100);
                    const barColor = SEVERITY_COLORS[item.severity];
                    return (
                      <tr
                        key={item.row}
                        onClick={() => setSelectedFlow(item)}
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedFlow(item);
                          }
                        }}
                        className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 focus-visible:bg-cyan-500/10"
                      >
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          #{item.row}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {item.flow.proto.toUpperCase()}
                        </td>
                        <td className="px-5 py-3.5 font-mono text-xs text-slate-600 dark:text-slate-300">
                          {item.flow.service === '-' ? '—' : item.flow.service}
                        </td>
                        <td className="px-5 py-3.5 font-medium text-slate-900 dark:text-slate-100">
                          {item.attack_type}
                        </td>
                        <td className="px-5 py-3.5">
                          <SeverityBadge severity={item.severity} />
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3 min-w-[140px]">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${pct}%`,
                                  backgroundColor: barColor,
                                }}
                              />
                            </div>
                            <span className="w-12 text-right font-mono text-xs font-semibold text-slate-800 dark:text-slate-200 tabular-nums">
                              {(item.attack_probability * 100).toFixed(1)}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-12 text-center text-sm text-slate-500 dark:text-slate-400"
                    >
                      No flows match the active search and filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-5 py-3.5 text-xs text-slate-500 dark:border-[#1E2A44] dark:text-slate-400 sm:flex-row">
            <span className="font-mono tabular-nums">
              Page {safePage} of {totalPages} · {formatNumber(filteredAndSorted.length)} matching flows
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={safePage <= 1}
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Previous</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={safePage >= totalPages}
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Flow Detail Side Drawer */}
      <Sheet open={Boolean(selectedFlow)} onOpenChange={handleCloseDrawer}>
        <SheetContent>
          {selectedFlow && selectedMeta ? (
            <div className="space-y-6 pr-2">
              <div className="space-y-2 border-b border-slate-200 pb-4 dark:border-[#1E2A44]">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400 tabular-nums">
                    Flow #{selectedFlow.row}
                  </span>
                  <SeverityBadge severity={selectedFlow.severity} />
                </div>
                <SheetTitle className="flex items-center gap-2 text-xl">
                  {selectedFlow.is_attack ? (
                    <ShieldAlert className="h-5 w-5 text-rose-500" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-5 w-5 text-emerald-500" aria-hidden="true" />
                  )}
                  <span>{selectedFlow.attack_type}</span>
                </SheetTitle>
                <SheetDescription>
                  Confidence score:{' '}
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                    {(selectedFlow.attack_probability * 100).toFixed(2)}%
                  </span>
                </SheetDescription>
              </div>

              {/* Attack Explanation & Action */}
              <div className="space-y-4">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Threat Analysis
                  </h4>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                    {selectedMeta.summary} {selectedMeta.technicalDetail}
                  </p>
                </div>

                <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/8 p-4">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                    Recommended Action
                  </h4>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                    {selectedMeta.recommendedAction}
                  </p>
                </div>
              </div>

              {/* Key Flow Telemetry */}
              <div>
                <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Key Flow Telemetry
                </h4>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {[
                    { label: 'Protocol', value: selectedFlow.flow.proto.toUpperCase() },
                    {
                      label: 'Service',
                      value: selectedFlow.flow.service === '-' ? '—' : selectedFlow.flow.service,
                    },
                    { label: 'TCP State', value: selectedFlow.flow.state },
                    { label: 'Duration', value: formatDuration(selectedFlow.flow.dur) },
                    { label: 'Source Bytes', value: formatBytes(selectedFlow.flow.sbytes) },
                    { label: 'Dest Bytes', value: formatBytes(selectedFlow.flow.dbytes) },
                    { label: 'Src / Dst Packets', value: `${selectedFlow.flow.spkts} / ${selectedFlow.flow.dpkts}` },
                    { label: 'Src / Dst TTL', value: `${selectedFlow.flow.sttl} / ${selectedFlow.flow.dttl}` },
                    { label: 'Packet Rate', value: `${selectedFlow.flow.rate.toFixed(1)} /s` },
                  ].map((metric) => (
                    <div
                      key={metric.label}
                      className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#1E2A44] dark:bg-[#0F1626]"
                    >
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {metric.label}
                      </p>
                      <p className="mt-1 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {metric.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Full 42-Feature Inspector */}
              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  All 42 UNSW-NB15 Features
                </h4>
                <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs dark:border-[#1E2A44] dark:bg-[#070B14]">
                  <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 tabular-nums">
                    {Object.entries(selectedFlow.flow).map(([key, val]) => (
                      <div key={key} className="flex items-center justify-between gap-2">
                        <span className="text-slate-500 dark:text-slate-400 truncate">{key}</span>
                        <span className="font-medium text-slate-900 dark:text-slate-100">
                          {String(val)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </SheetContent>
      </Sheet>
    </AppShell>
  );
}
