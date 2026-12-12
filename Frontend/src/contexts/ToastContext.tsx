import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { uid } from '../utils/id';

type ToastKind = 'success' | 'error' | 'info' | 'warning';
interface Toast {
  id: string;
  kind: ToastKind;
  title: string;
  message?: string;
}

interface Ctx {
  notify: (kind: ToastKind, title: string, message?: string) => void;
}

const ToastContext = createContext<Ctx | null>(null);

const STYLES: Record<ToastKind, { icon: typeof Info; cls: string; label: string }> = {
  success: { icon: CheckCircle2, cls: 'text-success', label: 'Listo' },
  error: { icon: XCircle, cls: 'text-danger', label: 'Error' },
  info: { icon: Info, cls: 'text-accent', label: 'Información' },
  warning: { icon: AlertTriangle, cls: 'text-warning', label: 'Atención' },
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const dismiss = useCallback((id: string) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const notify = useCallback<Ctx['notify']>(
    (kind, title, message) => {
      const id = uid('t');
      setToasts((t) => [...t.slice(-3), { id, kind, title, message }]);
      setTimeout(() => dismiss(id), kind === 'error' || kind === 'warning' ? 8000 : 5000);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ notify }), [notify]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-3 bottom-3 z-[80] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:items-end"
        role="region"
        aria-label="Notificaciones"
      >
        <AnimatePresence initial={false}>
          {toasts.map((t) => {
            const S = STYLES[t.kind];
            return (
              <motion.div
                key={t.id}
                layout
                initial={{ opacity: 0, y: 16, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.98 }}
                role={t.kind === 'error' ? 'alert' : 'status'}
                aria-live={t.kind === 'error' ? 'assertive' : 'polite'}
                className="pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card"
              >
                <S.icon className={`mt-0.5 h-6 w-6 shrink-0 ${S.cls}`} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink">
                    <span className="sr-only">{S.label}: </span>
                    {t.title}
                  </p>
                  {t.message && <p className="mt-0.5 text-sm text-muted">{t.message}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  className="-m-1 grid h-11 w-11 shrink-0 place-items-center rounded-xl text-muted hover:bg-lavender-light hover:text-ink"
                  aria-label="Cerrar notificación"
                >
                  <X className="h-5 w-5" aria-hidden />
                </button>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast debe usarse dentro de ToastProvider');
  return ctx;
}
