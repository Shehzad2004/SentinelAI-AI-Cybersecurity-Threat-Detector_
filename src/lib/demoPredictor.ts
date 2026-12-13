import type { FlowRecord, Prediction, SeverityLevel } from '@/src/types/sentinel';

function clampProb(val: number): number {
  return Number(Math.min(0.9994, Math.max(0.0012, val)).toFixed(4));
}

/**
 * Deterministic, realistic local predictor used ONLY when the Flask API is offline
 * so portfolio visitors can explore every feature in Demo Mode.
 */
export function generateDemoPrediction(flow: FlowRecord, rowNumber: number): Prediction {
  const proto = (flow.proto || '').toLowerCase();
  const service = (flow.service || '').toLowerCase();
  const state = (flow.state || '').toLowerCase();

  // Check for high-rate DoS flood patterns
  if (
    flow.rate > 40000 ||
    (flow.spkts >= 20 && flow.dpkts === 0 && flow.rate > 5000) ||
    (flow.sttl >= 240 && flow.dttl === 0 && flow.ct_srv_src >= 15 && flow.sbytes > 2000)
  ) {
    const prob = clampProb(0.91 + Math.min(0.085, (flow.rate % 1000) / 12000));
    return {
      row: rowNumber,
      attack_probability: prob,
      is_attack: true,
      attack_type: 'DoS',
      severity: prob >= 0.96 ? 'Critical' : 'High',
    };
  }

  // Check for Reconnaissance / port scanning patterns
  if (
    (flow.ct_src_dport_ltm >= 8 && flow.dur < 0.05 && flow.dbytes <= 120) ||
    (state === 'int' && flow.ct_dst_ltm >= 8 && flow.sbytes < 300) ||
    (flow.ct_dst_sport_ltm >= 10 && flow.spkts <= 4)
  ) {
    const prob = clampProb(0.82 + Math.min(0.11, flow.ct_src_dport_ltm * 0.008));
    return {
      row: rowNumber,
      attack_probability: prob,
      is_attack: true,
      attack_type: 'Reconnaissance',
      severity: 'Medium',
    };
  }

  // Check for Backdoor / C2 persistence patterns
  if (
    (flow.sttl >= 250 && flow.dur > 1.5 && flow.dbytes > 0 && flow.smean < 100 && flow.ct_state_ttl >= 2) ||
    (service === 'ssh' && flow.ct_state_ttl >= 3 && flow.sttl >= 240)
  ) {
    const prob = clampProb(0.954 + (flow.dur % 0.04));
    return {
      row: rowNumber,
      attack_probability: prob,
      is_attack: true,
      attack_type: 'Backdoor',
      severity: 'Critical',
    };
  }

  // Check for Shellcode / small payload high-TTL exploits
  if (
    flow.sttl >= 250 &&
    flow.sbytes > 180 &&
    flow.sbytes < 900 &&
    flow.spkts <= 6 &&
    flow.dttl === 252
  ) {
    const prob = clampProb(0.962 + (flow.sbytes % 30) / 1000);
    return {
      row: rowNumber,
      attack_probability: prob,
      is_attack: true,
      attack_type: 'Shellcode',
      severity: 'Critical',
    };
  }

  // Check for Worms (rapid multi-destination spread)
  if (flow.ct_dst_ltm >= 12 && flow.ct_srv_dst >= 12 && flow.sbytes >= 1200 && flow.sttl >= 200) {
    const prob = clampProb(0.968 + (flow.ct_dst_ltm % 25) / 1000);
    return {
      row: rowNumber,
      attack_probability: prob,
      is_attack: true,
      attack_type: 'Worms',
      severity: 'Critical',
    };
  }

  // Check for Exploits (malformed HTTP / FTP / SMTP / large response anomalies with elevated TTL)
  if (
    (flow.sttl >= 200 && (service === 'http' || service === 'ftp' || service === 'smtp' || flow.ct_flw_http_mthd >= 2)) ||
    (flow.sttl >= 200 && flow.sbytes >= 1500 && flow.dttl >= 200) ||
    (flow.is_ftp_login > 0 && flow.ct_ftp_cmd >= 2 && flow.sttl >= 120)
  ) {
    const prob = clampProb(0.89 + Math.min(0.10, flow.sbytes / 60000));
    return {
      row: rowNumber,
      attack_probability: prob,
      is_attack: true,
      attack_type: 'Exploits',
      severity: prob >= 0.95 ? 'Critical' : 'High',
    };
  }

  // Check for Fuzzers (high jitter or loss with elevated sttl)
  if (flow.sttl >= 180 && (flow.sloss >= 4 || flow.sjit > 1500 || state === 'rst')) {
    const prob = clampProb(0.79 + Math.min(0.14, flow.sloss * 0.02));
    return {
      row: rowNumber,
      attack_probability: prob,
      is_attack: true,
      attack_type: 'Fuzzers',
      severity: 'Medium',
    };
  }

  // Check for Generic (DNS / UDP high ct_srv_dst)
  if (proto === 'udp' && service === 'dns' && flow.ct_srv_dst >= 8 && flow.sttl >= 180) {
    const prob = clampProb(0.86 + Math.min(0.09, flow.ct_srv_dst * 0.005));
    return {
      row: rowNumber,
      attack_probability: prob,
      is_attack: true,
      attack_type: 'Generic',
      severity: 'Medium',
    };
  }

  // Check for Analysis (low-volume inspection probes)
  if (flow.sttl >= 240 && flow.spkts <= 4 && flow.dpkts <= 2 && flow.ct_state_ttl >= 2) {
    const prob = clampProb(0.67 + (flow.spkts % 10) * 0.015);
    return {
      row: rowNumber,
      attack_probability: prob,
      is_attack: true,
      attack_type: 'Analysis',
      severity: 'Low',
    };
  }

  // Otherwise normal / benign traffic
  const benignRisk =
    (flow.sttl > 128 ? 0.14 : 0.03) +
    (flow.sloss > 2 ? 0.05 : 0.01) +
    ((rowNumber % 17) * 0.006);
  const severity: SeverityLevel = 'None';
  return {
    row: rowNumber,
    attack_probability: clampProb(benignRisk),
    is_attack: false,
    attack_type: 'Normal',
    severity,
  };
}

export function generateDemoBatch(flows: FlowRecord[], startRow = 1): Prediction[] {
  return flows.map((flow, index) => generateDemoPrediction(flow, startRow + index));
}
