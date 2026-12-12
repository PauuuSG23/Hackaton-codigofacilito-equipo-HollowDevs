import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bookmark,
  Bot,
  Building2,
  Check,
  ChevronDown,
  CircleHelp,
  Clock3,
  ExternalLink,
  FileText,
  FolderOpen,
  Info,
  Mail,
  SendHorizontal,
  ShieldAlert,
  Sparkles,
  SquareCheckBig,
  ClipboardCheck,
} from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { TRAMITE_ICONS } from '../components/tramites/tramiteIcons';
import { Button, DemoBadge, EmptyState, ProgressBar, SpeakButton, StatusBadge, ButtonLink } from '../components/ui';
import { useAppData } from '../contexts/AppDataContext';
import { useToast } from '../contexts/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { progressOf } from '../hooks/useHistory';
import type { Tramite } from '../types';
import { cn } from '../utils/cn';

export function StepTimeline({ t, compact }: { t: Tramite; compact?: boolean }) {
  return (
    <ol className="relative mt-4 space-y-1">
      {t.steps.map((s, i) => {
        const done = i < t.completedSteps;
        const current = i === t.completedSteps;
        return (
          <li key={s.title} className="relative flex gap-3">
            {i < t.steps.length - 1 && <span className={cn('absolute left-[17px] top-10 h-[calc(100%-1.5rem)] w-0.5', done ? 'bg-success/50' : 'bg-line-strong')} aria-hidden />}
            <span
              className={cn(
                'z-10 mt-2 grid h-9 w-9 shrink-0 place-items-center rounded-full text-base font-bold',
                done && 'bg-success text-white',
                current && 'bg-grad-primary text-primary-fg shadow-button',
                !done && !current && 'bg-lavender text-muted',
              )}
              aria-hidden
            >
              {done ? <Check className="h-5 w-5" strokeWidth={3} /> : i + 1}
            </span>
            <div className={cn('flex-1 rounded-2xl px-3 py-2', current && 'bg-lavender')}>
              <p className={cn('font-bold', current ? 'text-accent' : 'text-ink', compact ? 'text-base' : 'text-[1.08rem]')}>
                {s.title}
                <span className="sr-only">{done ? ' (realizado)' : current ? ' (paso actual)' : ' (pendiente)'}</span>
              </p>
              {!compact && <p className="text-sm text-ink/75">{s.short}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function Faq({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <li className="rounded-2xl border border-line bg-surface">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((v) => !v)}
        className="flex min-h-[48px] w-full items-center justify-between gap-2 px-4 py-2 text-left font-medium hover:bg-lavender-light"
      >
        {q}
        <ChevronDown className={cn('h-5 w-5 shrink-0 text-accent transition-transform', open && 'rotate-180')} aria-hidden />
      </button>
      {open && (
        <p id={id} className="border-t border-line px-4 py-3 text-ink/85">
          {a}
        </p>
      )}
    </li>
  );
}

export function TramiteDetailPage() {
  const { id = '' } = useParams();
  const { getTramite, logTramite } = useAppData();
  const navigate = useNavigate();
  const { notify } = useToast();
  const t = getTramite(id);
  const [question, setQuestion] = useState('');
  const [faqOpen, setFaqOpen] = useState(true);
  useDocumentTitle(t ? `Especificación: ${t.name}` : 'Trámite no encontrado');

  if (!t) {
    return (
      <EmptyState icon={FileText} title="No encontramos este trámite" action={<ButtonLink to="/tramites">Volver a Mis trámites</ButtonLink>}>
        Puede que se haya eliminado. Revisa la lista de tus trámites.
      </EmptyState>
    );
  }

  const Icon = TRAMITE_ICONS[t.icon];
  const pct = progressOf(t.completedSteps, t.steps.length);
  const pending = t.steps.slice(t.completedSteps);
  const instructions = [
    `${t.name}. ${t.summary}`,
    `Requisitos: ${t.requirements.join(' ')}`,
    t.status === 'completado' ? 'Ya completaste todos los pasos.' : `Paso actual: ${t.steps[t.completedSteps].title}. ${t.steps[t.completedSteps].explanation}`,
  ].join(' ');

  const ask = (e: FormEvent) => {
    e.preventDefault();
    const q = question.trim();
    if (!q) return;
    navigate(`/asistente?q=${encodeURIComponent(`Sobre «${t.name}»: ${q}`)}&tramite=${t.id}`);
  };

  const saveAndExit = () => {
    logTramite(t.id, 'Guardaste el trámite para continuar más tarde.');
    notify('success', 'Trámite guardado', 'Puedes continuarlo cuando quieras desde «Mis trámites».');
    navigate('/tramites');
  };

  return (
    <div className="space-y-5">
      <Link to="/tramites" className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-line bg-surface px-5 font-semibold text-ink shadow-soft hover:border-soft">
        <ArrowLeft className="h-5 w-5" aria-hidden /> Mis trámites
      </Link>

      <header className="relative overflow-hidden rounded-4xl border border-line bg-grad-hero p-5 shadow-card sm:p-6">
        <div className="flex items-center gap-5">
          <span className="icon-tile h-20 w-20 rounded-3xl bg-surface shadow-soft" aria-hidden>
            <SquareCheckBig className="h-10 w-10" />
          </span>
          <div>
            <h1 className="text-[1.9rem] font-extrabold sm:text-[2.2rem]">Especificación del trámite</h1>
            <p className="text-lg text-ink/80">Aquí encontrarás toda la información y los pasos para completarlo con ayuda de IncluIA.</p>
          </div>
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[280px_minmax(0,1fr)] 2xl:grid-cols-[290px_minmax(0,1fr)_340px]">
        {/* Progreso */}
        <section aria-labelledby="progreso-h" className="rounded-4xl border border-line bg-surface p-5 shadow-card">
          <h2 id="progreso-h" className="text-xl font-bold">
            Progreso del trámite
          </h2>
          <p className="mt-2 text-lg">
            <span className="text-2xl font-extrabold text-accent">{pct}%</span> completado
          </p>
          <ProgressBar value={pct} className="mt-2" label={`Progreso de ${t.name}`} tone={t.status === 'completado' ? 'success' : 'primary'} />
          <StepTimeline t={t} />
        </section>

        {/* Información central */}
        <div className="space-y-5">
          <section aria-labelledby="tramite-nombre" className="rounded-4xl border border-line bg-surface p-5 shadow-card">
            <div className="flex flex-wrap items-start gap-4">
              <span className="icon-tile h-20 w-20 rounded-3xl" aria-hidden>
                <Icon className="h-10 w-10" strokeWidth={1.7} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 id="tramite-nombre" className="text-[1.5rem] font-extrabold leading-tight">
                  {t.name}
                </h2>
                <p className="mt-1 flex items-center gap-2 text-ink/80">
                  <Building2 className="h-5 w-5 shrink-0 text-muted" aria-hidden /> {t.institution}
                </p>
              </div>
              <StatusBadge status={t.status} />
            </div>
            <p className="mt-4 text-lg text-ink/85">{t.summary}</p>
            {!t.dataVerified && (
              <p className="mt-3 flex items-start gap-2 rounded-2xl bg-warning-bg px-4 py-2.5 text-sm text-ink">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
                <span>
                  Requisitos, documentos y tiempos son <strong>ejemplos de demostración</strong> sin verificar. Confírmalos en el portal oficial de la entidad.
                </span>
              </p>
            )}
          </section>

          <div className="grid gap-5 md:grid-cols-2">
            <section aria-labelledby="req-h" className="rounded-4xl border border-line bg-surface p-5 shadow-card">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 id="req-h" className="flex items-center gap-2.5 text-xl font-bold">
                  <ClipboardCheck className="h-7 w-7 text-accent" aria-hidden /> Requisitos
                </h3>
                {!t.dataVerified && <DemoBadge label="Ejemplo" />}
              </div>
              <ul className="space-y-2">
                {t.requirements.map((r) => (
                  <li key={r} className="flex items-start gap-2.5">
                    <Check className="mt-0.5 h-5 w-5 shrink-0 text-accent" strokeWidth={3} aria-hidden />
                    {r}
                  </li>
                ))}
              </ul>
            </section>
            <section aria-labelledby="doc-h" className="rounded-4xl border border-line bg-surface p-5 shadow-card">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 id="doc-h" className="flex items-center gap-2.5 text-xl font-bold">
                  <FolderOpen className="h-7 w-7 text-accent" aria-hidden /> Documentos necesarios
                </h3>
                {!t.dataVerified && <DemoBadge label="Ejemplo" />}
              </div>
              <ul className="space-y-3">
                {t.documents.map((d, i) => (
                  <li key={d.name} className="flex items-start gap-3">
                    <span className="icon-tile h-11 w-11 rounded-xl" aria-hidden>
                      {i === 0 ? <FileText className="h-5 w-5" /> : <Mail className="h-5 w-5" />}
                    </span>
                    <div>
                      <p className="font-semibold">{d.name}</p>
                      <p className="text-sm text-muted">{d.note}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
            <section className="flex items-center gap-4 rounded-4xl border border-line bg-surface p-5 shadow-card" aria-label="Tiempo estimado">
              <span className="icon-tile h-14 w-14" aria-hidden>
                <Clock3 className="h-7 w-7" />
              </span>
              <div>
                <h3 className="text-lg font-bold">Tiempo estimado</h3>
                <p className="text-lg">{t.estimatedTime}</p>
                {!t.dataVerified && <p className="text-xs text-muted">Estimación de ejemplo</p>}
              </div>
            </section>
            <section className="flex items-center gap-4 rounded-4xl border border-line bg-surface p-5 shadow-card" aria-label="Dificultad">
              <span className="icon-tile h-14 w-14" aria-hidden>
                <BarChart3 className="h-7 w-7" />
              </span>
              <div>
                <h3 className="text-lg font-bold">Dificultad</h3>
                <span className={cn('chip mt-1', t.difficulty === 'Baja' ? 'bg-success-bg text-success' : t.difficulty === 'Media' ? 'bg-warning-bg text-warning' : 'bg-danger-bg text-danger')}>
                  {t.difficulty}
                </span>
              </div>
            </section>
          </div>

          <section aria-labelledby="pasos-h" className="grid gap-5 rounded-4xl border border-line bg-surface p-5 shadow-card md:grid-cols-2">
            <div>
              <h3 id="pasos-h" className="mb-2 text-lg font-bold">
                Pasos realizados ({t.completedSteps})
              </h3>
              {t.completedSteps === 0 ? (
                <p className="text-muted">Aún no has confirmado ningún paso.</p>
              ) : (
                <ul className="space-y-1.5">
                  {t.steps.slice(0, t.completedSteps).map((s, i) => (
                    <li key={s.title} className="flex items-start gap-2">
                      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-success text-white" aria-hidden>
                        <Check className="h-4 w-4" strokeWidth={3} />
                      </span>
                      {i + 1}. {s.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div>
              <h3 className="mb-2 text-lg font-bold">Pasos pendientes ({pending.length})</h3>
              {pending.length === 0 ? (
                <p className="text-success">¡No quedan pasos pendientes!</p>
              ) : (
                <ul className="space-y-1.5">
                  {pending.map((s, i) => (
                    <li key={s.title} className="flex items-start gap-2">
                      <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lavender text-xs font-bold text-accent" aria-hidden>
                        {t.completedSteps + i + 1}
                      </span>
                      {s.title}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        {/* Asistente */}
        <aside aria-labelledby="asist-h" className="rounded-4xl border border-line bg-surface p-5 shadow-card lg:col-span-2 2xl:col-span-1">
          <h2 id="asist-h" className="flex items-center gap-2.5 text-[1.4rem] font-extrabold text-accent">
            <Sparkles className="h-7 w-7" aria-hidden /> Asistente inteligente
          </h2>
          <p className="mt-1 text-ink/80">¿Tienes dudas sobre este trámite? Pregúntame en lenguaje sencillo.</p>
          <div className="mt-4 flex items-start gap-3">
            <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-lavender text-accent" aria-hidden>
              <Bot className="h-8 w-8" />
            </span>
            <p className="rounded-3xl rounded-tl-lg bg-lavender-light px-4 py-3 text-ink">Puedo explicarte cada paso, aclarar requisitos o ayudarte si algo no se entiende.</p>
          </div>

          <form onSubmit={ask} className="mt-4 flex gap-2">
            <label htmlFor="pregunta-tramite" className="sr-only">
              Escribe tu pregunta sobre este trámite
            </label>
            <input id="pregunta-tramite" value={question} onChange={(e) => setQuestion(e.target.value)} className="field" placeholder="Escribe tu pregunta…" />
            <button type="submit" disabled={!question.trim()} className="grid h-12 w-14 shrink-0 place-items-center rounded-2xl bg-grad-primary text-primary-fg shadow-button disabled:opacity-50" aria-label="Preguntar al asistente">
              <SendHorizontal className="h-5 w-5" aria-hidden />
            </button>
          </form>

          <div className="mt-5 border-t border-line pt-4">
            <button type="button" aria-expanded={faqOpen} onClick={() => setFaqOpen((v) => !v)} className="flex min-h-[44px] w-full items-center justify-between gap-2 font-bold">
              <span className="flex items-center gap-2">
                <CircleHelp className="h-6 w-6 text-accent" aria-hidden /> Preguntas frecuentes
              </span>
              <ChevronDown className={cn('h-5 w-5 transition-transform', faqOpen && 'rotate-180')} aria-hidden />
            </button>
            {faqOpen && (
              <ul className="mt-2 space-y-2">
                {t.faqs.map((f) => (
                  <Faq key={f.q} {...f} />
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>

      {/* Acciones */}
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_auto] xl:items-center">
        <section className="flex items-start gap-4 rounded-4xl border border-line bg-grad-hero p-5 shadow-card" aria-labelledby="que-ocurre">
          <span className="icon-tile h-16 w-16 bg-surface" aria-hidden>
            <Info className="h-8 w-8" />
          </span>
          <div>
            <h2 id="que-ocurre" className="text-xl font-bold">
              ¿Qué ocurrirá al pulsar «Continuar trámite»?
            </h2>
            <p className="mt-1 text-ink/85">
              IncluIA te guiará paso a paso con instrucciones claras. Tú haces cada acción en el portal oficial y nos confirmas cuando esté hecha. Nunca marcaremos un paso como
              realizado sin tu confirmación.
            </p>
            {t.officialUrl && (
              <a href={t.officialUrl} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-[44px] items-center gap-2 font-semibold text-accent underline underline-offset-2">
                Ir al portal oficial ({new URL(t.officialUrl).hostname}) <ExternalLink className="h-4 w-4" aria-hidden />
                <span className="sr-only">(se abre en una pestaña nueva)</span>
              </a>
            )}
            {!t.officialUrl && <p className="mt-2 text-sm text-muted">Enlace al portal oficial: no disponible (cada entidad tiene su propia página).</p>}
          </div>
        </section>
        <div className="flex flex-col gap-3 sm:flex-row xl:flex-col 2xl:flex-row">
          <ButtonLink to={`/tramites/${t.id}/continuar`} size="lg" icon={ArrowRight}>
            {t.status === 'completado' ? 'Repasar trámite' : 'Continuar trámite'}
          </ButtonLink>
          <Button size="lg" variant="secondary" icon={Bookmark} onClick={saveAndExit}>
            Guardar y salir
          </Button>
          <SpeakButton text={instructions} speechKey={`tramite-${t.id}`} label="Escuchar instrucciones" size="lg" />
        </div>
      </div>
    </div>
  );
}
