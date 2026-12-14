import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  CircleCheckBig,
  Download,
  Home,
  ImagePlus,
  LifeBuoy,
  Lightbulb,
  ListChecks,
  MessageCircle,
  ScanSearch,
  Trash2,
  Undo2,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MockScreen } from '../components/tramites/MockScreen';
import { TRAMITE_ICONS } from '../components/tramites/tramiteIcons';
import { Button, ButtonLink, ConfirmDialog, DemoNotice, EmptyState, Modal, PrivacyNotice, ProgressBar, SpeakButton } from '../components/ui';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useAppData } from '../contexts/AppDataContext';
import { useToast } from '../contexts/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { progressOf } from '../hooks/useHistory';
import { analyzeScreen, getFriendlyError } from '../services';
import type { AnalysisResult, Tramite } from '../types';
import { downloadText, slugify } from '../utils/download';
import { formatBytes, formatDateTime } from '../utils/format';
import { prepareImage, validateImage, type PreparedImage } from '../utils/image';

export const buildTramiteSummary = (t: Tramite) =>
  [
    `RESUMEN DEL TRÁMITE — IncluIA`,
    `================================`,
    `Trámite: ${t.name}`,
    `Entidad: ${t.institution}`,
    `Estado: ${t.status === 'completado' ? 'Completado' : t.status === 'en_progreso' ? 'En progreso' : 'Pendiente'}`,
    `Progreso: ${progressOf(t.completedSteps, t.steps.length)}% (${t.completedSteps} de ${t.steps.length} pasos)`,
    '',
    'Pasos:',
    ...t.steps.map((s, i) => `  ${i < t.completedSteps ? '[x]' : '[ ]'} ${i + 1}. ${s.title} — ${s.short}`),
    '',
    'Actividad:',
    ...t.log.map((l) => `  - ${formatDateTime(l.at)}: ${l.text}`),
    '',
    t.dataVerified ? '' : 'Nota: los requisitos y tiempos son ejemplos de demostración, no información oficial.',
    `Generado el ${formatDateTime(new Date().toISOString())}.`,
  ].join('\n');

