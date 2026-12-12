import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { API_CONFIGURED, API_URL, checkHealth, setBackendOnline } from '../services';
import type { BackendStatus } from '../types';

interface Ctx {
  status: BackendStatus;
  isDemo: boolean;
  apiUrl: string;
  model?: string;
  lastChecked?: string;
  recheck: () => Promise<void>;
}

const BackendContext = createContext<Ctx | null>(null);

export function BackendProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<BackendStatus>(API_CONFIGURED ? 'checking' : 'demo');
  const [model, setModel] = useState<string>();
  const [lastChecked, setLastChecked] = useState<string>();

  const recheck = useCallback(async () => {
    if (!API_CONFIGURED) {
      setBackendOnline(false);
      setStatus('demo');
      return;
    }
    setStatus('checking');
    try {
      const res = await checkHealth();
      setBackendOnline(true);
      setModel(res?.model);
      setStatus('online');
    } catch {
      setBackendOnline(false);
      setStatus('offline');
    } finally {
      setLastChecked(new Date().toISOString());
    }
  }, []);

  useEffect(() => {
    void recheck();
  }, [recheck]);

  const value = useMemo(
    () => ({ status, isDemo: status !== 'online', apiUrl: API_URL, model, lastChecked, recheck }),
    [status, model, lastChecked, recheck],
  );
  return <BackendContext.Provider value={value}>{children}</BackendContext.Provider>;
}

export function useBackend() {
  const ctx = useContext(BackendContext);
  if (!ctx) throw new Error('useBackend debe usarse dentro de BackendProvider');
  return ctx;
}
