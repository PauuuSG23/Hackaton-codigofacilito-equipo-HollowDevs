import {
  ArrowRight,
  CalendarDays,
  CircleCheck,
  FileText,
  History,
  Lightbulb,
  MessageSquarePlus,
  Monitor,
  Sparkles,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChatComposer } from '../components/chat/ChatComposer';
import { MessageBubble, TypingIndicator } from '../components/chat/MessageBubble';
import { Accent, Button, ConfirmDialog, DemoNotice, HeroBanner, Modal } from '../components/ui';
import { useAppData } from '../contexts/AppDataContext';
import { useBackend } from '../contexts/BackendContext';
import { useChat } from '../hooks/useChat';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { cn } from '../utils/cn';
import { formatRelative } from '../utils/format';
import type { PreparedImage } from '../utils/image';

const GREETING =
  '¡Hola! Soy tu asistente de IncluIA. 👋\nPuedo ayudarte a realizar trámites, entender lo que ves en la pantalla, completar formularios y resolver dudas. ¿Qué te gustaría hacer hoy?';

const QUICK: { label: string; icon: LucideIcon; prompt: string }[] = [
  { label: 'Solicitar cita', icon: CalendarDays, prompt: 'Quiero solicitar una cita médica en línea, pero no sé por dónde empezar.' },
  { label: 'Entender formulario', icon: FileText, prompt: 'Necesito ayuda para entender y llenar un formulario.' },
  { label: 'Explicar pantalla', icon: Monitor, prompt: 'No entiendo lo que veo en mi pantalla, ¿qué hago?' },
];

const FAQ = [
  '¿Cómo me inscribo a un curso del SENA?',
  '¿Cómo descargo mi certificado de afiliación?',
  '¿Es seguro escribir mi contraseña aquí?',
];

const iconForTitle = (title: string): LucideIcon => {
  const t = title.toLowerCase();
  if (t.includes('cita')) return CalendarDays;
  if (t.includes('formulario')) return FileText;
  if (t.includes('pantalla')) return Monitor;
  return Sparkles;
};

