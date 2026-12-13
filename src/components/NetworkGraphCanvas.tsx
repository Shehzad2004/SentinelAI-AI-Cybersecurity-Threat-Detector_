import { useEffect, useRef } from 'react';
import { useTheme } from '@/src/context/ThemeContext';

interface NodePoint {
  x: number;
  y: number;
  label: string;
  role: 'core' | 'edge' | 'shield';
}

interface Pulse {
  from: number;
  to: number;
  progress: number;
  speed: number;
  isAttack: boolean;
  intercepted: boolean;
}

const NODES: NodePoint[] = [
  { x: 0.14, y: 0.25, label: 'WAN Edge', role: 'edge' },
  { x: 0.14, y: 0.72, label: 'VPN Gateway', role: 'edge' },
  { x: 0.36, y: 0.48, label: 'Ingress Router', role: 'core' },
  { x: 0.56, y: 0.22, label: 'HTTP Proxy', role: 'core' },
  { x: 0.56, y: 0.52, label: 'SentinelAI', role: 'shield' },
  { x: 0.56, y: 0.80, label: 'DNS Resolver', role: 'core' },
  { x: 0.84, y: 0.30, label: 'App Cluster', role: 'edge' },
  { x: 0.84, y: 0.68, label: 'Core DB', role: 'edge' },
];

const EDGES: [number, number][] = [
  [0, 2],
  [1, 2],
  [2, 3],
  [2, 4],
  [2, 5],
  [3, 4],
  [5, 4],
  [4, 6],
  [4, 7],
  [3, 6],
  [5, 7],
];

export function NetworkGraphCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isDark = theme === 'dark';

    let width = 0;
    let height = 0;
    let rafId = 0;

    const pulses: Pulse[] = [
      { from: 0, to: 2, progress: 0.2, speed: 0.008, isAttack: false, intercepted: false },
      { from: 2, to: 4, progress: 0.6, speed: 0.009, isAttack: true, intercepted: true },
      { from: 1, to: 2, progress: 0.45, speed: 0.007, isAttack: false, intercepted: false },
      { from: 4, to: 6, progress: 0.3, speed: 0.0075, isAttack: false, intercepted: false },
      { from: 2, to: 3, progress: 0.75, speed: 0.0085, isAttack: true, intercepted: false },
    ];

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    let tick = 0;

    const draw = () => {
      tick += 1;
      ctx.clearRect(0, 0, width, height);

      // Draw edges
      for (const [a, b] of EDGES) {
        const n1 = NODES[a];
        const n2 = NODES[b];
        const x1 = n1.x * width;
        const y1 = n1.y * height;
        const x2 = n2.x * width;
        const y2 = n2.y * height;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = isDark ? 'rgba(56, 189, 248, 0.16)' : 'rgba(51, 65, 85, 0.16)';
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      // Draw pulses
      if (!prefersReduced) {
        for (const p of pulses) {
          p.progress += p.speed;
          if (p.progress >= 1) {
            const nextEdge = EDGES[Math.floor(Math.random() * EDGES.length)];
            p.from = nextEdge[0];
            p.to = nextEdge[1];
            p.progress = 0;
            p.isAttack = Math.random() < 0.32;
            p.intercepted = p.isAttack && (p.to === 4 || p.from === 4);
            p.speed = 0.006 + Math.random() * 0.005;
          }

          const n1 = NODES[p.from];
          const n2 = NODES[p.to];
          const px = (n1.x + (n2.x - n1.x) * p.progress) * width;
          const py = (n1.y + (n2.y - n1.y) * p.progress) * height;

          const color = p.isAttack ? '#F43F5E' : '#22D3EE';
          const glow = p.isAttack ? 'rgba(244, 63, 94, 0.38)' : 'rgba(34, 211, 238, 0.35)';

          // Glow halo
          ctx.beginPath();
          ctx.arc(px, py, p.isAttack ? 8 : 6, 0, Math.PI * 2);
          ctx.fillStyle = glow;
          ctx.fill();

          // Core packet dot
          ctx.beginPath();
          ctx.arc(px, py, p.isAttack ? 3.5 : 2.8, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
        }
      }

      // Draw nodes
      for (const node of NODES) {
        const nx = node.x * width;
        const ny = node.y * height;
        const isShield = node.role === 'shield';

        if (isShield) {
          const pulseRadius = prefersReduced ? 22 : 20 + Math.sin(tick * 0.04) * 3;
          ctx.beginPath();
          ctx.arc(nx, ny, pulseRadius, 0, Math.PI * 2);
          ctx.fillStyle = isDark ? 'rgba(34, 211, 238, 0.14)' : 'rgba(14, 165, 233, 0.12)';
          ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(nx, ny, isShield ? 11 : 6.5, 0, Math.PI * 2);
        ctx.fillStyle = isShield
          ? '#22D3EE'
          : isDark
            ? '#0F1626'
            : '#FFFFFF';
        ctx.fill();

        ctx.lineWidth = isShield ? 2.5 : 1.75;
        ctx.strokeStyle = isShield
          ? '#3B82F6'
          : isDark
            ? '#38BDF8'
            : '#0284C7';
        ctx.stroke();

        ctx.font = '500 11px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = isDark ? '#CBD5E1' : '#334155';
        ctx.fillText(node.label, nx, ny + (isShield ? 26 : 20));
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();

    return () => {
      observer.disconnect();
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [theme]);

  return (
    <div className="relative h-full min-h-[340px] w-full overflow-hidden rounded-2xl border border-slate-200 bg-white/80 dark:border-[#1E2A44] dark:bg-[#0F1626]/90">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(circle at 56% 52%, rgba(34, 211, 238, 0.14), transparent 58%)',
        }}
        aria-hidden="true"
      />
      <canvas
        ref={canvasRef}
        className="relative z-10 h-full w-full block"
        aria-label="Interactive network traffic topology showing normal and malicious flow pulses intercepted by SentinelAI"
      />
      <div className="absolute bottom-3 left-4 right-4 z-20 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
        <span className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-cyan-400" aria-hidden="true" />
            Benign flow
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-rose-500" aria-hidden="true" />
            Threat pulse
          </span>
        </span>
        <span>UNSW-NB15 Feature Telemetry</span>
      </div>
    </div>
  );
}
