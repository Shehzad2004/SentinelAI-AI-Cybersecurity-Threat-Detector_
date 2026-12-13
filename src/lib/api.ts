import {
  NUMERIC_FLOW_COLUMNS,
  REQUIRED_FLOW_COLUMNS,
  STRING_FLOW_COLUMNS,
  type FlowRecord,
  type Prediction,
} from '@/src/types/sentinel';
import { generateDemoBatch } from '@/src/lib/demoPredictor';

export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(
  /\/+$/,
  ''
);

export const BATCH_SIZE = 1000;

export class ApiValidationError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = 'ApiValidationError';
    this.status = status;
  }
}

export class ApiOfflineError extends Error {
  constructor(message = 'Model API is unreachable') {
    super(message);
    this.name = 'ApiOfflineError';
  }
}

/**
 * Normalizes a parsed CSV row or form input into the exact 42-key FlowRecord
 * expected by the backend (stripping id, label, attack_cat, etc.).
 */
export function sanitizeFlowRecord(raw: Record<string, unknown>): FlowRecord {
  const clean: Record<string, string | number> = {};

  for (const key of STRING_FLOW_COLUMNS) {
    const val = raw[key];
    clean[key] = val === undefined || val === null || val === '' ? '-' : String(val).trim();
  }

  for (const key of NUMERIC_FLOW_COLUMNS) {
    const val = raw[key];
    const num = typeof val === 'number' ? val : Number(val);
    clean[key] = Number.isFinite(num) ? num : 0;
  }

  return clean as unknown as FlowRecord;
}

/**
 * Validates that all 42 required UNSW-NB15 columns exist in the uploaded CSV headers.
 */
export function findMissingColumns(headers: string[]): string[] {
  const normalized = new Set(headers.map((h) => h.trim()));
  return REQUIRED_FLOW_COLUMNS.filter((col) => !normalized.has(col));
}

/**
 * Pings the model backend to determine whether live ML inference is online.
 */
export async function checkApiHealth(signal?: AbortSignal): Promise<boolean> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);

  if (signal) {
    signal.addEventListener('abort', () => controller.abort());
  }

  try {
    const response = await fetch(`${API_BASE_URL}/api/health`, {
      method: 'GET',
      signal: controller.signal,
    });
    clearTimeout(timeout);
    if (!response.ok) return false;
    const contentType = response.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) return false;
    const data = (await response.json()) as { ok?: boolean };
    return Boolean(data?.ok);
  } catch {
    clearTimeout(timeout);
    return false;
  }
}

export interface BackendMetrics {
  binary: {
    accuracy: number;
    f1: number;
    confusion_matrix: [[number, number], [number, number]];
  };
  multiclass: {
    accuracy: number;
    macro_f1: number;
  };
}

export async function fetchModelMetrics(): Promise<BackendMetrics> {
  const response = await fetch(`${API_BASE_URL}/api/metrics`);
  if (!response.ok) {
    throw new Error('Failed to load model metrics');
  }
  return (await response.json()) as BackendMetrics;
}

/**
 * Sends a single batch of sanitized flows to POST {VITE_API_URL}/api/predict.
 */
async function predictBatch(flows: FlowRecord[]): Promise<Prediction[]> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/api/predict`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(flows),
    });
  } catch {
    throw new ApiOfflineError(
      `Unable to reach Flask backend at ${API_BASE_URL}. Switch to Demo Mode or start the backend server.`
    );
  }

  if (response.status === 400) {
    let errorMessage = 'Invalid request payload (400 Bad Request)';
    try {
      const payload = (await response.json()) as { error?: string };
      if (payload?.error) {
        errorMessage = payload.error;
      }
    } catch {
      // ignore json parse error
    }
    throw new ApiValidationError(errorMessage, 400);
  }

  if (!response.ok) {
    throw new Error(`Prediction request failed with status ${response.status}`);
  }

  const data = (await response.json()) as Prediction[];
  return data;
}

export interface PredictOptions {
  useDemoMode?: boolean;
  onBatchProgress?: (completedFlows: number, totalFlows: number, batchIndex: number, totalBatches: number) => void;
}

export interface PredictResponse {
  predictions: Prediction[];
  isDemo: boolean;
}

/**
 * Predicts threats across any number of flows in batches of 1,000.
 * If useDemoMode is true, runs local deterministic predictions without failing.
 */
export async function predictFlows(
  rawFlows: Record<string, unknown>[],
  options: PredictOptions = {}
): Promise<PredictResponse> {
  const sanitized = rawFlows.map(sanitizeFlowRecord);
  const total = sanitized.length;
  const totalBatches = Math.max(1, Math.ceil(total / BATCH_SIZE));
  const allPredictions: Prediction[] = [];

  if (options.useDemoMode) {
    for (let i = 0; i < totalBatches; i++) {
      const start = i * BATCH_SIZE;
      const chunk = sanitized.slice(start, start + BATCH_SIZE);
      // Small delay so progress stepper animates smoothly
      await new Promise((r) => setTimeout(r, 180));
      const preds = generateDemoBatch(chunk, start + 1);
      allPredictions.push(...preds);
      options.onBatchProgress?.(Math.min(total, start + chunk.length), total, i + 1, totalBatches);
    }
    return { predictions: allPredictions, isDemo: true };
  }

  for (let i = 0; i < totalBatches; i++) {
    const start = i * BATCH_SIZE;
    const chunk = sanitized.slice(start, start + BATCH_SIZE);
    const preds = await predictBatch(chunk);
    // Ensure row numbers remain globally consistent across batches
    const normalized = preds.map((p, idx) => ({
      ...p,
      row: start + idx + 1,
    }));
    allPredictions.push(...normalized);
    options.onBatchProgress?.(Math.min(total, start + chunk.length), total, i + 1, totalBatches);
  }

  return { predictions: allPredictions, isDemo: false };
}
