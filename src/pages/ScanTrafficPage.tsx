import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Papa from 'papaparse';
import { toast } from 'sonner';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileCheck2,
  Loader2,
  Sparkles,
  WifiOff,
} from 'lucide-react';
import { AppShell } from '@/src/components/AppShell';
import { UploadZone } from '@/src/components/UploadZone';
import { Button } from '@/src/components/ui/button';
import { useScan } from '@/src/context/ScanContext';
import {
  ApiOfflineError,
  ApiValidationError,
  BATCH_SIZE,
  findMissingColumns,
  predictFlows,
  sanitizeFlowRecord,
} from '@/src/lib/api';
import { cn, formatNumber } from '@/src/lib/utils';
import type { AnalyzedFlow } from '@/src/types/sentinel';

type ScanStage = 'idle' | 'parsing' | 'analyzing' | 'classifying' | 'done';

const STAGES: { key: Exclude<ScanStage, 'idle'>; label: string }[] = [
  { key: 'parsing', label: 'Parsing' },
  { key: 'analyzing', label: 'Analyzing' },
  { key: 'classifying', label: 'Classifying' },
  { key: 'done', label: 'Done' },
];

const PREVIEW_COLUMNS = [
  'proto',
  'service',
  'state',
  'dur',
  'spkts',
  'dpkts',
  'sbytes',
  'dbytes',
  'rate',
  'sttl',
  'dttl',
];

