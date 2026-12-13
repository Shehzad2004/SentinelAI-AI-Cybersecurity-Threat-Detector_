import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  Bug,
  Cpu,
  Eye,
  FileCode2,
  Flame,
  KeyRound,
  Lock,
  Radar,
  Search,
  Shield,
  ShieldAlert,
  Sparkles,
  Terminal,
  UploadCloud,
  Zap,
} from 'lucide-react';
import { ApiStatusPill } from '@/src/components/ApiStatusPill';
import { NetworkGraphCanvas } from '@/src/components/NetworkGraphCanvas';
import { SeverityBadge } from '@/src/components/SeverityBadge';
import { ThemeToggle } from '@/src/components/ThemeToggle';
import { Button } from '@/src/components/ui/button';
import { useScan } from '@/src/context/ScanContext';
import type { SeverityLevel } from '@/src/types/sentinel';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Upload traffic',
    description: 'Drop any UNSW-NB15 CSV capture or trigger our built-in sample traffic stream.',
    icon: UploadCloud,
  },
  {
    step: '02',
    title: 'Extract 42 flow features',
    description: 'Duration, byte ratios, TTL dynamics, TCP handshake RTT, and connection tracking are normalized.',
    icon: Activity,
  },
  {
    step: '03',
    title: 'AI classifies each flow',
    description: 'Gradient-boosted decision trees evaluate flows in batches of 1,000 in milliseconds.',
    icon: Cpu,
  },
  {
    step: '04',
    title: 'Instant alerts with severity',
    description: 'Security analysts receive ranked threat verdicts, confidence scores, and containment steps.',
    icon: ShieldAlert,
  },
];

const ATTACK_TYPE_CARDS: {
  name: string;
  severity: SeverityLevel;
  description: string;
  icon: typeof Bug;
}[] = [
  {
    name: 'Exploits',
    severity: 'High',
    description: 'Takes advantage of known software or protocol bugs to execute unauthorized actions.',
    icon: Zap,
  },
  {
    name: 'DoS',
    severity: 'High',
    description: 'Overwhelms servers or bandwidth with high-rate traffic floods to disrupt availability.',
    icon: Flame,
  },
  {
    name: 'Reconnaissance',
    severity: 'Medium',
    description: 'Systematically probes ports and services to map exposed network infrastructure.',
    icon: Radar,
  },
  {
    name: 'Generic',
    severity: 'Medium',
    description: 'Targets block ciphers and cryptographic handshakes using collision techniques.',
    icon: Lock,
  },
  {
    name: 'Fuzzers',
    severity: 'Low',
    description: 'Injects malformed or randomized payloads to trigger crashes and uncover vulnerabilities.',
    icon: Activity,
  },
  {
    name: 'Backdoor',
    severity: 'Critical',
    description: 'Maintains stealthy remote access channels that bypass standard authentication.',
    icon: KeyRound,
  },
  {
    name: 'Shellcode',
    severity: 'Critical',
    description: 'Delivers compact machine-code instructions designed to spawn a remote command shell.',
    icon: Terminal,
  },
  {
    name: 'Worms',
    severity: 'Critical',
    description: 'Self-propagating malware that spreads laterally across internal hosts automatically.',
    icon: Bug,
  },
  {
    name: 'Analysis',
    severity: 'Low',
    description: 'Performs passive inspection, port sweeps, and web fingerprinting prior to intrusion.',
    icon: Search,
  },
];

const TECH_STACK = [
  { name: 'React 19 + TypeScript', detail: 'Strict type-safe SOC interface' },
  { name: 'Tailwind CSS + Radix UI', detail: 'Accessible dual-theme components' },
  { name: 'Recharts + PapaParse', detail: 'Client-side CSV streaming & telemetry' },
  { name: 'Flask + Gradient-Boosted Trees', detail: 'Trained on 257K UNSW-NB15 flows' },
];

