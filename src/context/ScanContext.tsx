import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import Papa from 'papaparse';
import { toast } from 'sonner';
import { checkApiHealth, predictFlows, sanitizeFlowRecord } from '@/src/lib/api';
import type { AnalyzedFlow, ScanSession } from '@/src/types/sentinel';

const SESSION_STORAGE_KEY = 'sentinel-scan-session';

interface ScanContextValue {
  session: ScanSession | null;
  setScanSession: (session: ScanSession) => void;
  clearScanSession: () => void;
  apiOnline: boolean | null;
  isCheckingApi: boolean;
  recheckApi: () => void;
  isRunningQuickDemo: boolean;
  runQuickDemoScan: () => Promise<boolean>;
}

const ScanContext = createContext<ScanContextValue | undefined>(undefined);

export function ScanProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<ScanSession | null>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as ScanSession;
    } catch {
      return null;
    }
  });

  const [isRunningQuickDemo, setIsRunningQuickDemo] = useState(false);

  const {
    data: apiOnlineData,
    isLoading: isCheckingApi,
    refetch,
  } = useQuery({
    queryKey: ['api-health'],
    queryFn: ({ signal }) => checkApiHealth(signal),
    refetchInterval: 30_000,
    retry: false,
    staleTime: 10_000,
  });

  const apiOnline = isCheckingApi ? null : (apiOnlineData ?? false);

  useEffect(() => {
    try {
      if (session) {
        sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      } else {
        sessionStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // ignore storage quota errors on huge CSVs
    }
  }, [session]);

  const setScanSession = useCallback((next: ScanSession) => {
    setSession(next);
  }, []);

  const clearScanSession = useCallback(() => {
    setSession(null);
  }, []);

  const runQuickDemoScan = useCallback(async (): Promise<boolean> => {
    setIsRunningQuickDemo(true);
    try {
      const res = await fetch('/sample_traffic.csv');
      if (!res.ok) {
        throw new Error('Failed to load sample_traffic.csv');
      }
      const csvText = await res.text();
      const parsed = Papa.parse<Record<string, unknown>>(csvText, {
        header: true,
        dynamicTyping: true,
        skipEmptyLines: true,
      });

      const rawRows = parsed.data;
      if (!rawRows.length) {
        throw new Error('Sample traffic file contains no rows');
      }

      const online = await checkApiHealth();
      const { predictions, isDemo } = await predictFlows(rawRows, {
        useDemoMode: !online,
      });

      const merged: AnalyzedFlow[] = predictions.map((pred, idx) => ({
        ...pred,
        flow: sanitizeFlowRecord(rawRows[idx]),
      }));

      setSession({
        id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
        fileName: 'sample_traffic.csv',
        scannedAt: new Date().toISOString(),
        isDemo,
        totalFlows: merged.length,
        results: merged,
      });

      toast.success(
        isDemo
          ? `Demo scan complete: ${merged.length} flows analyzed locally`
          : `Live scan complete: ${merged.length} flows analyzed by trained UNSW-NB15 model`
      );
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to run sample scan');
      return false;
    } finally {
      setIsRunningQuickDemo(false);
    }
  }, []);

  return (
    <ScanContext.Provider
      value={{
        session,
        setScanSession,
        clearScanSession,
        apiOnline,
        isCheckingApi,
        recheckApi: () => void refetch(),
        isRunningQuickDemo,
        runQuickDemoScan,
      }}
    >
      {children}
    </ScanContext.Provider>
  );
}

export function useScan() {
  const ctx = useContext(ScanContext);
  if (!ctx) {
    throw new Error('useScan must be used within ScanProvider');
  }
  return ctx;
}