export default function ScanTrafficPage() {
  const navigate = useNavigate();
  const { apiOnline, setScanSession } = useScan();

  const [selectedFile, setSelectedFile] = useState<{ name: string; size: number } | null>(null);
  const [rawRows, setRawRows] = useState<Record<string, unknown>[]>([]);
  const [missingColumns, setMissingColumns] = useState<string[]>([]);
  const [extraColumns, setExtraColumns] = useState<string[]>([]);
  const [apiError, setApiError] = useState<string | null>(null);

  const [stage, setStage] = useState<ScanStage>('idle');
  const [batchProgress, setBatchProgress] = useState({
    completed: 0,
    total: 0,
    batchIndex: 0,
    totalBatches: 0,
  });

  const processCsvText = (csvText: string, fileName: string, fileSize: number) => {
    setStage('parsing');
    setApiError(null);
    setMissingColumns([]);
    setExtraColumns([]);

    Papa.parse<Record<string, unknown>>(csvText, {
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => {
        const headers = results.meta.fields ?? [];
        const missing = findMissingColumns(headers);
        const extras = headers.filter((h) => ['id', 'label', 'attack_cat'].includes(h.trim()));

        setSelectedFile({ name: fileName, size: fileSize });
        setMissingColumns(missing);
        setExtraColumns(extras);
        setRawRows(results.data);
        setStage('idle');

        if (missing.length > 0) {
          toast.error(`Missing ${missing.length} required columns`);
        } else if (results.data.length === 0) {
          toast.error('CSV file contains headers but no data rows');
        } else {
          toast.success(`Loaded ${formatNumber(results.data.length)} flows from ${fileName}`);
        }
      },
      error: (err: Error) => {
        setStage('idle');
        toast.error(`Failed to parse CSV: ${err.message}`);
      },
    });
  };

  const handleFileSelected = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = typeof e.target?.result === 'string' ? e.target.result : '';
      processCsvText(text, file.name, file.size);
    };
    reader.onerror = () => {
      toast.error('Unable to read selected file');
    };
    reader.readAsText(file);
  };

  const handleLoadSample = async () => {
    setStage('parsing');
    setApiError(null);
    try {
      const response = await fetch('/sample_traffic.csv');
      if (!response.ok) throw new Error('Could not load /sample_traffic.csv');
      const text = await response.text();
      processCsvText(text, 'sample_traffic.csv', new Blob([text]).size);
    } catch (err) {
      setStage('idle');
      toast.error(err instanceof Error ? err.message : 'Failed to load sample CSV');
    }
  };

  const handleClear = () => {
    setSelectedFile(null);
    setRawRows([]);
    setMissingColumns([]);
    setExtraColumns([]);
    setApiError(null);
    setStage('idle');
  };

  const runScan = async (forceDemoMode: boolean) => {
    if (rawRows.length === 0 || missingColumns.length > 0) return;

    setApiError(null);
    setStage('analyzing');
    const totalBatches = Math.max(1, Math.ceil(rawRows.length / BATCH_SIZE));
    setBatchProgress({
      completed: 0,
      total: rawRows.length,
      batchIndex: 0,
      totalBatches,
    });

    try {
      await new Promise((r) => setTimeout(r, 220));
      setStage('classifying');

      const { predictions, isDemo } = await predictFlows(rawRows, {
        useDemoMode: forceDemoMode,
        onBatchProgress: (completed, total, batchIndex, batches) => {
          setBatchProgress({ completed, total, batchIndex, totalBatches: batches });
        },
      });

      setStage('done');
      const merged: AnalyzedFlow[] = predictions.map((pred, idx) => ({
        ...pred,
        flow: sanitizeFlowRecord(rawRows[idx]),
      }));

      setScanSession({
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        fileName: selectedFile?.name ?? 'capture.csv',
        scannedAt: new Date().toISOString(),
        isDemo,
        totalFlows: merged.length,
        results: merged,
      });

      toast.success(
        isDemo
          ? `Demo scan complete: ${formatNumber(merged.length)} flows classified`
          : `Scan complete: ${formatNumber(merged.length)} flows classified`
      );

      setTimeout(() => {
        navigate('/dashboard');
      }, 450);
    } catch (err) {
      setStage('idle');
      if (err instanceof ApiValidationError) {
        setApiError(err.message);
        toast.error(err.message);
      } else if (err instanceof ApiOfflineError) {
        setApiError(err.message);
        toast.error('Flask backend offline — use Demo Mode below to continue');
      } else {
        const msg = err instanceof Error ? err.message : 'Unexpected prediction failure';
        setApiError(msg);
        toast.error(msg);
      }
    }
  };

  const isScanning = stage === 'analyzing' || stage === 'classifying' || stage === 'done';
  const stageIndex = STAGES.findIndex((s) => s.key === stage);

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Upload Network Flow Capture
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Validate 42 UNSW-NB15 flow features locally, then run batch classification (1,000 flows per request).
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={handleLoadSample}
            disabled={isScanning}
          >
            <Sparkles className="h-4 w-4 text-cyan-500" aria-hidden="true" />
            <span>Use sample data</span>
          </Button>
        </div>

        {/* Upload Dropzone */}
        <UploadZone
          onFileSelected={handleFileSelected}
          selectedFile={selectedFile}
          onClearFile={handleClear}
          disabled={isScanning}
        />

        {/* Missing Columns Validation Error */}
        {missingColumns.length > 0 ? (
          <div
            role="alert"
            className="soc-card border-rose-500/40 bg-rose-500/8 p-5 text-rose-800 dark:text-rose-200"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-500" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <h3 className="font-display text-sm font-semibold">
                  Missing required columns ({missingColumns.length})
                </h3>
                <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">
                  Your CSV must include all 42 UNSW-NB15 flow features before it can be submitted to the model:
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 font-mono text-xs">
                  {missingColumns.map((col) => (
                    <span
                      key={col}
                      className="rounded-md border border-rose-500/30 bg-rose-500/15 px-2 py-0.5"
                    >
                      {col}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* API Error / Offline Banner */}
        {apiError ? (
          <div
            role="alert"
            className="soc-card border-amber-500/40 bg-amber-500/8 p-5"
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" aria-hidden="true" />
                <div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Backend inference notice
                  </h3>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                    {apiError}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => runScan(true)}
                disabled={isScanning || missingColumns.length > 0 || rawRows.length === 0}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Run in Demo Mode</span>
              </Button>
            </div>
          </div>
        ) : null}

        {/* Animated Scanning Progress Stepper */}
        {stage !== 'idle' ? (
          <div className="soc-card p-6">
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                {stage === 'done' ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500" aria-hidden="true" />
                ) : (
                  <Loader2 className="h-5 w-5 animate-spin text-cyan-500" aria-hidden="true" />
                )}
                <span className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {stage === 'parsing' && 'Parsing CSV rows...'}
                  {stage === 'analyzing' && 'Sanitizing 42 flow features...'}
                  {stage === 'classifying' && 'Running ML intrusion classification...'}
                  {stage === 'done' && 'Classification complete — opening Dashboard'}
                </span>
              </div>
              {batchProgress.total > 0 ? (
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  Batch {batchProgress.batchIndex}/{batchProgress.totalBatches} ·{' '}
                  {formatNumber(batchProgress.completed)} / {formatNumber(batchProgress.total)} flows
                </span>
              ) : null}
            </div>

            <div className="mt-5 grid grid-cols-4 gap-3">
              {STAGES.map((item, idx) => {
                const isDone = stage === 'done' || idx < stageIndex;
                const isCurrent = idx === stageIndex && stage !== 'done';
                return (
                  <div key={item.key} className="space-y-2">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all duration-300',
                          isDone
                            ? 'w-full bg-emerald-500'
                            : isCurrent
                              ? 'w-2/3 bg-gradient-to-r from-cyan-400 to-blue-500'
                              : 'w-0'
                        )}
                      />
                    </div>
                    <p
                      className={cn(
                        'text-xs font-medium',
                        isDone
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : isCurrent
                            ? 'text-cyan-600 dark:text-cyan-400'
                            : 'text-slate-400 dark:text-slate-500'
                      )}
                    >
                      {item.label}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Validation Summary & 10-Row Preview Table */}
        {rawRows.length > 0 ? (
          <div className="soc-card overflow-hidden">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 p-5 dark:border-[#1E2A44] sm:flex-row sm:items-center">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <FileCheck2
                    className={cn(
                      'h-4.5 w-4.5',
                      missingColumns.length === 0 ? 'text-emerald-500' : 'text-rose-500'
                    )}
                    aria-hidden="true"
                  />
                  <span>Preview (first {Math.min(10, rawRows.length)} of {formatNumber(rawRows.length)} rows)</span>
                </div>
                {missingColumns.length === 0 ? (
                  <span className="text-xs text-emerald-700 dark:text-emerald-400">
                    All 42 required columns verified
                  </span>
                ) : null}
                {extraColumns.length > 0 ? (
                  <span className="text-xs text-slate-500 dark:text-slate-400">
                    · Stripping extra columns ({extraColumns.join(', ')}) before inference
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {apiOnline === false ? (
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => runScan(true)}
                    disabled={isScanning || missingColumns.length > 0}
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>Analyze in Demo Mode</span>
                  </Button>
                ) : (
                  <>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => runScan(true)}
                      disabled={isScanning || missingColumns.length > 0}
                    >
                      <Sparkles className="h-4 w-4 text-cyan-500" aria-hidden="true" />
                      <span>Demo Mode</span>
                    </Button>
                    <Button
                      type="button"
                      variant="primary"
                      onClick={() => runScan(false)}
                      disabled={isScanning || missingColumns.length > 0}
                    >
                      <Cpu className="h-4 w-4" aria-hidden="true" />
                      <span>Scan {formatNumber(rawRows.length)} Flows</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </>
                )}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-slate-500 dark:border-[#1E2A44] dark:bg-[#0B1120] dark:text-slate-400">
                  <tr>
                    <th className="px-4 py-3 font-medium">Row</th>
                    {PREVIEW_COLUMNS.map((col) => (
                      <th key={col} className="px-4 py-3 font-mono font-medium">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-[#1E2A44]/70 font-mono tabular-nums">
                  {rawRows.slice(0, 10).map((row, idx) => (
                    <tr
                      key={idx}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-2.5 text-slate-500 dark:text-slate-400">
                        #{idx + 1}
                      </td>
                      {PREVIEW_COLUMNS.map((col) => (
                        <td
                          key={col}
                          className="px-4 py-2.5 text-slate-800 dark:text-slate-200 whitespace-nowrap"
                        >
                          {row[col] !== undefined && row[col] !== null ? String(row[col]) : '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </div>
    </AppShell>
  );
}
