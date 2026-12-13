import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { buildDemoAnalyses, buildDemoConversations, buildDemoReadings } from '../data/demoSeed';
import { buildDemoTramites } from '../data/tramites';
import { completeTramiteStep, continueTramite, createTramite, deleteConversation as deleteBackendConversation, deleteHistoryItem, deleteTramite as deleteBackendTramite, fetchConversation, fetchConversations, fetchHistory, fetchTramites, finishTramite } from '../services';
import type { AnalysisRound, AnalysisSession, ChatMessage, Conversation, ReadingSession, Tramite } from '../types';
import { uid } from '../utils/id';
import { storage } from '../utils/storage';
import { useBackend } from './BackendContext';
import { useToast } from './ToastContext';

interface AppData {
  tramites: Tramite[];
  conversations: Conversation[];
  analyses: AnalysisSession[];
  readings: ReadingSession[];
}

const KEY = 'data:v1';

const buildDemoData = (): AppData => ({
  tramites: buildDemoTramites(),
  conversations: buildDemoConversations(),
  analyses: buildDemoAnalyses(),
  readings: buildDemoReadings(),
});

const now = () => new Date().toISOString();

interface Ctx extends AppData {
  usingDemoData: boolean;
  // Trámites
  getTramite: (id: string) => Tramite | undefined;
  startTramite: (templateId: string) => Promise<Tramite>;
  confirmStep: (id: string) => Promise<boolean>;
  undoStep: (id: string) => void;
  logTramite: (id: string, text: string) => void;
  deleteTramite: (id: string) => void;
  // Conversaciones
  createConversation: (opts?: { title?: string; tramiteId?: string; greeting?: string }) => string;
  addMessage: (conversationId: string, msg: Omit<ChatMessage, 'id' | 'createdAt'> & { createdAt?: string }) => ChatMessage;
  deleteConversation: (id: string) => void;
  setConversationBackendId: (id: string, backendId: string) => void;
  // Análisis
  createAnalysis: (goal: string) => string;
  addAnalysisRound: (id: string, round: Omit<AnalysisRound, 'id' | 'createdAt'>) => void;
  updateAnalysis: (id: string, patch: Partial<AnalysisSession>) => void;
  deleteAnalysis: (id: string) => void;
  // Lectura
  saveReading: (r: Omit<ReadingSession, 'id' | 'createdAt' | 'updatedAt'>) => void;
  deleteReading: (id: string) => void;
  // Privacidad
  clearHistory: () => void;
  restoreDemoData: () => void;
  clearAllData: () => void;
}

const AppDataContext = createContext<Ctx | null>(null);

// Reutiliza conversaciones locales cuando el servidor confirma que no cambiaron.
async function loadRemoteConversations(cached: Conversation[]): Promise<Conversation[]> {
  const remote = await fetchConversations();
  const byId = new Map(cached.filter((c) => c.backendId).map((c) => [c.backendId!, c]));
  const restored: Conversation[] = [];
  // Secuencial: evita una ráfaga de N peticiones de detalle a la vez.
  for (const conversation of remote) {
    const previous = byId.get(conversation.id);
    if (previous && previous.title === conversation.title &&
        Date.parse(previous.updatedAt) === Date.parse(conversation.updated_at)) {
      restored.push(previous);
      continue;
    }
    const detail = await fetchConversation(conversation.id);
    restored.push({
      id: previous?.id ?? conversation.id,
      backendId: conversation.id,
      title: detail.title,
      createdAt: detail.created_at,
      updatedAt: detail.updated_at,
      tramiteId: previous?.tramiteId,
      messages: detail.messages.map((message) => ({
        id: message.id,
        role: message.role,
        content: message.content,
        createdAt: message.created_at,
      })),
    });
  }
  return restored;
}