export default function LandingPage() {
  const navigate = useNavigate();
  const { runQuickDemoScan, isRunningQuickDemo } = useScan();

  const handleTryDemo = async () => {
    const ok = await runQuickDemoScan();
    if (ok) {
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#070B14] dark:text-slate-100">
      {/* Top Glassmorphic Navbar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/80 backdrop-blur-md dark:border-[#1E2A44]/80 dark:bg-[#070B14]/80">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-blue-500 text-slate-950">
              <Shield className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <span>SentinelAI</span>
          </Link>

          <nav aria-label="Landing navigation" className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300">
            <a href="#how-it-works" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              How it works
            </a>
            <a href="#attack-types" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Attack types
            </a>
            <Link to="/scan" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Scan traffic
            </Link>
            <Link to="/model" className="hover:text-slate-900 dark:hover:text-white transition-colors whitespace-nowrap shrink-0">
              Model insights
            </Link>
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <ApiStatusPill className="hidden sm:inline-flex" />
            <ThemeToggle />
            <Button asChild variant="primary" size="sm">
              <Link to="/dashboard">Launch Dashboard</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200 dark:border-[#1E2A44]">
        <div className="cyber-grid-surface pointer-events-none absolute inset-0" aria-hidden="true" />
        <div
          className="pointer-events-none absolute -top-24 left-1/2 h-[420px] w-[820px] -translate-x-1/2 rounded-full opacity-35 blur-3xl"
          style={{
            background:
              'radial-gradient(circle, rgba(34, 211, 238, 0.25) 0%, rgba(59, 130, 246, 0.12) 50%, transparent 75%)',
          }}
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col justify-center lg:col-span-6"
            >
              <p className="text-xs font-medium tracking-wide text-cyan-600 dark:text-cyan-400">
                UNSW-NB15 Intrusion Detection · 42 Flow Telemetry Features
              </p>
              <h1
                className="mt-3 font-display font-bold tracking-tight text-slate-900 dark:text-white"
                style={{
                  fontSize: 'clamp(2.25rem, 4vw, 3.65rem)',
                  lineHeight: 1.08,
                  textWrap: 'balance',
                }}
              >
                Detect cyberattacks before they detect you.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
                SentinelAI analyzes raw network flow telemetry with gradient-boosted machine learning to surface exploits, DoS floods, reconnaissance scans, and lateral movement in real time.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Button asChild variant="primary" size="lg">
                  <Link to="/dashboard">
                    <span>Launch Dashboard</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="lg"
                  onClick={handleTryDemo}
                  disabled={isRunningQuickDemo}
                >
                  <Sparkles className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                  <span>{isRunningQuickDemo ? 'Loading Demo...' : 'Try Live Demo'}</span>
                </Button>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <NetworkGraphCanvas />
            </motion.div>
          </div>

          {/* Model Performance Strip */}
          <div className="soc-card mt-12 grid grid-cols-2 gap-6 px-6 py-5 sm:grid-cols-3 lg:grid-cols-5">
            <div>
              <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                90.3%
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Detection accuracy
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                0.917
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Binary F1 score
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-cyan-600 dark:text-cyan-400 tabular-nums">
                97%
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Attacks caught
              </p>
            </div>
            <div>
              <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                9
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Attack types classified
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1">
              <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                257K
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                UNSW-NB15 flows analyzed
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
            How SentinelAI inspects traffic
          </h2>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            From raw packet metadata to prioritized SOC alerts in four deterministic steps.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="soc-card soc-card-interactive p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-cyan-600 dark:text-cyan-400 tabular-nums">
                    {item.step}
                  </span>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 dark:border-[#1E2A44] dark:bg-slate-800/60 dark:text-cyan-400">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>
                <h3 className="mt-5 font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Attack Types Grid */}
      <section
        id="attack-types"
        className="border-y border-slate-200 bg-slate-100/60 dark:border-[#1E2A44] dark:bg-[#0B1120]/60"
      >
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <h2 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-3xl">
                9 intrusion categories classified
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                Every malicious flow is mapped to an actionable UNSW-NB15 threat taxonomy with a calibrated severity tier.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/analyze">
                <Eye className="h-4 w-4" aria-hidden="true" />
                <span>Test Single Flow</span>
              </Link>
            </Button>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {ATTACK_TYPE_CARDS.map((attack) => {
              const Icon = attack.icon;
              return (
                <div key={attack.name} className="soc-card soc-card-interactive p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 dark:border-[#1E2A44] dark:bg-slate-800/70 dark:text-cyan-400">
                        <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                      </div>
                      <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                        {attack.name}
                      </h3>
                    </div>
                    <SeverityBadge severity={attack.severity} />
                  </div>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {attack.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Tech Stack Section */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-lg">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Engineered for speed and clarity
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Client-side CSV validation streams clean 42-feature payloads directly to the Flask inference service with local Demo Mode resilience.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex-1 lg:max-w-2xl">
            {TECH_STACK.map((item) => (
              <div
                key={item.name}
                className="soc-card flex items-center gap-3 px-4 py-3.5"
              >
                <FileCode2 className="h-4.5 w-4.5 shrink-0 text-cyan-600 dark:text-cyan-400" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {item.name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {item.detail}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-[#1E2A44]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-8 text-xs text-slate-500 dark:text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <span className="font-semibold text-slate-800 dark:text-slate-200">SentinelAI</span>
            <span aria-hidden="true">·</span>
            <span>Built by Shehzad Ahmad</span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/dashboard" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors">
              Dashboard
            </Link>
            <Link to="/model" className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors">
              Model Insights
            </Link>
            <a
              href="https://github.com/your-username/sentinel-ai"
              target="_blank"
              rel="noreferrer"
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors"
            >
              GitHub
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
