import { useQuery } from '@tanstack/react-query';
import { Cpu, Database, Layers, ShieldCheck, Target, AlertTriangle } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppShell } from '@/src/components/AppShell';
import { ChartCard } from '@/src/components/ChartCard';
import { StatCard } from '@/src/components/StatCard';
import { useTheme } from '@/src/context/ThemeContext';
import { fetchModelMetrics, type BackendMetrics } from '@/src/lib/api';
import { cn, formatNumber } from '@/src/lib/utils';

const DEFAULT_METRICS: BackendMetrics = {
  binary: {
    accuracy: 0.9027959966963027,
    f1: 0.916627600504214,
    confusion_matrix: [
      [30335, 6665],
      [1338, 43994],
    ],
  },
  multiclass: {
    accuracy: 0.7577976971286985,
    macro_f1: 0.44892435159038185,
  },
};

const CATEGORY_SUPPORT_DATA = [
  { category: 'Generic', flows: 18871 },
  { category: 'Exploits', flows: 11132 },
  { category: 'Fuzzers', flows: 6062 },
  { category: 'DoS', flows: 4089 },
  { category: 'Recon', flows: 3496 },
  { category: 'Analysis', flows: 677 },
  { category: 'Backdoor', flows: 583 },
  { category: 'Shellcode', flows: 378 },
  { category: 'Worms', flows: 44 },
];