export function AssistantPage() {
  useDocumentTitle('Asistente');
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const { conversations, createConversation, deleteConversation } = useAppData();
  const { isDemo } = useBackend();
  const { send, isBusy } = useChat();
  const [historyOpen, setHistoryOpen] = useState(false);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const messagesRef = useRef<HTMLDivElement>(null);

  const requestedId = params.get('c');
  const active = useMemo(
    () => conversations.find((c) => c.id === requestedId) ?? conversations.find((c) => c.id === 'conv-cita') ?? conversations[0],
    [conversations, requestedId],
  );

  // Si no hay ninguna conversación, crear una con el saludo inicial
  const createdEmpty = useRef(false);
  useEffect(() => {
    if (conversations.length === 0 && !createdEmpty.current) {
      createdEmpty.current = true;
      const id = createConversation({ greeting: GREETING });
      setParams({ c: id }, { replace: true });
    }
  }, [conversations.length, createConversation, setParams]);

  // Pregunta enviada desde otra página (?q=...)
  const q = params.get('q');
  const tramite = params.get('tramite') ?? undefined;
  const handledQ = useRef<string | null>(null);
  useEffect(() => {
    if (!q || handledQ.current === q) return;
    handledQ.current = q;
    const id = createConversation({ greeting: GREETING, tramiteId: tramite });
    void send(id, q, undefined, { tramiteId: tramite });
    setParams({ c: id }, { replace: true });
  }, [q, tramite, createConversation, send, setParams]);

  const busy = active ? isBusy(active.id) : false;

  // Desplazar únicamente el área de mensajes, sin mover la página.
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const el = messagesRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    });
    return () => window.cancelAnimationFrame(frame);
  }, [active?.id, active?.messages, busy]);

  const newConversation = () => {
    const id = createConversation({ greeting: GREETING });
    setParams({ c: id });
  };

  const onSend = (text: string, image?: PreparedImage) => {
    if (!active) return;
    void send(active.id, text, image);
  };

  const recent = conversations.filter((c) => c.messages.some((m) => m.role === 'user')).slice(0, 3);

  return (
    <div className="space-y-5">
      <HeroBanner
        titleIcon={Sparkles}
        title={
          <>
            Asistente <Accent>inteligente</Accent>
          </>
        }
        description="Te acompaña paso a paso para realizar trámites, entender pantallas y completar formularios de manera simple y segura."
      >
        <div className="mt-2 flex flex-wrap gap-3">
          {QUICK.map((qk) => (
            <button
              key={qk.label}
              type="button"
              onClick={() => active && void send(active.id, qk.prompt)}
              disabled={busy || !active}
              className="inline-flex min-h-[52px] items-center gap-3 rounded-2xl border border-line bg-surface px-4 text-base font-bold text-ink shadow-soft transition-all hover:-translate-y-0.5 hover:border-soft disabled:opacity-60"
            >
              <qk.icon className="h-6 w-6 text-accent" aria-hidden />
              {qk.label}
              <ArrowRight className="h-5 w-5 text-accent" aria-hidden />
            </button>
          ))}
        </div>
      </HeroBanner>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        {/* Conversación */}
        <section aria-label="Conversación con el asistente" className="relative flex h-[75dvh] min-h-[460px] min-w-0 flex-col overflow-hidden rounded-4xl border border-line bg-surface shadow-card">
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3">
            <div className="min-w-0">
              <h2 className="truncate text-lg font-bold">{active?.title ?? 'Nueva conversación'}</h2>
              {active && <p className="text-sm text-muted">Iniciada: {formatRelative(active.createdAt)}</p>}
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" icon={History} onClick={() => setHistoryOpen(true)}>
                Conversaciones
              </Button>
              <Button size="sm" variant="soft" icon={MessageSquarePlus} onClick={newConversation}>
                Nueva
              </Button>
            </div>
          </div>

          <div ref={messagesRef} className="scroll-thin relative min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-y-contain px-4 py-5 sm:px-6" tabIndex={0} aria-label="Mensajes">
            {isDemo && (
              <DemoNotice className="mb-4">
                El servidor de IA no está conectado. Las respuestas son ejemplos predefinidos, no generados por Amazon Nova.
              </DemoNotice>
            )}
            <ol className="relative space-y-5" aria-live="polite" aria-relevant="additions">
              {active?.messages.map((m) => <MessageBubble key={m.id} message={m} />)}
              {busy && <TypingIndicator />}
            </ol>
          </div>
          {/* Campo de mensaje */}
          <div className="relative min-w-0 shrink-0 rounded-b-4xl border-t border-line bg-surface p-3">
            <ChatComposer onSend={onSend} busy={busy} labeledAttach />
          </div>
        </section>

        {/* Sugerencias útiles */}
        <aside aria-labelledby="sugerencias" className="rounded-4xl border border-line bg-surface p-5 shadow-card">
          <h2 id="sugerencias" className="mb-4 flex items-center gap-2.5 text-[1.45rem] font-extrabold text-accent">
            <Sparkles className="h-7 w-7" aria-hidden /> Sugerencias útiles
          </h2>

          <div className="rounded-3xl border border-line bg-lavender-light/60 p-4">
            <h3 className="mb-2 flex items-center gap-2 text-lg font-bold text-accent">
              <Lightbulb className="h-6 w-6" aria-hidden /> Consejos para hoy
            </h3>
            <ul className="space-y-1.5 text-[0.98rem]">
              {['Ten a mano tu documento de identidad.', 'Revisa que tu conexión a internet sea estable.', 'Lee con calma cada paso.', 'Nunca compartas tus contraseñas.'].map((t) => (
                <li key={t} className="flex items-start gap-2">
                  <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4">
            <h3 className="mb-2 text-base font-bold text-ink">Preguntas frecuentes</h3>
            <ul className="space-y-2">
              {FAQ.map((f) => (
                <li key={f}>
                  <button
                    type="button"
                    disabled={busy || !active}
                    onClick={() => active && void send(active.id, f)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-2xl border border-line bg-surface px-4 py-2 text-left text-[0.95rem] font-medium hover:border-soft hover:bg-lavender-light disabled:opacity-60"
                  >
                    {f}
                    <ArrowRight className="h-4 w-4 shrink-0 text-accent" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-4 rounded-3xl border border-line p-3">
            <div className="mb-2 flex items-center justify-between px-1">
              <h3 className="flex items-center gap-2 text-lg font-bold text-accent">
                <CalendarDays className="h-6 w-6" aria-hidden /> Mis tareas recientes
              </h3>
              <Link to="/historial" className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-2 text-sm font-semibold text-accent hover:underline">
                Ver todo <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            <ul className="space-y-2">
              {recent.length === 0 && <li className="px-2 py-3 text-sm text-muted">Aún no tienes conversaciones.</li>}
              {recent.map((c) => {
                const Icon = iconForTitle(c.title);
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setParams({ c: c.id })}
                      aria-current={c.id === active?.id ? 'true' : undefined}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left shadow-soft transition-colors hover:border-soft',
                        c.id === active?.id ? 'border-primary bg-lavender-light' : 'border-line bg-surface',
                      )}
                    >
                      <span className="icon-tile h-11 w-11 rounded-xl" aria-hidden>
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{c.title}</span>
                        <span className="block text-sm text-muted">{formatRelative(c.updatedAt)}</span>
                      </span>
                      <span className="grid h-9 w-9 place-items-center rounded-full bg-lavender text-accent" aria-hidden>
                        <ArrowRight className="h-4 w-4" />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </aside>
      </div>

      {/* Historial de conversaciones */}
      <Modal open={historyOpen} onClose={() => setHistoryOpen(false)} title="Mis conversaciones" description="Elige una conversación para continuarla." variant="drawer">
        <ul className="space-y-2">
          {conversations.map((c) => (
            <li key={c.id} className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setParams({ c: c.id });
                  setHistoryOpen(false);
                }}
                className={cn(
                  'flex min-h-[56px] flex-1 items-center gap-3 rounded-2xl border px-4 py-2 text-left hover:border-soft hover:bg-lavender-light',
                  c.id === active?.id ? 'border-primary bg-lavender-light' : 'border-line',
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{c.title}</span>
                  <span className="block text-sm text-muted">
                    {formatRelative(c.updatedAt)} · {c.messages.length} mensajes
                  </span>
                </span>
                <span className="text-sm font-semibold text-accent">{c.id === active?.id ? 'Abierta' : 'Continuar'}</span>
              </button>
              <button
                type="button"
                onClick={() => setToDelete(c.id)}
                className="grid h-12 w-12 place-items-center rounded-2xl text-muted hover:bg-danger-bg hover:text-danger"
                aria-label={`Eliminar conversación ${c.title}`}
              >
                <Trash2 className="h-5 w-5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
        <Button className="mt-4" fullWidth icon={MessageSquarePlus} onClick={() => { newConversation(); setHistoryOpen(false); }}>
          Iniciar conversación nueva
        </Button>
      </Modal>

      <ConfirmDialog
        open={!!toDelete}
        danger
        title="¿Eliminar esta conversación?"
        message="Se borrará de este dispositivo y no podrás recuperarla."
        confirmLabel="Sí, eliminar"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) {
            deleteConversation(toDelete);
            if (toDelete === active?.id) navigate('/asistente', { replace: true });
          }
          setToDelete(null);
        }}
      />
    </div>
  );
}
