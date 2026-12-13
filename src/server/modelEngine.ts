import fs from 'node:fs';
import path from 'node:path';

interface CompactTree {
  // [value, feature_idx, num_threshold, missing_go_to_left, left, right, is_leaf, is_categorical, bitset_idx]
  n: [number, number, number, number, number, number, number, number, number][];
  b: number[][];
}

interface SubModel {
  classes: (string | number)[];
  baseline: number[];
  categories: string[][];
  iterations: CompactTree[][];
}

interface TrainedModelBundle {
  features: string[];
  cat_cols: string[];
  num_cols: string[];
  transformed_cols: string[];
  binary: SubModel;
  multi: SubModel;
}

export interface ModelMetrics {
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

export interface PredictionResult {
  row: number;
  attack_probability: number;
  is_attack: boolean;
  attack_type: string;
  severity: 'Critical' | 'High' | 'Medium' | 'Low' | 'None';
}

const SEVERITY_MAP: Record<string, PredictionResult['severity']> = {
  Worms: 'Critical',
  Backdoor: 'Critical',
  Shellcode: 'Critical',
  Exploits: 'High',
  DoS: 'High',
  Generic: 'Medium',
  Reconnaissance: 'Medium',
  Fuzzers: 'Low',
  Analysis: 'Low',
};

const MODELS_DIR = path.resolve(process.cwd(), 'models');
const MODEL_PATH = path.resolve(MODELS_DIR, 'threat_detector_model.json');
const METRICS_PATH = path.resolve(MODELS_DIR, 'metrics.json');

let cachedBundle: TrainedModelBundle | null = null;
let cachedCatMaps: Map<string, number>[] | null = null;
let cachedMetrics: ModelMetrics | null = null;

function ensureLoaded(): { bundle: TrainedModelBundle; catMaps: Map<string, number>[] } {
  if (!cachedBundle || !cachedCatMaps) {
    const raw = fs.readFileSync(MODEL_PATH, 'utf-8');
    const parsed = JSON.parse(raw) as TrainedModelBundle;
    cachedBundle = parsed;
    cachedCatMaps = parsed.binary.categories.map((cats) => {
      const m = new Map<string, number>();
      cats.forEach((val, idx) => m.set(val, idx));
      return m;
    });
  }
  return { bundle: cachedBundle, catMaps: cachedCatMaps };
}

export function getModelMetrics(): ModelMetrics {
  if (!cachedMetrics) {
    const raw = fs.readFileSync(METRICS_PATH, 'utf-8');
    cachedMetrics = JSON.parse(raw) as ModelMetrics;
  }
  return cachedMetrics;
}

export function getModelInfo() {
  const { bundle } = ensureLoaded();
  return {
    featuresCount: bundle.features.length,
    categoricalFeatures: bundle.cat_cols,
    binaryTrees: bundle.binary.iterations.length,
    multiclassTrees: bundle.multi.iterations.length * bundle.multi.classes.length,
    attackClasses: bundle.multi.classes,
  };
}

function encodeRecord(
  record: Record<string, unknown>,
  bundle: TrainedModelBundle,
  catMaps: Map<string, number>[]
): Float64Array {
  const vec = new Float64Array(bundle.cat_cols.length + bundle.num_cols.length);
  let offset = 0;

  for (let i = 0; i < bundle.cat_cols.length; i++) {
    const col = bundle.cat_cols[i];
    const rawVal = record[col];
    const key = rawVal === undefined || rawVal === null ? '' : String(rawVal);
    const encoded = catMaps[i].get(key);
    vec[offset++] = encoded === undefined ? -1 : encoded;
  }

  for (let i = 0; i < bundle.num_cols.length; i++) {
    const col = bundle.num_cols[i];
    const rawVal = record[col];
    if (rawVal === undefined || rawVal === null || rawVal === '') {
      vec[offset++] = Number.NaN;
    } else {
      const num = typeof rawVal === 'number' ? rawVal : Number(rawVal);
      vec[offset++] = Number.isFinite(num) ? num : Number.NaN;
    }
  }

  return vec;
}

function evalTree(tree: CompactTree, vec: Float64Array): number {
  const nodes = tree.n;
  const bitsets = tree.b;
  let idx = 0;

  while (true) {
    const node = nodes[idx];
    // [value, feature_idx, num_threshold, missing_go_to_left, left, right, is_leaf, is_categorical, bitset_idx]
    if (node[6] === 1) {
      return node[0];
    }

    const fval = vec[node[1]];
    if (Number.isNaN(fval)) {
      idx = node[3] === 1 ? node[4] : node[5];
    } else if (node[7] === 1) {
      const ival = Math.trunc(fval);
      if (ival < 0 || ival >= 255) {
        idx = node[3] === 1 ? node[4] : node[5];
      } else {
        const word = bitsets[node[8]][ival >> 5] ?? 0;
        const goLeft = ((word >>> (ival & 31)) & 1) === 1;
        idx = goLeft ? node[4] : node[5];
      }
    } else {
      idx = fval <= node[2] ? node[4] : node[5];
    }
  }
}

function predictRawScores(sub: SubModel, vec: Float64Array): number[] {
  const scores = sub.baseline.slice();
  const iterations = sub.iterations;
  for (let i = 0; i < iterations.length; i++) {
    const trees = iterations[i];
    for (let k = 0; k < trees.length; k++) {
      scores[k] += evalTree(trees[k], vec);
    }
  }
  return scores;
}

export class MissingColumnsError extends Error {
  constructor(missing: string[]) {
    const preview = missing.slice(0, 8).join(', ');
    const suffix = missing.length > 8 ? '...' : '';
    super(`Missing columns: ${preview}${suffix}`);
    this.name = 'MissingColumnsError';
  }
}

export function predictWithTrainedModel(
  records: Record<string, unknown>[]
): PredictionResult[] {
  if (!Array.isArray(records) || records.length === 0) {
    return [];
  }

  const { bundle, catMaps } = ensureLoaded();
  const firstRowKeys = new Set<string>();
  for (const row of records) {
    if (row && typeof row === 'object') {
      for (const k of Object.keys(row)) {
        firstRowKeys.add(k);
      }
      break;
    }
  }

  const missing = bundle.features.filter((col) => !firstRowKeys.has(col));
  if (missing.length > 0) {
    throw new MissingColumnsError(missing);
  }

  // Also ensure every subsequent row isn't missing required columns if heterogeneous objects were sent
  for (let r = 1; r < records.length; r++) {
    const row = records[r];
    if (!row || typeof row !== 'object') {
      throw new MissingColumnsError(bundle.features);
    }
  }

  const results: PredictionResult[] = new Array(records.length);

  for (let i = 0; i < records.length; i++) {
    const vec = encodeRecord(records[i], bundle, catMaps);
    const binRaw = predictRawScores(bundle.binary, vec)[0];
    const prob = 1 / (1 + Math.exp(-binRaw));
    const roundedProb = Math.round(prob * 10000) / 10000;
    const isAttack = prob >= 0.5;

    let attackType = 'Normal';
    if (isAttack) {
      const multiScores = predictRawScores(bundle.multi, vec);
      let bestIdx = 0;
      let bestScore = multiScores[0];
      for (let k = 1; k < multiScores.length; k++) {
        if (multiScores[k] > bestScore) {
          bestScore = multiScores[k];
          bestIdx = k;
        }
      }
      const predictedCat = String(bundle.multi.classes[bestIdx]);
      attackType = predictedCat === 'Normal' ? 'Unknown' : predictedCat;
    }

    const severity: PredictionResult['severity'] = isAttack
      ? (SEVERITY_MAP[attackType] ?? 'Medium')
      : 'None';

    results[i] = {
      row: i + 1,
      attack_probability: roundedProb,
      is_attack: isAttack,
      attack_type: attackType,
      severity,
    };
  }

  return results;
}