function CompletionView({ t, onReview }: { t: Tramite; onReview: () => void }) {
  const Icon = TRAMITE_ICONS[t.icon];
  return (
    <motion.section initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} className="mx-auto max-w-3xl space-y-6 rounded-4xl border border-line bg-surface p-6 text-center shadow-card sm:p-10" aria-labelledby="fin-h">
      <span className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-success-bg text-success">
        <CircleCheckBig className="h-14 w-14" aria-hidden />
      </span>
      <div>
        <h1 id="fin-h" className="text-[2rem] font-extrabold">
          ¡Trámite completado!
        </h1>
        <p className="mt-2 flex items-center justify-center gap-2 text-lg text-ink/80">
          <Icon className="h-6 w-6 text-accent" aria-hidden /> {t.name}
        </p>
        <p className="mt-2 text-muted">Confirmaste todos los pasos. ¡Muy bien hecho! Guarda el comprobante que te dio la entidad.</p>
      </div>
      <div className="rounded-3xl border border-line bg-lavender-light p-5 text-left">
        <h2 className="mb-3 text-lg font-bold">Resumen de los pasos realizados</h2>
        <ol className="space-y-2">
          {t.steps.map((s, i) => {
            const entry = [...t.log].reverse().find((l) => l.text.startsWith(`Paso ${i + 1} `));
            return (
              <li key={s.title} className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-success" aria-hidden />
                <span>
                  <strong>
                    {i + 1}. {s.title}
                  </strong>
                  <span className="block text-sm text-muted">{entry ? `Confirmado: ${formatDateTime(entry.at)}` : s.short}</span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
      <div className="flex flex-col justify-center gap-3 sm:flex-row sm:flex-wrap">
        <Button icon={Download} variant="secondary" onClick={() => downloadText(`resumen-${slugify(t.name)}.txt`, buildTramiteSummary(t))}>
          Descargar resumen
        </Button>
        <Button icon={ListChecks} variant="secondary" onClick={onReview}>
          Repasar los pasos
        </Button>
        <ButtonLink to="/tramites" icon={Home}>
          Volver a Mis trámites
        </ButtonLink>
      </div>
    </motion.section>
  );
}

export function TramiteGuidePage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const { getTramite, confirmStep, undoStep, logTramite, usingDemoData } = useAppData();
  const { settings } = useAccessibility();
  const { notify } = useToast();
  const t = getTramite(id);
  useDocumentTitle(t ? `Paso a paso: ${t.name}` : 'Trámite no encontrado');

  const [view, setView] = useState(() => (t ? Math.min(t.completedSteps, t.steps.length - 1) : 0));
  const [reviewing, setReviewing] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [savingStep, setSavingStep] = useState(false);
  const savingRef = useRef(false);
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);

  useEffect(() => {
    setImage(null);
    setAnalysis(null);
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    titleRef.current?.focus();
  }, [view]);

  if (!t) {
    return (
      <EmptyState icon={ListChecks} title="No encontramos este trámite" action={<ButtonLink to="/tramites">Volver a Mis trámites</ButtonLink>}>
        Puede que se haya eliminado.
      </EmptyState>
    );
  }

  if (t.status === 'completado' && !reviewing) {
    return (
      <CompletionView
        t={t}
        onReview={() => {
          setReviewing(true);
          setView(0);
        }}
      />
    );
  }

  const total = t.steps.length;
  const step = t.steps[view];
  const isDone = view < t.completedSteps;
  const isCurrent = view === t.completedSteps;
  const isLast = view === total - 1;
  const pct = progressOf(t.completedSteps, total);

  const confirmCurrent = async () => {
    if (savingRef.current) return;
    if (isLast) { setConfirmFinish(true); return; }
    savingRef.current = true;
    setSavingStep(true);
    try {
      if (await confirmStep(t.id)) {
        notify('success', `Paso ${view + 1} confirmado`, '¡Muy bien! Vamos con el siguiente.');
        setView(view + 1);
      }
    } finally { savingRef.current = false; setSavingStep(false); }
  };

  const finish = async () => {
    if (savingRef.current) return;
    savingRef.current = true;
    setSavingStep(true);
    try {
      if (await confirmStep(t.id)) {
        setConfirmFinish(false);
        setReviewing(false);
      }
    } finally { savingRef.current = false; setSavingStep(false); }
  };

  const saveAndExit = () => {
    logTramite(t.id, `Guardaste el trámite en el paso ${Math.min(t.completedSteps + 1, total)}.`);
    notify('success', 'Progreso guardado', 'Puedes continuar cuando quieras desde «Mis trámites».');
    navigate('/tramites');
  };

  const pick = async (file?: File) => {
    if (!file) return;
    const err = validateImage(file);
    if (err) return notify('error', 'No pudimos usar esa imagen', err);
    try {
      setImage(await prepareImage(file));
      setAnalysis(null);
    } catch {
      notify('error', 'No pudimos abrir la imagen');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const analyze = async () => {
    if (!image) return;
    setAnalyzing(true);
    try {
      const res = await analyzeScreen({
        image: image.dataUrl,
        goal: `Trámite: ${t.name}. Paso ${view + 1}: ${step.title}. ${step.short}`,
        imageMeta: { name: image.name, width: image.width, height: image.height },
        context: t.steps.slice(0, t.completedSteps).map((s) => ({ goal: s.title, summary: 'Paso confirmado por el usuario', nextAction: s.short })),
        language: settings.language,
      });
      setAnalysis(res.data);
    } catch (e) {
      notify('error', 'No pudimos revisar la captura', getFriendlyError(e));
    } finally {
      setAnalyzing(false);
    }
  };

  const stepText = `Paso ${view + 1} de ${total}. ${step.title}. ${step.explanation} ${(step.tips ?? []).join(' ')}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={`/tramites/${t.id}`} className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-line bg-surface px-5 font-semibold shadow-soft hover:border-soft">
          <ArrowLeft className="h-5 w-5" aria-hidden /> Especificación del trámite
        </Link>
        <Button variant="secondary" icon={Bookmark} onClick={saveAndExit}>
          Guardar y salir
        </Button>
      </div>

      {/* Encabezado de progreso */}
      <section className="rounded-4xl border border-line bg-grad-hero p-5 shadow-card sm:p-6" aria-label="Progreso">
        <p className="text-lg font-semibold text-accent">{t.name}</p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-2">
          <p className="text-[1.7rem] font-extrabold">
            Paso {view + 1} <span className="text-ink/60">de {total}</span>
          </p>
          <p className="text-lg">
            <strong className="text-accent">{pct}%</strong> completado · {t.completedSteps} paso(s) confirmado(s)
          </p>
        </div>
        <ProgressBar value={pct} className="mt-3" label="Progreso del trámite" />
        <ol className="mt-4 flex gap-2" aria-label="Pasos">
          {t.steps.map((s, i) => (
            <li key={s.title} className="flex-1">
              <button
                type="button"
                onClick={() => i <= t.completedSteps && setView(i)}
                disabled={i > t.completedSteps}
                aria-current={i === view ? 'step' : undefined}
                aria-label={`Paso ${i + 1}: ${s.title}${i < t.completedSteps ? ', realizado' : i === t.completedSteps ? ', actual' : ', bloqueado hasta completar los anteriores'}`}
                className={`h-3 w-full rounded-full transition-colors disabled:cursor-not-allowed ${
                  i < t.completedSteps ? 'bg-success' : i === t.completedSteps ? 'bg-primary' : 'bg-line-strong'
                } ${i === view ? 'ring-4 ring-soft/60' : ''}`}
              />
            </li>
          ))}
        </ol>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
        {/* Explicación del paso */}
        <motion.section key={view} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="space-y-5 rounded-4xl border border-line bg-surface p-5 shadow-card sm:p-6" aria-labelledby="paso-titulo">
          <div className="flex flex-wrap items-center gap-3">
            <span className="grid h-14 w-14 place-items-center rounded-2xl bg-grad-primary text-2xl font-extrabold text-primary-fg shadow-button" aria-hidden>
              {view + 1}
            </span>
            <h1 id="paso-titulo" ref={titleRef} tabIndex={-1} className="flex-1 text-[1.8rem] font-extrabold leading-tight focus:outline-none">
              {step.title}
            </h1>
            {isDone && (
              <span className="chip bg-success-bg text-success">
                <CheckCircle2 className="h-4 w-4" aria-hidden /> Ya realizado
              </span>
            )}
          </div>
          <p className="text-[1.3rem] leading-relaxed text-ink">{step.explanation}</p>
          {step.tips && (
            <ul className="space-y-2 rounded-2xl bg-lavender-light p-4">
              {step.tips.map((tip) => (
                <li key={tip} className="flex items-start gap-2">
                  <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
                  {tip}
                </li>
              ))}
            </ul>
          )}
          <SpeakButton text={stepText} speechKey={`guide-${t.id}-${view}`} size="lg" />
          <MockScreen type={step.mock} title={step.title} />
        </motion.section>

        {/* Captura y acciones */}
        <div className="space-y-5">
          <section className="space-y-4 rounded-4xl border border-line bg-surface p-5 shadow-card sm:p-6" aria-labelledby="captura-h">
            <h2 id="captura-h" className="flex items-center gap-2 text-xl font-bold">
              <ImagePlus className="h-6 w-6 text-accent" aria-hidden /> ¿Tienes dudas? Adjunta una captura
            </h2>
            <p className="text-ink/80">Sube una foto de lo que ves ahora y te diremos si vas bien en este paso.</p>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void pick(e.target.files?.[0])} />
            {!image ? (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void pick(e.dataTransfer.files?.[0]);
                }}
                className="flex min-h-[120px] w-full flex-col items-center justify-center gap-2 rounded-3xl border-2 border-dashed border-line-strong bg-surface-muted p-4 text-center hover:border-primary hover:bg-lavender-light"
              >
                <ImagePlus className="h-8 w-8 text-accent" aria-hidden />
                <span className="font-semibold">Seleccionar o arrastrar una captura (PNG o JPEG)</span>
              </button>
            ) : (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <img src={image.thumb} alt={`Captura adjunta: ${image.name}`} className="h-28 w-full rounded-2xl border border-line object-cover sm:w-44" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{image.name}</p>
                  <p className="text-sm text-muted">{formatBytes(image.size)}</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <Button size="sm" icon={ScanSearch} loading={analyzing} loadingText="Revisando…" onClick={() => void analyze()}>
                      Revisar captura
                    </Button>
                    <Button size="sm" variant="danger-outline" icon={Trash2} onClick={() => setImage(null)}>
                      Quitar
                    </Button>
                  </div>
                </div>
              </div>
            )}
            <PrivacyNotice />
            {analysis && (
              <div className="space-y-2 rounded-2xl border border-line p-4" aria-live="polite">
                {analysis.demo && <DemoNotice>Respuesta de ejemplo: la imagen no se analizó de verdad.</DemoNotice>}
                <ol className="list-decimal space-y-1 pl-5">
                  {analysis.steps.map((s) => (
                    <li key={s.title}>
                      <strong>{s.title}</strong> {s.detail}
                    </li>
                  ))}
                </ol>
                <p>
                  <strong className="text-accent">Siguiente paso:</strong> {analysis.nextAction}
                </p>
              </div>
            )}
          </section>

          <section className="rounded-4xl border border-line bg-surface p-5 shadow-card sm:p-6" aria-label="Acciones del paso">
            {isCurrent ? (
              <p className="mb-4 text-lg">
                Cuando hayas hecho este paso en el portal, pulsa <strong>«Ya lo hice, continuar»</strong>.
              </p>
            ) : (
              <p className="mb-4 text-lg">Estás repasando un paso que ya confirmaste.</p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {isCurrent ? (
                <Button size="lg" icon={CheckCircle2} onClick={confirmCurrent} loading={savingStep} className="sm:col-span-2">
                  {isLast ? 'Ya lo hice, terminar' : 'Ya lo hice, continuar'}
                </Button>
              ) : (
                <Button size="lg" iconRight={ArrowRight} onClick={() => setView(Math.min(t.completedSteps, total - 1))} className="sm:col-span-2">
                  {t.status === 'completado' ? 'Ver resumen final' : 'Ir al paso actual'}
                </Button>
              )}
              <Button size="lg" variant="secondary" icon={ArrowLeft} onClick={() => setView(view - 1)} disabled={view === 0}>
                Anterior
              </Button>
              <Button size="lg" variant="soft" icon={LifeBuoy} onClick={() => setHelpOpen(true)}>
                Necesito ayuda
              </Button>
            </div>
            {t.status === 'completado' && reviewing && view === total - 1 && (
              <Button className="mt-3" fullWidth variant="ghost" onClick={() => setReviewing(false)}>
                Volver al resumen final
              </Button>
            )}
            {usingDemoData && isDone && view === t.completedSteps - 1 && (
              <button type="button" onClick={() => { undoStep(t.id); setReviewing(false); }} className="mt-3 inline-flex min-h-[44px] items-center gap-2 text-sm font-semibold text-accent underline underline-offset-2">
                <Undo2 className="h-4 w-4" aria-hidden /> Marcar este paso como no realizado
              </button>
            )}
          </section>
        </div>
      </div>

      {/* Ayuda */}
      <Modal open={helpOpen} onClose={() => setHelpOpen(false)} title="¿Cómo te podemos ayudar?" description={`Paso ${view + 1}: ${step.title}`}>
        <div className="space-y-4">
          <div className="rounded-2xl bg-lavender-light p-4">
            <p className="font-bold">Recuerda:</p>
            <p>{step.explanation}</p>
          </div>
          <ul className="space-y-2 text-ink/85">
            <li>• Ve despacio: no pasa nada si tardas.</li>
            <li>• Si la página se ve diferente, sube una captura y la revisamos.</li>
            <li>• Si te pide una contraseña, escríbela solo en el portal oficial.</li>
          </ul>
          <div className="grid gap-2 sm:grid-cols-2">
            <ButtonLink to={`/asistente?q=${encodeURIComponent(`Necesito ayuda con «${t.name}», paso ${view + 1}: ${step.title}.`)}&tramite=${t.id}`} icon={MessageCircle}>
              Preguntar al asistente
            </ButtonLink>
            <Button
              variant="secondary"
              icon={ImagePlus}
              onClick={() => {
                setHelpOpen(false);
                fileRef.current?.click();
              }}
            >
              Subir una captura
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={confirmFinish}
        title="¿Terminaste el trámite?"
        message={
          <>
            Confirma solo si ya completaste el último paso en el portal oficial y viste el mensaje de confirmación de la entidad.
            <span className="mt-2 block text-base text-muted">IncluIA no puede comprobarlo por ti.</span>
          </>
        }
        confirmLabel="Sí, ya lo terminé"
        cancelLabel="Todavía no"
        onConfirm={finish}
        onCancel={() => { if (!savingRef.current) setConfirmFinish(false); }}
      />
    </div>
  );
}
