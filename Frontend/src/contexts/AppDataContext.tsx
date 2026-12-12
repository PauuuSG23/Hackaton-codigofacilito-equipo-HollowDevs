import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { buildDemoAnalyses, buildDemoConversations, buildDemoReadings } from '../data/demoSeed';
import { buildDemoTramites } from '../data/tramites';
import { completeTramiteStep, continueTramite, deleteConversation as deleteBackendConversation, deleteHistoryItem, deleteTramite as deleteBackendTramite, fetchConversation, fetchConversations, fetchHistory, fetchTramites, finishTramite } from '../services';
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
  confirmStep: (id: string) => void;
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

export function AppDataProvider({ children }: { children: ReactNode }) {
  const { notify } = useToast();
  const { status } = useBackend();
  const [data, setData] = useState<AppData>(() => storage.get<AppData | null>(KEY, null) ?? buildDemoData());
  const [usingDemoData, setUsingDemoData] = useState(true);
  const warnedQuota = useRef(false);

  // Persistencia en LocalStorage
  useEffect(() => {
    const ok = storage.set(KEY, data);
    if (!ok && !warnedQuota.current) {
      warnedQuota.current = true;
      notify('warning', 'No se pudo guardar todo en este navegador', 'El espacio local está lleno. Elimina actividades antiguas del historial.');
    }
  }, [data, notify]);

  // Con backend conectado, los trámites vienen de GET /api/tramites
  useEffect(() => {
    if (status !== 'online') return;
    fetchTramites()
      .then((list) => {
        if (list && Array.isArray(list)) {
          setData((d) => ({ ...d, tramites: list }));
          setUsingDemoData(false);
        }
      })
      .catch(() => notify('warning', 'No se pudieron cargar tus trámites del servidor', 'Mostramos los datos guardados en este dispositivo.'));
    void fetchConversations()
      .then(async (remote) => {
        const restored = await Promise.all(remote.map(async (conversation) => {
          const detail = await fetchConversation(conversation.id);
          return {
            id: conversation.id,
            backendId: conversation.id,
            title: detail.title,
            createdAt: detail.created_at,
            updatedAt: detail.updated_at,
            messages: detail.messages.map((message) => ({
              id: message.id,
              role: message.role,
              content: message.content,
              createdAt: message.created_at,
            })),
          } as Conversation;
        }));
        setData((d) => ({ ...d, conversations: restored }));
        setUsingDemoData(false);
      })
      .catch(() => notify('warning', 'No se pudieron recuperar tus conversaciones', 'Tus datos locales siguen disponibles.'));
  }, [status, notify]);

  const setTramite = useCallback((id: string, fn: (t: Tramite) => Tramite) => {
    setData((d) => ({ ...d, tramites: d.tramites.map((t) => (t.id === id ? fn(t) : t)) }));
  }, []);

  const syncConfirmStep = useCallback(
    async (t: Tramite) => {
      if (status !== 'online') return;
      const stepId = t.steps[t.completedSteps]?.id;
      if (!stepId) return;
      try {
        const next = await (t.completedSteps === 0 ? continueTramite(t.id) : Promise.resolve(t));
        await completeTramiteStep(t.id, stepId);
        if (t.completedSteps >= t.steps.length) await finishTramite(t.id);
        void next;
      } catch {
        notify('warning', 'Progreso guardado solo en este dispositivo', 'No pudimos sincronizar con el servidor.');
      }
    },
    [status, notify],
  );

  // Referencia al estado más reciente para calcular cambios fuera del ciclo de render
  const dataRef = useRef(data);
  dataRef.current = data;

  const commitTramite = useCallback(
    (id: string, fn: (t: Tramite) => Tramite | null) => {
      const current = dataRef.current.tramites.find((t) => t.id === id);
      if (!current) return;
      const updated = fn(current);
      if (!updated) return;
      setTramite(id, () => updated);
      if (status === 'online') void syncConfirmStep(updated);
    },
    [setTramite, syncConfirmStep, status],
  );

  const confirmStep = useCallback<Ctx['confirmStep']>(
    (id) =>
      commitTramite(id, (t) => {
        if (t.completedSteps >= t.steps.length) return null;
        const completed = t.completedSteps + 1;
        const step = t.steps[t.completedSteps];
        const done = completed === t.steps.length;
        return {
          ...t,
          completedSteps: completed,
          status: done ? 'completado' : 'en_progreso',
          updatedAt: now(),
          log: [
            ...t.log,
            { at: now(), text: `Paso ${completed} confirmado por ti: ${step.title}.` },
            ...(done ? [{ at: now(), text: 'Confirmaste que terminaste el trámite.' }] : []),
          ],
        };
      }),
    [commitTramite],
  );

  const undoStep = useCallback<Ctx['undoStep']>(
    (id) =>
      commitTramite(id, (t) => {
        if (t.completedSteps === 0) return null;
        const completed = t.completedSteps - 1;
        return {
          ...t,
          completedSteps: completed,
          status: completed === 0 ? 'pendiente' : 'en_progreso',
          updatedAt: now(),
          log: [...t.log, { at: now(), text: `Marcaste el paso ${completed + 1} como no realizado.` }],
        };
      }),
    [commitTramite],
  );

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
    [data, usingDemoData, getTramite, confirmStep, undoStep, logTramite, deleteTramite, createConversation, addMessage, deleteConversation, setConversationBackendId, createAnalysis, addAnalysisRound, updateAnalysis, deleteAnalysis, saveReading, deleteReading, clearHistory, restoreDemoData, clearAllData],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData() {
  const ctx = useContext(AppDataContext);
  if (!ctx) throw new Error('useAppData debe usarse dentro de AppDataProvider');
  return ctx;
}
