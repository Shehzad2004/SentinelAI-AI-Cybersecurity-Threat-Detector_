import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  Percent,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  UploadCloud,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '@/src/components/AppShell';
import { ChartCard } from '@/src/components/ChartCard';
import { EmptyState } from '@/src/components/EmptyState';
import { SeverityBadge } from '@/src/components/SeverityBadge';
import { StatCard } from '@/src/components/StatCard';
import { Button } from '@/src/components/ui/button';
import { useScan } from '@/src/context/ScanContext';
import { useTheme } from '@/src/context/ThemeContext';
import {
  computeDashboardStats,
  formatBytes,
  formatNumber,
  getThreatLevel,
  SEVERITY_ORDER,
} from '@/src/lib/utils';

function ThreatGauge({ threatRate }: { threatRate: number }) {
  const level = getThreatLevel(threatRate);
  const clamped = Math.min(100, Math.max(0, threatRate));
  // Semi-circle arc length (r = 72 => pi * r ≈ 226.19)
  const radius = 72;
  const circumference = Math.PI * radius;
  const dashOffset = circumference * (1 - clamped / 100);

  return (
    <div className="soc-card soc-card-interactive flex flex-col justify-between p-5">
      <div>
        <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Network Threat Level
        </h3>
        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
          Calculated from malicious flow ratio across current scan
        </p>
      </div>

      <div className="my-4 flex flex-col items-center">
        <svg viewBox="0 0 180 105" className="w-52 overflow-visible" role="img" aria-label={`Threat level ${level.label} at ${threatRate.toFixed(1)} percent`}>
          <path
            d="M 18 90 A 72 72 0 0 1 162 90"
            fill="none"
            stroke="currentColor"
            className="text-slate-200 dark:text-slate-800"
            strokeWidth="14"
            strokeLinecap="round"
          />
          <path
            d="M 18 90 A 72 72 0 0 1 162 90"
            fill="none"
            stroke={level.color}
            strokeWidth="14"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)' }}
          />
          <text
            x="90"
            y="72"
            textAnchor="middle"
            className="fill-slate-900 dark:fill-slate-100 font-mono text-2xl font-bold"
          >
            {threatRate.toFixed(1)}%
          </text>
          <text
            x="90"
            y="92"
            textAnchor="middle"
            fill={level.color}
            className="font-display text-xs font-semibold uppercase tracking-wider"
          >
            {level.label}
          </text>
        </svg>
      </div>

      <p className="text-center text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        {level.description}
      </p>
    </div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { session, isRunningQuickDemo, runQuickDemoScan, recheckApi } = useScan();
  const { theme } = useTheme();

  const stats = useMemo(
    () => (session ? computeDashboardStats(session.results) : null),
    [session]
  );

  const recentAlerts = useMemo(() => {
    if (!session) return [];
    return session.results
      .filter((r) => r.is_attack)
      .sort((a, b) => {
        const sevDiff = SEVERITY_ORDER[b.severity] - SEVERITY_ORDER[a.severity];
        if (sevDiff !== 0) return sevDiff;
        return b.attack_probability - a.attack_probability;
      })
      .slice(0, 8);
  }, [session]);

  const axisStroke = theme === 'dark' ? '#94A3B8' : '#64748B';
  const gridStroke = theme === 'dark' ? '#1E2A44' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#0F1626' : '#FFFFFF',
    borderColor: theme === 'dark' ? '#1E2A44' : '#E2E8F0',
    borderRadius: '12px',
    color: theme === 'dark' ? '#F1F5F9' : '#0F172A',
    fontSize: '12px',
  };

  if (!session && !isRunningQuickDemo) {
    return (
      <AppShell>
        <EmptyState
          onRunSample={() => void runQuickDemoScan()}
          isRunningSample={isRunningQuickDemo}
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Demo Data Notice */}
        {session?.isDemo ? (
          <div className="soc-card flex flex-col justify-between gap-3 border-amber-500/35 bg-amber-500/8 px-5 py-3.5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5 text-xs sm:text-sm text-amber-900 dark:text-amber-200">
              <Sparkles className="h-4 w-4 shrink-0 text-amber-500" aria-hidden="true" />
              <span>
                <strong className="font-semibold">Demo data</strong> — Predictions were generated locally because the Flask ML API was offline.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button type="button" variant="outline" size="sm" onClick={recheckApi}>
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Check API</span>
              </Button>
              <Button asChild variant="primary" size="sm">
                <Link to="/scan">
                  <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Scan CSV</span>
                </Link>
              </Button>
            </div>
          </div>
        ) : null}

        {/* Top 4 Stat Cards */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Flows Scanned"
            value={stats?.totalFlows ?? 0}
            subtitle={session ? `Source: ${session.fileName}` : 'Loading scan'}
            icon={Activity}
            accent="cyan"
            isLoading={isRunningQuickDemo}
          />
          <StatCard
            title="Threats Detected"
            value={stats?.threatsDetected ?? 0}
            subtitle="Malicious flows flagged"
            icon={ShieldAlert}
            accent="orange"
            isLoading={isRunningQuickDemo}
          />
          <StatCard
            title="Threat Rate"
            value={stats?.threatRate ?? 0}
            decimals={1}
            suffix="%"
            subtitle="Share of anomalous traffic"
            icon={Percent}
            accent="rose"
            isLoading={isRunningQuickDemo}
          />
          <StatCard
            title="Critical Alerts"
            value={stats?.criticalAlerts ?? 0}
            subtitle="Backdoor, Shellcode, Worms & high-risk"
            icon={AlertOctagon}
            accent="rose"
            isLoading={isRunningQuickDemo}
          />
        </div>

        {/* Threat Gauge + Attacks by Type + Severity Donut */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <ThreatGauge threatRate={stats?.threatRate ?? 0} />
          </div>

          <ChartCard
            title="Attacks by Category"
            description="Distribution of detected intrusion classes"
            isLoading={isRunningQuickDemo}
            className="lg:col-span-4"
          >
            {stats && stats.attacksByType.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <BarChart
                  data={stats.attacksByType}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 8, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis type="number" stroke={axisStroke} fontSize={11} allowDecimals={false} />
                  <YAxis
                    type="category"
                    dataKey="name"
                    stroke={axisStroke}
                    fontSize={11}
                    width={96}
                  />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="count" name="Flows" radius={[0, 6, 6, 0]} fill="#22D3EE" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[250px] items-center justify-center text-sm text-slate-500">
                No malicious flows detected in this capture.
              </div>
            )}
          </ChartCard>

          <ChartCard
            title="Severity Breakdown"
            description="Flow volume by assigned severity tier"
            isLoading={isRunningQuickDemo}
            className="lg:col-span-4"
          >
            {stats && stats.severityBreakdown.length > 0 ? (
              <div className="flex h-[250px] flex-col items-center justify-between sm:flex-row">
                <div className="h-[190px] w-full sm:w-1/2">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stats.severityBreakdown}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={76}
                        paddingAngle={2}
                      >
                        {stats.severityBreakdown.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} stroke="none" />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={tooltipStyle} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full space-y-2 sm:w-1/2 sm:pl-2">
                  {stats.severityBreakdown.map((entry) => (
                    <div
                      key={entry.name}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                        <span
                          className="h-2.5 w-2.5 rounded-xs shrink-0"
                          style={{ backgroundColor: entry.color }}
                          aria-hidden="true"
                        />
                        <span>{entry.name}</span>
                      </span>
                      <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatNumber(entry.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </ChartCard>
        </div>

        {/* Probability Histogram + Protocol Breakdown */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <ChartCard
            title="Attack Probability Distribution"
            description="Model confidence scores across all scanned flows"
            isLoading={isRunningQuickDemo}
          >
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={stats?.histogramBins ?? []} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="range" stroke={axisStroke} fontSize={11} />
                <YAxis stroke={axisStroke} fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Flows" radius={[6, 6, 0, 0]} fill="#3B82F6" />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>

          <ChartCard
            title="Protocol Breakdown"
            description="Normal vs malicious flows across top transport protocols"
            isLoading={isRunningQuickDemo}
          >
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={stats?.protocolBreakdown ?? []} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="proto" stroke={axisStroke} fontSize={11} />
                <YAxis stroke={axisStroke} fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="normal" name="Safe" stackId="a" fill="#22C55E" radius={[0, 0, 0, 0]} />
                <Bar dataKey="attack" name="Attack" stackId="a" fill="#F43F5E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* Recent Alerts Preview */}
        <section className="soc-card overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-slate-200 px-5 py-4 dark:border-[#1E2A44]">
            <div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Recent High-Priority Alerts
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any flow to inspect packet telemetry and recommended response
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/alerts">
                <span>View all</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Button>
          </div>

          {recentAlerts.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-xs text-slate-500 dark:border-[#1E2A44] dark:bg-[#0B1120] dark:text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-medium">Row</th>
                    <th className="px-5 py-3 font-medium">Protocol</th>
                    <th className="px-5 py-3 font-medium">Service</th>
                    <th className="px-5 py-3 font-medium">Attack Type</th>
                    <th className="px-5 py-3 font-medium">Severity</th>
                    <th className="px-5 py-3 font-medium">Bytes (Src/Dst)</th>
                    <th className="px-5 py-3 font-medium text-right">Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-[#1E2A44]/70">
                  {recentAlerts.map((item) => (
                    <tr
                      key={item.row}
                      onClick={() => navigate(`/alerts?row=${item.row}`)}
                      className="cursor-pointer transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        #{item.row}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
                        {item.flow.proto.toUpperCase()}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-slate-600 dark:text-slate-300">
                        {item.flow.service === '-' ? '—' : item.flow.service}
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-900 dark:text-slate-100">
                        {item.attack_type}
                      </td>
                      <td className="px-5 py-3">
                        <SeverityBadge severity={item.severity} />
                      </td>
                      <td className="px-5 py-3 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                        {formatBytes(item.flow.sbytes)} / {formatBytes(item.flow.dbytes)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono text-xs font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        {(item.attack_probability * 100).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No threat alerts detected in this scan.
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
