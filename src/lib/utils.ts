import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type {
  AnalyzedFlow,
  AttackTypeMetadata,
  FlowRecord,
  SeverityLevel,
} from '@/src/types/sentinel';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(value);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const val = bytes / Math.pow(1024, index);
  return `${val.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0.000s';
  if (seconds < 0.001) return `${(seconds * 1_000_000).toFixed(0)} µs`;
  if (seconds < 1) return `${(seconds * 1_000).toFixed(1)} ms`;
  return `${seconds.toFixed(3)} s`;
}

export const SEVERITY_ORDER: Record<SeverityLevel, number> = {
  Critical: 5,
  High: 4,
  Medium: 3,
  Low: 2,
  None: 1,
};

export const SEVERITY_COLORS: Record<SeverityLevel, string> = {
  Critical: '#F43F5E',
  High: '#F97316',
  Medium: '#F59E0B',
  Low: '#38BDF8',
  None: '#22C55E',
};

export const ATTACK_CATALOG: Record<string, AttackTypeMetadata> = {
  Exploits: {
    name: 'Exploits',
    defaultSeverity: 'High',
    summary: 'Targets known software or protocol vulnerabilities to gain unauthorized access.',
    technicalDetail:
      'Exploit flows typically exhibit malformed application payloads, irregular TCP window dynamics, or unexpected service-specific byte ratios aimed at triggering memory corruption or command execution.',
    recommendedAction:
      'Isolate target host, inspect application logs for crash/execution traces, and apply vendor security patches immediately.',
  },
  DoS: {
    name: 'DoS',
    defaultSeverity: 'High',
    summary: 'Floods hosts or services with excessive requests to exhaust bandwidth or CPU.',
    technicalDetail:
      'Denial-of-Service traffic shows extreme packet rates, minimal inter-packet intervals, high connection counts to identical destination ports, and often asymmetric response bytes.',
    recommendedAction:
      'Apply rate limiting or upstream scrubbing at the edge firewall and block offending source IP ranges.',
  },
  Reconnaissance: {
    name: 'Reconnaissance',
    defaultSeverity: 'Medium',
    summary: 'Probes open ports, active services, and network topology prior to an attack.',
    technicalDetail:
      'Scanning behavior generates high connection-tracking counts across distinct destination ports (ct_src_dport_ltm) with short durations and RST/INT TCP states.',
    recommendedAction:
      'Review firewall deny logs, verify exposed ports on scanned subnets, and add the probing source to threat watchlists.',
  },
  Generic: {
    name: 'Generic',
    defaultSeverity: 'Medium',
    summary: 'Automated cryptographic or collision-based attacks against block ciphers.',
    technicalDetail:
      'Generic techniques target encryption primitives or standard protocol handshakes without relying on a specific software bug, often presenting elevated byte repetition.',
    recommendedAction:
      'Verify TLS/cipher suite configurations, enforce strong modern protocols, and inspect repeated connection attempts.',
  },
  Fuzzers: {
    name: 'Fuzzers',
    defaultSeverity: 'Low',
    summary: 'Sends randomized or malformed inputs to discover crashes and security bugs.',
    technicalDetail:
      'Fuzzing sessions display high payload variance across repeated connections to the same service with anomalous packet loss or abrupt connection resets.',
    recommendedAction:
      'Enable strict input validation / WAF rules in front of the targeted service and block automated fuzzing sources.',
  },
  Unknown: {
    name: 'Unknown',
    defaultSeverity: 'Medium',
    summary: 'Flagged as malicious by the binary detector without a single dominant attack family.',
    technicalDetail:
      'Flow behavior deviated significantly from benign baseline distributions while spanning characteristics across multiple attack categories.',
    recommendedAction:
      'Inspect endpoint telemetry, correlate with firewall logs, and escalate for manual packet capture review.',
  },
  Backdoor: {
    name: 'Backdoor',
    defaultSeverity: 'Critical',
    summary: 'Establishes covert persistent remote access bypassing normal authentication.',
    technicalDetail:
      'Backdoor communications often sustain unusual long-lived or periodic beacon flows on non-standard ports with asymmetric TTL and state values.',
    recommendedAction:
      'Quarantine the endpoint immediately, audit scheduled tasks/startup persistence, and rotate all host credentials.',
  },
  Shellcode: {
    name: 'Shellcode',
    defaultSeverity: 'Critical',
    summary: 'Injects compact machine-code payloads to spawn an interactive command shell.',
    technicalDetail:
      'Shellcode delivery triggers sudden outbound/inbound control flows with compact payload sizes and abnormal post-exploitation connection states.',
    recommendedAction:
      'Trigger immediate EDR memory capture on the target host, terminate suspicious child processes, and block C2 egress.',
  },
  Worms: {
    name: 'Worms',
    defaultSeverity: 'Critical',
    summary: 'Self-replicating malware spreading rapidly across networked hosts without user action.',
    technicalDetail:
      'Worm activity exhibits rapid lateral propagation across internal subnets (high ct_dst_ltm and ct_srv_dst) over SMB, HTTP, or custom RPC ports.',
    recommendedAction:
      'Segment affected VLANs immediately to halt lateral movement, quarantine infected hosts, and initiate incident response.',
  },
  Analysis: {
    name: 'Analysis',
    defaultSeverity: 'Low',
    summary: 'Passive or active traffic inspection, port sweeps, and web finger-printing.',
    technicalDetail:
      'Analysis flows include banner grabbing, HTTP method probing, and low-volume network enumeration that precedes targeted exploitation.',
    recommendedAction:
      'Log source indicators, suppress noisy service banners, and correlate with subsequent reconnaissance or exploit alerts.',
  },
  Normal: {
    name: 'Normal',
    defaultSeverity: 'None',
    summary: 'Benign network communication matching expected baseline protocol behavior.',
    technicalDetail:
      'Flow duration, packet symmetry, TTL values, and connection-tracking metrics remain within normal operational thresholds.',
    recommendedAction: 'No intervention required. Continue standard passive flow telemetry.',
  },
};

export function getAttackMeta(attackType: string): AttackTypeMetadata {
  return (
    ATTACK_CATALOG[attackType] ?? {
      name: attackType,
      defaultSeverity: 'Medium',
      summary: 'Anomalous network behavior flagged by the UNSW-NB15 intrusion detection model.',
      technicalDetail:
        'Statistical flow features deviated significantly from benign baseline traffic distributions.',
      recommendedAction:
        'Inspect source and destination endpoints, review firewall logs, and validate host integrity.',
    }
  );
}

export function getThreatLevel(threatRatePercent: number): {
  label: 'Low' | 'Elevated' | 'High' | 'Severe';
  color: string;
  description: string;
} {
  if (threatRatePercent >= 35) {
    return {
      label: 'Severe',
      color: '#F43F5E',
      description: 'Active multi-vector intrusion activity detected across scanned flows.',
    };
  }
  if (threatRatePercent >= 15) {
    return {
      label: 'High',
      color: '#F97316',
      description: 'Significant malicious traffic volume requiring immediate analyst triage.',
    };
  }
  if (threatRatePercent >= 5) {
    return {
      label: 'Elevated',
      color: '#F59E0B',
      description: 'Above-baseline suspicious probing or targeted exploit attempts observed.',
    };
  }
  return {
    label: 'Low',
    color: '#22C55E',
    description: 'Traffic posture is largely nominal with minimal anomalous activity.',
  };
}

export function computeDashboardStats(results: AnalyzedFlow[]) {
  const totalFlows = results.length;
  const threats = results.filter((r) => r.is_attack);
  const threatsDetected = threats.length;
  const threatRate = totalFlows > 0 ? (threatsDetected / totalFlows) * 100 : 0;
  const criticalAlerts = results.filter((r) => r.severity === 'Critical').length;

  const attackTypeMap = new Map<string, number>();
  const severityMap = new Map<SeverityLevel, number>([
    ['Critical', 0],
    ['High', 0],
    ['Medium', 0],
    ['Low', 0],
    ['None', 0],
  ]);
  const protoMap = new Map<string, { proto: string; normal: number; attack: number; total: number }>();

  const histogramBins = [
    { range: '0-20%', count: 0 },
    { range: '20-40%', count: 0 },
    { range: '40-60%', count: 0 },
    { range: '60-80%', count: 0 },
    { range: '80-100%', count: 0 },
  ];

  for (const item of results) {
    if (item.is_attack) {
      const label = item.attack_type || 'Generic';
      attackTypeMap.set(label, (attackTypeMap.get(label) || 0) + 1);
    }

    severityMap.set(item.severity, (severityMap.get(item.severity) || 0) + 1);

    const protoKey = (item.flow.proto || 'unknown').toUpperCase();
    const existingProto = protoMap.get(protoKey) || {
      proto: protoKey,
      normal: 0,
      attack: 0,
      total: 0,
    };
    if (item.is_attack) {
      existingProto.attack += 1;
    } else {
      existingProto.normal += 1;
    }
    existingProto.total += 1;
    protoMap.set(protoKey, existingProto);

    const pct = Math.min(99.999, Math.max(0, item.attack_probability * 100));
    const binIdx = Math.min(4, Math.floor(pct / 20));
    histogramBins[binIdx].count += 1;
  }

  const attacksByType = Array.from(attackTypeMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const severityBreakdown = (['Critical', 'High', 'Medium', 'Low', 'None'] as SeverityLevel[])
    .map((severity) => ({
      name: severity === 'None' ? 'Safe' : severity,
      severity,
      value: severityMap.get(severity) || 0,
      color: SEVERITY_COLORS[severity],
    }))
    .filter((entry) => entry.value > 0);

  const protocolBreakdown = Array.from(protoMap.values())
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);

  return {
    totalFlows,
    threatsDetected,
    threatRate,
    criticalAlerts,
    attacksByType,
    severityBreakdown,
    histogramBins,
    protocolBreakdown,
  };
}

export const DEFAULT_FLOW_RECORD: FlowRecord = {
  dur: 0.042,
  proto: 'tcp',
  service: 'http',
  state: 'FIN',
  spkts: 10,
  dpkts: 8,
  sbytes: 820,
  dbytes: 1640,
  rate: 428.57,
  sttl: 31,
  dttl: 29,
  sload: 156190,
  dload: 312380,
  sloss: 2,
  dloss: 1,
  sinpkt: 4.5,
  dinpkt: 5.1,
  sjit: 12.4,
  djit: 8.7,
  swin: 255,
  stcpb: 1420581204,
  dtcpb: 2910481920,
  dwin: 255,
  tcprtt: 0.008,
  synack: 0.004,
  ackdat: 0.004,
  smean: 82,
  dmean: 205,
  trans_depth: 1,
  response_body_len: 640,
  ct_srv_src: 2,
  ct_state_ttl: 0,
  ct_dst_ltm: 2,
  ct_src_dport_ltm: 1,
  ct_dst_sport_ltm: 1,
  ct_dst_src_ltm: 2,
  is_ftp_login: 0,
  ct_ftp_cmd: 0,
  ct_flw_http_mthd: 1,
  ct_src_ltm: 2,
  ct_srv_dst: 2,
  is_sm_ips_ports: 0,
};
