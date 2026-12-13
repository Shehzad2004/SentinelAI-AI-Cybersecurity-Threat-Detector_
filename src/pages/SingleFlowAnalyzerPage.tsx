import { useState } from 'react';
import * as Collapsible from '@radix-ui/react-collapsible';
import {
  Activity,
  ChevronDown,
  Loader2,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/src/components/AppShell';
import { SeverityBadge } from '@/src/components/SeverityBadge';
import { Button } from '@/src/components/ui/button';
import { useScan } from '@/src/context/ScanContext';
import { ApiOfflineError, ApiValidationError, predictFlows } from '@/src/lib/api';
import {
  cn,
  DEFAULT_FLOW_RECORD,
  getAttackMeta,
  SEVERITY_COLORS,
} from '@/src/lib/utils';
import {
  NUMERIC_FLOW_COLUMNS,
  type FlowRecord,
  type Prediction,
} from '@/src/types/sentinel';

// Presets taken directly from verified rows in /public/sample_traffic.csv
const FLOW_PRESETS: { label: string; description: string; data: FlowRecord }[] = [
  {
    label: 'Normal web traffic',
    description: 'Row #54 — Benign HTTP session (TCP FIN)',
    data: {
      ...DEFAULT_FLOW_RECORD,
      dur: 52.607918,
      proto: 'tcp',
      service: 'http',
      state: 'FIN',
      spkts: 20,
      dpkts: 16,
      sbytes: 1644,
      dbytes: 2620,
      rate: 0.665299,
      sttl: 62,
      dttl: 252,
      sload: 237.530792,
      dload: 373.631958,
      sloss: 4,
      dloss: 6,
      sinpkt: 2768.837684,
      dinpkt: 3505.09875,
      sjit: 371138.5773,
      djit: 12758.855,
      swin: 255,
      stcpb: 816941299,
      dtcpb: 2771443132,
      dwin: 255,
      tcprtt: 0.094631,
      synack: 0.029608,
      ackdat: 0.065023,
      smean: 82,
      dmean: 164,
      trans_depth: 1,
      response_body_len: 243,
      ct_srv_src: 7,
      ct_state_ttl: 1,
      ct_dst_ltm: 3,
      ct_src_dport_ltm: 3,
      ct_dst_sport_ltm: 3,
      ct_dst_src_ltm: 7,
      is_ftp_login: 0,
      ct_ftp_cmd: 0,
      ct_flw_http_mthd: 6,
      ct_src_ltm: 3,
      ct_srv_dst: 7,
      is_sm_ips_ports: 0,
    },
  },
  {
    label: 'DoS-like flood',
    description: 'Row #21 — High-rate UDP flood (111K pps)',
    data: {
      ...DEFAULT_FLOW_RECORD,
      dur: 0.000009,
      proto: 'udp',
      service: '-',
      state: 'INT',
      spkts: 2,
      dpkts: 0,
      sbytes: 75,
      dbytes: 0,
      rate: 111111.1072,
      sttl: 254,
      dttl: 0,
      sload: 33777776,
      dload: 0,
      sloss: 0,
      dloss: 0,
      sinpkt: 0.009,
      dinpkt: 0,
      sjit: 0,
      djit: 0,
      swin: 0,
      stcpb: 0,
      dtcpb: 0,
      dwin: 0,
      tcprtt: 0,
      synack: 0,
      ackdat: 0,
      smean: 38,
      dmean: 0,
      trans_depth: 0,
      response_body_len: 0,
      ct_srv_src: 1,
      ct_state_ttl: 2,
      ct_dst_ltm: 1,
      ct_src_dport_ltm: 1,
      ct_dst_sport_ltm: 1,
      ct_dst_src_ltm: 1,
      is_ftp_login: 0,
      ct_ftp_cmd: 0,
      ct_flw_http_mthd: 0,
      ct_src_ltm: 10,
      ct_srv_dst: 1,
      is_sm_ips_ports: 0,
    },
  },
  {
    label: 'Recon scan',
    description: 'Row #4 — TCP reconnaissance probe',
    data: {
      ...DEFAULT_FLOW_RECORD,
      dur: 0.830417,
      proto: 'tcp',
      service: '-',
      state: 'FIN',
      spkts: 10,
      dpkts: 8,
      sbytes: 564,
      dbytes: 354,
      rate: 20.471643,
      sttl: 254,
      dttl: 252,
      sload: 4893.926758,
      dload: 2986.451416,
      sloss: 2,
      dloss: 1,
      sinpkt: 90.271,
      dinpkt: 108.836,
      sjit: 6167.812627,
      djit: 157.881875,
      swin: 255,
      stcpb: 1702990719,
      dtcpb: 1100311545,
      dwin: 255,
      tcprtt: 0.133319,
      synack: 0.068556,
      ackdat: 0.064763,
      smean: 56,
      dmean: 44,
      trans_depth: 0,
      response_body_len: 0,
      ct_srv_src: 1,
      ct_state_ttl: 1,
      ct_dst_ltm: 3,
      ct_src_dport_ltm: 1,
      ct_dst_sport_ltm: 1,
      ct_dst_src_ltm: 1,
      is_ftp_login: 0,
      ct_ftp_cmd: 0,
      ct_flw_http_mthd: 0,
      ct_src_ltm: 1,
      ct_srv_dst: 9,
      is_sm_ips_ports: 0,
    },
  },
];

const PRIMARY_NUMERIC_FIELDS: (keyof FlowRecord)[] = [
  'dur',
  'sbytes',
  'dbytes',
  'spkts',
  'dpkts',
  'sttl',
  'dttl',
  'rate',
];

const PRIMARY_SET = new Set<string>(['proto', 'service', 'state', ...PRIMARY_NUMERIC_FIELDS]);
const ADVANCED_NUMERIC_FIELDS = NUMERIC_FLOW_COLUMNS.filter((col) => !PRIMARY_SET.has(col));

function ConfidenceMeter({ probability, color }: { probability: number; color: string }) {
  const pct = Math.round(probability * 1000) / 10;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - Math.min(1, Math.max(0, probability)));

  return (
    <div className="relative flex h-32 w-32 items-center justify-center">
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-slate-200 dark:text-slate-800"
          strokeWidth="10"
        />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 500ms cubic-bezier(0.16, 1, 0.3, 1)' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
          {pct.toFixed(1)}%
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">Confidence</span>
      </div>
    </div>
  );
}