export default function ModelInsightsPage() {
  const { theme } = useTheme();
  const { data: metrics = DEFAULT_METRICS } = useQuery({
    queryKey: ['model-metrics'],
    queryFn: fetchModelMetrics,
    initialData: DEFAULT_METRICS,
    retry: false,
  });

  const cm = metrics.binary.confusion_matrix;
  const CONFUSION_MATRIX = {
    actualNormal: { predNormal: cm[0][0], predAttack: cm[0][1] },
    actualAttack: { predNormal: cm[1][0], predAttack: cm[1][1] },
  };
  const TOTAL_EVAL =
    CONFUSION_MATRIX.actualNormal.predNormal +
    CONFUSION_MATRIX.actualNormal.predAttack +
    CONFUSION_MATRIX.actualAttack.predNormal +
    CONFUSION_MATRIX.actualAttack.predAttack;

  const normalTotal =
    CONFUSION_MATRIX.actualNormal.predNormal + CONFUSION_MATRIX.actualNormal.predAttack;
  const attackTotal =
    CONFUSION_MATRIX.actualAttack.predNormal + CONFUSION_MATRIX.actualAttack.predAttack;
  const attackRecallPct = (CONFUSION_MATRIX.actualAttack.predAttack / attackTotal) * 100;

  const axisStroke = theme === 'dark' ? '#94A3B8' : '#64748B';
  const gridStroke = theme === 'dark' ? '#1E2A44' : '#E2E8F0';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#0F1626' : '#FFFFFF',
    borderColor: theme === 'dark' ? '#1E2A44' : '#E2E8F0',
    borderRadius: '12px',
    color: theme === 'dark' ? '#F1F5F9' : '#0F172A',
    fontSize: '12px',
  };

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Metrics */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Detection Accuracy"
            value={metrics.binary.accuracy * 100}
            decimals={1}
            suffix="%"
            subtitle={`Across ${formatNumber(TOTAL_EVAL)} UNSW-NB15 test flows`}
            icon={Target}
            accent="cyan"
          />
          <StatCard
            title="Binary F1 Score"
            value={metrics.binary.f1}
            decimals={3}
            subtitle={`Multiclass accuracy: ${(metrics.multiclass.accuracy * 100).toFixed(1)}%`}
            icon={Cpu}
            accent="cyan"
          />
          <StatCard
            title="Attack Recall"
            value={attackRecallPct}
            decimals={1}
            suffix="%"
            subtitle={`${formatNumber(CONFUSION_MATRIX.actualAttack.predAttack)} of ${formatNumber(attackTotal)} attacks caught`}
            icon={ShieldCheck}
            accent="emerald"
          />
          <StatCard
            title="Total Test Samples"
            value={TOTAL_EVAL}
            subtitle="Held-out UNSW-NB15 evaluation split"
            icon={Database}
            accent="orange"
          />
        </div>

        {/* Confusion Matrix & Class Distribution */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="soc-card p-6 lg:col-span-6">
            <div className="mb-5">
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Binary Confusion Matrix Heatmap
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Rows represent ground-truth traffic labels; columns represent model predictions.
              </p>
            </div>

            <div className="overflow-x-auto">
              <div className="min-w-[360px]">
                <div className="mb-2 grid grid-cols-[110px_1fr_1fr] gap-2 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
                  <div />
                  <div>Predicted Normal</div>
                  <div>Predicted Attack</div>
                </div>

                {/* Row 1: Actual Normal */}
                <div className="mb-2 grid grid-cols-[110px_1fr_1fr] items-stretch gap-2">
                  <div className="flex items-center justify-end pr-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Actual Normal
                  </div>
                  <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/15 p-4 text-center">
                    <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                      True Negative
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatNumber(CONFUSION_MATRIX.actualNormal.predNormal)}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      {((CONFUSION_MATRIX.actualNormal.predNormal / normalTotal) * 100).toFixed(1)}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-amber-500/35 bg-amber-500/12 p-4 text-center">
                    <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                      False Positive
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatNumber(CONFUSION_MATRIX.actualNormal.predAttack)}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      {((CONFUSION_MATRIX.actualNormal.predAttack / normalTotal) * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>

                {/* Row 2: Actual Attack */}
                <div className="grid grid-cols-[110px_1fr_1fr] items-stretch gap-2">
                  <div className="flex items-center justify-end pr-3 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    Actual Attack
                  </div>
                  <div className="rounded-xl border border-rose-500/35 bg-rose-500/12 p-4 text-center">
                    <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300">
                      False Negative
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatNumber(CONFUSION_MATRIX.actualAttack.predNormal)}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      {((CONFUSION_MATRIX.actualAttack.predNormal / attackTotal) * 100).toFixed(1)}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-cyan-500/40 bg-cyan-500/18 p-4 text-center">
                    <p className="text-[11px] font-medium text-cyan-700 dark:text-cyan-300">
                      True Positive
                    </p>
                    <p className="mt-1 font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {formatNumber(CONFUSION_MATRIX.actualAttack.predAttack)}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                      {((CONFUSION_MATRIX.actualAttack.predAttack / attackTotal) * 100).toFixed(1)}%
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <ChartCard
            title="UNSW-NB15 Test Attack Distribution"
            description="Sample counts per attack category in the evaluation split"
            className="lg:col-span-6"
          >
            <ResponsiveContainer width="100%" height={270}>
              <BarChart
                data={CATEGORY_SUPPORT_DATA}
                margin={{ top: 8, right: 12, left: -8, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="category" stroke={axisStroke} fontSize={11} />
                <YAxis stroke={axisStroke} fontSize={11} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="flows" name="Test Flows" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        </div>

        {/* Non-Technical Explanatory Cards */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <article className="soc-card p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                <Database className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                The UNSW-NB15 Dataset
              </h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Created by the Australian Centre for Cyber Security, UNSW-NB15 combines real-world normal network activity with nine modern attack behaviors—replacing outdated 1990s datasets. Instead of reading private message contents, the model inspects 42 metadata clues such as packet timing, byte counts, and connection frequency.
            </p>
          </article>

          <article className="soc-card p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/25 bg-cyan-500/10 text-cyan-600 dark:text-cyan-400">
                <Layers className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Gradient-Boosted Trees
              </h3>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Think of gradient-boosted trees as a team of hundreds of specialized decision checklists built one after another. Each new checklist focuses specifically on the tricky network flows the earlier ones missed, letting the model spot subtle combinations of speed, packet size, and protocol anomalies in milliseconds.
            </p>
          </article>

          <article className="soc-card p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-400">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                Known Limitations
              </h3>
            </div>
            <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              <li className={cn('flex items-start gap-2')}>
                <span aria-hidden="true">·</span>
                <span>Rare classes like Worms (44 test samples) have fewer examples than Exploits or DoS.</span>
              </li>
              <li className="flex items-start gap-2">
                <span aria-hidden="true">·</span>
                <span>High recall (97%) means occasional false alarms (~18% of benign traffic) that analysts triage.</span>
              </li>
              <li className="flex items-start gap-2">
                <span aria-hidden="true">·</span>
                <span>New zero-day attack tools require periodic retraining on fresh enterprise captures.</span>
              </li>
            </ul>
          </article>
        </div>
      </div>
    </AppShell>
  );
}