export function AppDataProvider({ children }: { children: ReactNode }) {
  const { notify } = useToast();
  const { status } = useBackend();
  const [data, setData] = useState<AppData>(() => storage.get<AppData | null>(KEY, null) ?? buildDemoData());
  const [usingDemoData, setUsingDemoData] = useState(true);
  const warnedQuota = useRef(false);
  const dataRef = useRef(data);
  dataRef.current = data;
  const syncRef = useRef<{
    snapshot: AppData;
    tramites: ReturnType<typeof fetchTramites>;
    conversations: ReturnType<typeof loadRemoteConversations>;
  } | null>(null);

  // Persistencia en LocalStorage
  useEffect(() => {
    const ok = storage.set(KEY, data);
    if (!ok && !warnedQuota.current) {
      warnedQuota.current = true;
      notify('warning', 'No se pudo guardar todo en este navegador', 'El espacio local está lleno. Elimina actividades antiguas del historial.');
    }
  }, [data, notify]);

  // Comparte la carga inicial mientras está en curso, incluso si un efecto
  // se vuelve a ejecutar en desarrollo con StrictMode.
  useEffect(() => {
    if (status !== 'online') return;
    let active = true;
    if (!syncRef.current) {
      const snapshot = dataRef.current;
      const sync = {
        snapshot,
        tramites: fetchTramites(),
        conversations: loadRemoteConversations(snapshot.conversations),
      };
      syncRef.current = sync;
      void Promise.allSettled([sync.tramites, sync.conversations]).then(() => {
        if (syncRef.current === sync) syncRef.current = null;
      });
    }
    const sync = syncRef.current;
    void sync.tramites.then((list) => {
      if (!active || !Array.isArray(list)) return;
      // No reemplazar cambios realizados por el usuario durante la carga.
      setData((d) => d.tramites === sync.snapshot.tramites ? { ...d, tramites: list } : d);
      setUsingDemoData(false);
    }).catch(() => {
      if (active) notify('warning', 'No se pudieron cargar tus trámites del servidor', 'Mostramos los datos guardados en este dispositivo.');
    });
    void sync.conversations.then((restored) => {
      if (!active) return;
      setData((d) => d.conversations === sync.snapshot.conversations ? { ...d, conversations: restored } : d);
      setUsingDemoData(false);
    }).catch(() => {
      if (active) notify('warning', 'No se pudieron recuperar tus conversaciones', 'Tus datos locales siguen disponibles.');
    });
    return () => { active = false; };
  }, [status, notify]);

  const setTramite = useCallback((id: string, fn: (t: Tramite) => Tramite) => {
    setData((d) => ({ ...d, tramites: d.tramites.map((t) => (t.id === id ? fn(t) : t)) }));
  }, []);

  // Mantiene el estado local alineado con el progreso confirmado por el servidor.
  const pendingSteps = useRef(new Set<string>());

  const startTramite = useCallback<Ctx['startTramite']>(async (templateId) => {
    if (status !== 'online') throw new Error('El servidor no está disponible.');
    const created = await createTramite({ template_id: templateId });
    setData((d) => ({ ...d, tramites: [created, ...d.tramites.filter((t) => t.id !== created.id)] }));
    setUsingDemoData(false);
    return created;
  }, [status]);

  const confirmStep = useCallback<Ctx['confirmStep']>(async (id) => {
    const t = dataRef.current.tramites.find((item) => item.id === id);
    if (!t || t.completedSteps >= t.steps.length || pendingSteps.current.has(id)) return false;
    const step = t.steps[t.completedSteps];
    const completed = t.completedSteps + 1;
    const done = completed === t.steps.length;
    pendingSteps.current.add(id);
    try {
      if (status === 'online') {
        if (!step.id) {
          notify('error', 'Paso no disponible', 'No se encontró el identificador del paso.');
          return false;
        }
        if (t.completedSteps === 0) await continueTramite(id);
        // Confirma el paso actual, no el siguiente. Solo finaliza cuando todos estén confirmados.
        let remote = await completeTramiteStep(id, step.id);
        if (done) remote = await finishTramite(id);
        setTramite(id, (current) => ({ ...remote, log: [...current.log,
          { at: now(), text: `Paso ${completed} confirmado por ti: ${step.title}.` },
          ...(done ? [{ at: now(), text: 'Confirmaste que terminaste el trámite.' }] : [])] }));
      } else if (usingDemoData) {
        setTramite(id, (current) => ({ ...current, completedSteps: completed,
          status: done ? 'completado' : 'en_progreso', updatedAt: now(),
          log: [...current.log, { at: now(), text: `Paso ${completed} confirmado por ti: ${step.title}.` }] }));
      } else {
        notify('warning', 'Sin conexión con el servidor', 'Reconéctate para confirmar el paso.');
        return false;
      }
      return true;
    } catch {
      notify('error', 'No pudimos confirmar el paso', 'No avances hasta que se guarde. Inténtalo nuevamente.');
      return false;
    } finally {
      pendingSteps.current.delete(id);
    }
  }, [status, usingDemoData, notify, setTramite]);

  const undoStep = useCallback<Ctx['undoStep']>((id) => {
    if (!usingDemoData || status === 'online') {
      notify('info', 'No se puede deshacer un paso sincronizado', 'Puedes repasar las instrucciones anteriores.');
      return;
    }
    setTramite(id, (t) => {
      if (t.completedSteps === 0) return t;
      const completed = t.completedSteps - 1;
      return { ...t, completedSteps: completed, status: completed === 0 ? 'pendiente' : 'en_progreso',
        updatedAt: now(), log: [...t.log, { at: now(), text: `Marcaste el paso ${completed + 1} como no realizado.` }] };
    });
  }, [status, usingDemoData, notify, setTramite]);

  const logTramite = useCallback<Ctx['logTramite']>(
    (id, text) => setTramite(id, (t) => ({ ...t, updatedAt: now(), log: [...t.log, { at: now(), text }] })),
    [setTramite],
  );

  const deleteTramite = useCallback((id: string) => {
    setData((d) => ({ ...d, tramites: d.tramites.filter((t) => t.id !== id) }));
    if (status === 'online') void deleteBackendTramite(id).catch(() => notify('warning', 'No se pudo eliminar del servidor', 'El trámite se eliminó solo de este dispositivo.'));
  }, [status, notify]);

  const createConversation = useCallback<Ctx['createConversation']>((opts) => {
    const id = uid('conv');
    const ts = now();
    const messages: ChatMessage[] = opts?.greeting
      ? [{ id: uid('m'), role: 'assistant', content: opts.greeting, createdAt: ts }]
      : [];
    setData((d) => ({
      ...d,
      conversations: [{ id, title: opts?.title ?? 'Nueva conversación', createdAt: ts, updatedAt: ts, messages, tramiteId: opts?.tramiteId }, ...d.conversations],
    }));
    // El backend crea la conversación en el primer /api/chat y devuelve
    // conversation_id. Así no se crean conversaciones remotas duplicadas.
    return id;
  }, [status, notify]);

  const addMessage = useCallback<Ctx['addMessage']>((conversationId, msg) => {
    const full: ChatMessage = { ...msg, id: uid('m'), createdAt: msg.createdAt ?? now() };
    setData((d) => ({
      ...d,
      conversations: d.conversations.map((c) => {
        if (c.id !== conversationId) return c;
        const isFirstUser = msg.role === 'user' && !c.messages.some((m) => m.role === 'user');
        const title = isFirstUser && c.title === 'Nueva conversación' ? msg.content.slice(0, 48) + (msg.content.length > 48 ? '…' : '') : c.title;
        return { ...c, title, updatedAt: full.createdAt, messages: [...c.messages, full] };
      }),
    }));
    return full;
  }, []);

  const setConversationBackendId = useCallback((id: string, backendId: string) => {
    setData((d) => ({
      ...d,
      conversations: d.conversations.map((c) => c.id === id ? { ...c, backendId } : c),
    }));
  }, []);

  const deleteConversation = useCallback((id: string) => {
    const conversation = dataRef.current.conversations.find((c) => c.id === id);
    setData((d) => ({ ...d, conversations: d.conversations.filter((c) => c.id !== id) }));
    if (status === 'online' && conversation?.backendId) {
      void deleteBackendConversation(conversation.backendId).catch(() => notify('warning', 'No se pudo eliminar del servidor', 'La conversación se eliminó solo de este dispositivo.'));
    }
  }, [status, notify]);

  const createAnalysis = useCallback((goal: string) => {
    const id = uid('an');
    const ts = now();
    setData((d) => ({
      ...d,
      analyses: [{ id, title: goal ? `Análisis: ${goal.slice(0, 40)}` : 'Análisis de una pantalla', goal, createdAt: ts, updatedAt: ts, status: 'en_progreso', rounds: [] }, ...d.analyses],
    }));
    return id;
  }, []);

  const addAnalysisRound = useCallback<Ctx['addAnalysisRound']>((id, round) => {
    const ts = now();
    setData((d) => ({
      ...d,
      analyses: d.analyses.map((a) => (a.id === id ? { ...a, updatedAt: ts, rounds: [...a.rounds, { ...round, id: uid('r'), createdAt: ts }] } : a)),
    }));
  }, []);

  const updateAnalysis = useCallback<Ctx['updateAnalysis']>((id, patch) => {
    setData((d) => ({ ...d, analyses: d.analyses.map((a) => (a.id === id ? { ...a, ...patch, updatedAt: now() } : a)) }));
  }, []);

  const deleteAnalysis = useCallback((id: string) => setData((d) => ({ ...d, analyses: d.analyses.filter((a) => a.id !== id) })), []);

  const saveReading = useCallback<Ctx['saveReading']>((r) => {
    const ts = now();
    setData((d) => ({ ...d, readings: [{ ...r, id: uid('rd'), createdAt: ts, updatedAt: ts }, ...d.readings].slice(0, 30) }));
  }, []);

  const deleteReading = useCallback((id: string) => setData((d) => ({ ...d, readings: d.readings.filter((r) => r.id !== id) })), []);

  const clearHistory = useCallback(() => {
    setData((d) => ({ ...d, conversations: [], analyses: [], readings: [], tramites: d.tramites.map((t) => ({ ...t, log: [] })) }));
    if (status === 'online') {
      void fetchHistory()
        .then(async (items) => {
          if (items) await Promise.all(items.map((item) => deleteHistoryItem(item.id)));
        })
        .catch(() => notify('warning', 'No se pudo vaciar todo el historial del servidor', 'Los datos locales se borraron.'));
    }
  }, [status, notify]);

  const restoreDemoData = useCallback(() => {
    setData(buildDemoData());
    setUsingDemoData(true);
  }, []);

  const clearAllData = useCallback(() => {
    storage.clearAll();
    setData({ tramites: buildDemoTramites(), conversations: [], analyses: [], readings: [] });
  }, []);

  const getTramite = useCallback((id: string) => data.tramites.find((t) => t.id === id), [data.tramites]);

  const value = useMemo<Ctx>(
    () => ({
      ...data,
      usingDemoData,
      getTramite,
      startTramite,
      confirmStep,
      undoStep,
      logTramite,
      deleteTramite,
      createConversation,
      addMessage,
      deleteConversation,
      setConversationBackendId,
      createAnalysis,
      addAnalysisRound,
      updateAnalysis,
      deleteAnalysis,
      saveReading,
      deleteReading,
      clearHistory,
      restoreDemoData,
      clearAllData,
    }),
    [data, usingDemoData, getTramite, startTramite, confirmStep, undoStep, logTramite, deleteTramite, createConversation, addMessage, deleteConversation, setConversationBackendId, createAnalysis, addAnalysisRound, updateAnalysis, deleteAnalysis, saveReading, deleteReading, clearHistory, restoreDemoData, clearAllData],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData debe usarse dentro de AppDataProvider');
  return ctx;
}