export default function SingleFlowAnalyzerPage() {
  const { apiOnline } = useScan();
  const [form, setForm] = useState<FlowRecord>(FLOW_PRESETS[0].data);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<{ prediction: Prediction; isDemo: boolean } | null>(
    null
  );

  const handleStringChange = (key: 'proto' | 'service' | 'state', value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleNumberChange = (key: keyof FlowRecord, value: string) => {
    const parsed = value === '' ? 0 : Number(value);
    setForm((prev) => ({ ...prev, [key]: Number.isFinite(parsed) ? parsed : 0 }));
  };

  const applyPreset = (preset: (typeof FLOW_PRESETS)[number]) => {
    setForm({ ...preset.data });
    setResult(null);
    toast.success(`Loaded "${preset.label}" preset`);
  };

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAnalyzing(true);
    try {
      const response = await predictFlows([form as unknown as Record<string, unknown>], {
        useDemoMode: apiOnline === false,
      });
      setResult({
        prediction: response.predictions[0],
        isDemo: response.isDemo,
      });
    } catch (err) {
      if (err instanceof ApiOfflineError) {
        // Fallback smoothly to demo prediction so user still sees a working analyzer
        const fallback = await predictFlows([form as unknown as Record<string, unknown>], {
          useDemoMode: true,
        });
        setResult({
          prediction: fallback.predictions[0],
          isDemo: true,
        });
        toast.info('Flask API offline — analyzed using Demo Mode');
      } else if (err instanceof ApiValidationError) {
        toast.error(err.message);
      } else {
        toast.error(err instanceof Error ? err.message : 'Analysis failed');
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  const meta = result ? getAttackMeta(result.prediction.attack_type) : null;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header & Presets */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Test Individual Network Flow
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Adjust flow parameters manually or load a real sample preset to inspect how the model scores a single connection.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {FLOW_PRESETS.map((preset) => (
              <Button
                key={preset.label}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => applyPreset(preset)}
                title={preset.description}
              >
                <Activity className="h-3.5 w-3.5 text-cyan-500" aria-hidden="true" />
                <span>{preset.label}</span>
              </Button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Flow Input Form */}
          <form onSubmit={handleAnalyze} className="soc-card p-6 lg:col-span-7 space-y-6">
            <div>
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Primary Flow Parameters
              </h3>
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="field-proto"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Protocol (proto)
                  </label>
                  <select
                    id="field-proto"
                    value={form.proto}
                    onChange={(e) => handleStringChange('proto', e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-slate-900 dark:border-[#1E2A44] dark:bg-[#070B14] dark:text-slate-100"
                  >
                    <option value="tcp">tcp</option>
                    <option value="udp">udp</option>
                    <option value="unas">unas</option>
                    <option value="arp">arp</option>
                    <option value="ospf">ospf</option>
                    <option value="icmp">icmp</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="field-service"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    Service (service)
                  </label>
                  <select
                    id="field-service"
                    value={form.service}
                    onChange={(e) => handleStringChange('service', e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-slate-900 dark:border-[#1E2A44] dark:bg-[#070B14] dark:text-slate-100"
                  >
                    <option value="http">http</option>
                    <option value="https">https</option>
                    <option value="dns">dns</option>
                    <option value="ssh">ssh</option>
                    <option value="ftp">ftp</option>
                    <option value="smtp">smtp</option>
                    <option value="-">- (none)</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="field-state"
                    className="block text-xs font-medium text-slate-600 dark:text-slate-400"
                  >
                    TCP State (state)
                  </label>
                  <select
                    id="field-state"
                    value={form.state}
                    onChange={(e) => handleStringChange('state', e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-slate-900 dark:border-[#1E2A44] dark:bg-[#070B14] dark:text-slate-100"
                  >
                    <option value="FIN">FIN</option>
                    <option value="INT">INT</option>
                    <option value="CON">CON</option>
                    <option value="REQ">REQ</option>
                    <option value="RST">RST</option>
                  </select>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
                {PRIMARY_NUMERIC_FIELDS.map((field) => (
                  <div key={field}>
                    <label
                      htmlFor={`field-${field}`}
                      className="block font-mono text-xs text-slate-600 dark:text-slate-400"
                    >
                      {field}
                    </label>
                    <input
                      id={`field-${field}`}
                      type="number"
                      step="any"
                      value={form[field]}
                      onChange={(e) => handleNumberChange(field, e.target.value)}
                      className="mt-1.5 h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 font-mono text-sm text-slate-900 tabular-nums focus:border-cyan-400 focus:outline-none dark:border-[#1E2A44] dark:bg-[#070B14] dark:text-slate-100"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Collapsible Advanced Fields */}
            <Collapsible.Root open={advancedOpen} onOpenChange={setAdvancedOpen}>
              <Collapsible.Trigger asChild>
                <button
                  type="button"
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 dark:border-[#1E2A44] dark:bg-[#0B1120] dark:text-slate-300 dark:hover:bg-slate-800/60 cursor-pointer"
                >
                  <span>Advanced fields ({ADVANCED_NUMERIC_FIELDS.length} remaining features)</span>
                  <ChevronDown
                    className={cn(
                      'h-4 w-4 transition-transform duration-200',
                      advancedOpen && 'rotate-180'
                    )}
                    aria-hidden="true"
                  />
                </button>
              </Collapsible.Trigger>
              <Collapsible.Content className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {ADVANCED_NUMERIC_FIELDS.map((field) => (
                  <div key={field}>
                    <label
                      htmlFor={`adv-${field}`}
                      className="block truncate font-mono text-[11px] text-slate-500 dark:text-slate-400"
                      title={field}
                    >
                      {field}
                    </label>
                    <input
                      id={`adv-${field}`}
                      type="number"
                      step="any"
                      value={form[field]}
                      onChange={(e) => handleNumberChange(field, e.target.value)}
                      className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 font-mono text-xs text-slate-900 tabular-nums focus:border-cyan-400 focus:outline-none dark:border-[#1E2A44] dark:bg-[#070B14] dark:text-slate-100"
                    />
                  </div>
                ))}
              </Collapsible.Content>
            </Collapsible.Root>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button type="submit" variant="primary" size="lg" disabled={isAnalyzing}>
                {isAnalyzing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" aria-hidden="true" />
                    <span>Analyze Flow</span>
                  </>
                )}
              </Button>
            </div>
          </form>

          {/* Verdict Result Card */}
          <div className="lg:col-span-5">
            {result && meta ? (
              <div className="soc-card p-6 space-y-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Classification Verdict
                  </span>
                  {result.isDemo ? (
                    <span className="inline-flex items-center gap-1 rounded-md border border-amber-500/35 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-800 dark:text-amber-300">
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      Demo data
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-col items-center gap-5 border-b border-slate-200 pb-6 dark:border-[#1E2A44] sm:flex-row">
                  <ConfidenceMeter
                    probability={result.prediction.attack_probability}
                    color={SEVERITY_COLORS[result.prediction.severity]}
                  />
                  <div className="text-center sm:text-left">
                    <div className="inline-flex items-center gap-2">
                      {result.prediction.is_attack ? (
                        <ShieldAlert className="h-6 w-6 text-rose-500" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="h-6 w-6 text-emerald-500" aria-hidden="true" />
                      )}
                      <span
                        className={cn(
                          'font-display text-3xl font-bold tracking-tight',
                          result.prediction.is_attack
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-600 dark:text-emerald-400'
                        )}
                      >
                        {result.prediction.is_attack ? 'THREAT' : 'SAFE'}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {result.prediction.attack_type}
                      </span>
                      <SeverityBadge severity={result.prediction.severity} />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      Assessment
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                      {meta.summary}
                    </p>
                  </div>

                  <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/8 p-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-300">
                      Recommended Action
                    </h4>
                    <p className="mt-1.5 text-sm font-medium leading-relaxed text-slate-900 dark:text-slate-100">
                      {meta.recommendedAction}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="soc-card flex h-full min-h-[340px] flex-col items-center justify-center p-8 text-center">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-cyan-500 dark:border-[#1E2A44] dark:bg-slate-800/60">
                  <Activity className="h-6 w-6" aria-hidden="true" />
                </div>
                <h3 className="mt-4 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Ready to inspect flow
                </h3>
                <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                  Select a preset above or modify any of the 42 UNSW-NB15 features and click Analyze Flow to view the verdict.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
