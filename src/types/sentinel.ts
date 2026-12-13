export const STRING_FLOW_COLUMNS = ['proto', 'service', 'state'] as const;

export const NUMERIC_FLOW_COLUMNS = [
  'dur',
  'spkts',
  'dpkts',
  'sbytes',
  'dbytes',
  'rate',
  'sttl',
  'dttl',
  'sload',
  'dload',
  'sloss',
  'dloss',
  'sinpkt',
  'dinpkt',
  'sjit',
  'djit',
  'swin',
  'stcpb',
  'dtcpb',
  'dwin',
  'tcprtt',
  'synack',
  'ackdat',
  'smean',
  'dmean',
  'trans_depth',
  'response_body_len',
  'ct_srv_src',
  'ct_state_ttl',
  'ct_dst_ltm',
  'ct_src_dport_ltm',
  'ct_dst_sport_ltm',
  'ct_dst_src_ltm',
  'is_ftp_login',
  'ct_ftp_cmd',
  'ct_flw_http_mthd',
  'ct_src_ltm',
  'ct_srv_dst',
  'is_sm_ips_ports',
] as const;

export const REQUIRED_FLOW_COLUMNS = [
  'dur',
  'proto',
  'service',
  'state',
  'spkts',
  'dpkts',
  'sbytes',
  'dbytes',
  'rate',
  'sttl',
  'dttl',
  'sload',
  'dload',
  'sloss',
  'dloss',
  'sinpkt',
  'dinpkt',
  'sjit',
  'djit',
  'swin',
  'stcpb',
  'dtcpb',
  'dwin',
  'tcprtt',
  'synack',
  'ackdat',
  'smean',
  'dmean',
  'trans_depth',
  'response_body_len',
  'ct_srv_src',
  'ct_state_ttl',
  'ct_dst_ltm',
  'ct_src_dport_ltm',
  'ct_dst_sport_ltm',
  'ct_dst_src_ltm',
  'is_ftp_login',
  'ct_ftp_cmd',
  'ct_flw_http_mthd',
  'ct_src_ltm',
  'ct_srv_dst',
  'is_sm_ips_ports',
] as const;

export interface FlowRecord {
  dur: number;
  proto: string;
  service: string;
  state: string;
  spkts: number;
  dpkts: number;
  sbytes: number;
  dbytes: number;
  rate: number;
  sttl: number;
  dttl: number;
  sload: number;
  dload: number;
  sloss: number;
  dloss: number;
  sinpkt: number;
  dinpkt: number;
  sjit: number;
  djit: number;
  swin: number;
  stcpb: number;
  dtcpb: number;
  dwin: number;
  tcprtt: number;
  synack: number;
  ackdat: number;
  smean: number;
  dmean: number;
  trans_depth: number;
  response_body_len: number;
  ct_srv_src: number;
  ct_state_ttl: number;
  ct_dst_ltm: number;
  ct_src_dport_ltm: number;
  ct_dst_sport_ltm: number;
  ct_dst_src_ltm: number;
  is_ftp_login: number;
  ct_ftp_cmd: number;
  ct_flw_http_mthd: number;
  ct_src_ltm: number;
  ct_srv_dst: number;
  is_sm_ips_ports: number;
}

export type SeverityLevel = 'Critical' | 'High' | 'Medium' | 'Low' | 'None';

export type AttackCategory =
  | 'Normal'
  | 'Exploits'
  | 'DoS'
  | 'Reconnaissance'
  | 'Generic'
  | 'Fuzzers'
  | 'Backdoor'
  | 'Shellcode'
  | 'Worms'
  | 'Analysis'
  | string;

export interface Prediction {
  row: number;
  attack_probability: number;
  is_attack: boolean;
  attack_type: AttackCategory;
  severity: SeverityLevel;
}

export interface AnalyzedFlow extends Prediction {
  flow: FlowRecord;
}

export interface ScanSession {
  id: string;
  fileName: string;
  scannedAt: string;
  isDemo: boolean;
  totalFlows: number;
  results: AnalyzedFlow[];
}

export interface AttackTypeMetadata {
  name: AttackCategory;
  defaultSeverity: SeverityLevel;
  summary: string;
  technicalDetail: string;
  recommendedAction: string;
}
