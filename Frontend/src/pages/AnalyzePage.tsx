import {
  ArrowRight,
  Camera,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  Languages,
  ListChecks,
  Monitor,
  MousePointerClick,
  RefreshCw,
  ScanSearch,
  Search,
  Sparkles,
  Trash2,
  ArrowUp,
  Flag,
  type LucideIcon,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useId, useRef, useState, type DragEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Accent, Button, DemoNotice, HeroBanner, PrivacyNotice, SpeakButton } from '../components/ui';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useAppData } from '../contexts/AppDataContext';
import { useBackend } from '../contexts/BackendContext';
import { useToast } from '../contexts/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { analyzeScreen, FeatureUnavailableError, getFriendlyError, TRANSLATE_LANGUAGES, translateText } from '../services';
import type { AnalysisResult, AnalysisStep } from '../types';
import { cn } from '../utils/cn';
import { formatBytes } from '../utils/format';
import { canCaptureScreen, captureScreen, prepareImage, validateImage, type PreparedImage } from '../utils/image';

const STEP_ICONS: Record<NonNullable<AnalysisStep['icon']>, LucideIcon> = {
  monitor: Monitor,
  file: FileText,
  pointer: MousePointerClick,
  form: ListChecks,
  search: Search,
  alert: CircleAlert,
};

const KIND_LABEL = { boton: 'Botón', campo: 'Campo', enlace: 'Enlace', menu: 'Menú', texto: 'Texto', imagen: 'Imagen' } as const;

const resultToText = (r: AnalysisResult) =>
  [r.steps.map((s, i) => `Paso ${i + 1}. ${s.title} ${s.detail}`).join(' '), `Siguiente paso: ${r.nextAction}`].join(' ');

function UploadIllustration() {
  return (
    <div className="relative mx-auto h-28 w-44" aria-hidden>
      <div className="absolute inset-x-0 bottom-0 mx-auto h-16 w-56 -translate-x-6 rounded-full bg-lavender blur-xl" />
      <div className="absolute left-1/2 top-1 h-24 w-36 -translate-x-1/2 overflow-hidden rounded-xl border-2 border-soft bg-surface shadow-card">
        <div className="flex h-5 items-center gap-1 bg-grad-primary px-2">
          <span className="h-1.5 w-1.5 rounded-full bg-white" />
          <span className="h-1.5 w-1.5 rounded-full bg-white" />
          <span className="h-1.5 w-1.5 rounded-full bg-white" />
        </div>
        <div className="grid h-[calc(100%-1.25rem)] place-items-center bg-lavender-light">
          <ImageIcon className="h-10 w-10 text-soft" strokeWidth={1.6} />
        </div>
      </div>
      <span className="absolute -bottom-1 right-2 grid h-11 w-11 place-items-center rounded-full bg-grad-primary text-primary-fg shadow-button">
        <ArrowUp className="h-6 w-6" strokeWidth={2.6} />
      </span>
    </div>
  );
}

export function AnalyzePage() {
  useDocumentTitle('Analizar pantalla');
  const [params] = useSearchParams();
  const { notify } = useToast();
  const { isDemo } = useBackend();
  const { settings } = useAccessibility();
  const { analyses, createAnalysis, addAnalysisRound, updateAnalysis } = useAppData();

  const [image, setImage] = useState<PreparedImage | null>(null);
  const [goal, setGoal] = useState(params.get('goal') ?? '');
  const [loadingImg, setLoadingImg] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [lang, setLang] = useState<string>('en');
  const [translating, setTranslating] = useState(false);
  const [translated, setTranslated] = useState<string | null>(null);
  const [langMenu, setLangMenu] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const goalId = useId();

  const session = analyses.find((a) => a.id === sessionId);
  const round = session?.rounds.length ?? 0;

  useEffect(() => {
    if (result) resultRef.current?.focus();
  }, [result]);

  const loadFile = async (file?: File | null) => {
    if (!file) return;
    const err = validateImage(file);
    if (err) {
      setError(err);
      notify('error', 'No pudimos usar ese archivo', err);
      return;
    }
    setError(null);
    setLoadingImg(true);
    try {
      setImage(await prepareImage(file));
      setResult(null);
      setTranslated(null);
    } catch (e) {
      notify('error', 'No pudimos abrir la imagen', e instanceof Error ? e.message : undefined);
    } finally {
      setLoadingImg(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const onCapture = async () => {
    if (!canCaptureScreen()) {
      notify('warning', 'Tu navegador no permite capturar la pantalla', 'Toma la captura con tu teclado o teléfono y súbela con «Seleccionar archivo».');
      return;
    }
    try {
      const file = await captureScreen();
      await loadFile(file);
      notify('success', 'Captura tomada', 'Revisa que no se vean datos personales antes de analizarla.');
    } catch (e) {
      if (e instanceof DOMException && e.name === 'NotAllowedError') notify('info', 'Captura cancelada', 'No se compartió ninguna pantalla.');
      else notify('error', 'No pudimos tomar la captura', 'Inténtalo de nuevo o sube un archivo.');
    }
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    void loadFile(e.dataTransfer.files?.[0]);
  };

  const analyze = async () => {
    if (!image) return;
    setAnalyzing(true);
    setError(null);
    setTranslated(null);
    try {
      const context = (session?.rounds ?? []).map((r) => ({ goal: r.goal, summary: r.result.summary, nextAction: r.result.nextAction }));
      const res = await analyzeScreen({
        image: image.dataUrl,
        goal: goal.trim(),
        imageMeta: { name: image.name, width: image.width, height: image.height },
        context,
        language: settings.language,
      });
      setResult(res.data);
      let id = sessionId;
      if (!id) {
        id = createAnalysis(goal.trim());
        setSessionId(id);
      }
      addAnalysisRound(id, {
        imageName: image.name,
        imageMeta: `${formatBytes(image.size)} · ${image.width} × ${image.height}`,
        thumb: image.thumb,
        goal: goal.trim(),
        result: res.data,
      });
    } catch (e) {
      const msg = getFriendlyError(e);
      setError(msg);
      notify('error', 'No pudimos analizar la pantalla', msg);
    } finally {
      setAnalyzing(false);
    }
  };

  const continueNext = () => {
    setImage(null);
    setResult(null);
    setTranslated(null);
    notify('info', 'Muy bien, sigamos', 'Sube una nueva captura cuando hayas hecho el paso. Conservaremos el contexto de tu actividad.');
    document.getElementById('zona-carga')?.focus();
  };

  const finish = () => {
    if (sessionId) updateAnalysis(sessionId, { status: 'completada' });
    setSessionId(null);
    setImage(null);
    setResult(null);
    setTranslated(null);
    setGoal('');
    notify('success', 'Actividad terminada', 'La guardamos en tu historial.');
  };

  const translate = async (code: string) => {
    if (!result) return;
    setLang(code);
    setLangMenu(false);
    setTranslating(true);
    try {
      const res = await translateText(resultToText(result), code);
      setTranslated(res.data);
    } catch (e) {
      if (e instanceof FeatureUnavailableError) notify('info', 'Traducción no disponible en modo demostración', e.message);
      else notify('error', 'No pudimos traducir', getFriendlyError(e));
    } finally {
      setTranslating(false);
    }
  };

  return (
    <div className="space-y-6">
      <HeroBanner
        badge={{ icon: ImageIcon, label: 'Analizar pantalla' }}
        title={
          <>
            Analiza una pantalla y recibe una <Accent>explicación simple y paso a paso.</Accent>
          </>
        }
        description="Sube una captura de pantalla de un sitio web, una aplicación o un trámite, y te explicamos qué ves y qué hacer después."
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)]">
        {/* ---------- Columna izquierda: carga ---------- */}
        <section aria-labelledby="carga-titulo" className="space-y-5 rounded-4xl border border-line bg-surface p-5 shadow-card sm:p-6">
          {session && (
            <div className="rounded-2xl border border-line bg-lavender-light p-4" role="status">
              <p className="flex items-center gap-2 font-bold text-accent">
                <Flag className="h-5 w-5" aria-hidden /> Actividad en curso · Captura {round + (result ? 0 : 1)}
              </p>
              <p className="mt-1 text-sm text-ink">
                Objetivo: «{session.goal || 'entender la pantalla'}». {round} captura(s) analizada(s). Conservamos el contexto de los pasos anteriores.
              </p>
            </div>
          )}

          <div
            id="zona-carga"
            tabIndex={-1}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={onDrop}
            className={cn(
              'flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed px-5 py-7 text-center transition-colors',
              dragOver ? 'border-primary bg-lavender' : 'border-line-strong bg-surface-muted',
            )}
          >
            <UploadIllustration />
            <h2 id="carga-titulo" className="mt-2 text-[1.6rem] font-extrabold">
              {round > 0 && !image ? 'Sube la siguiente captura' : 'Sube una captura de pantalla'}
            </h2>
            <p className="text-muted">Arrastra y suelta una imagen aquí, o elige una opción para subirla. Formatos: PNG o JPEG (máx. 10 MB).</p>
            <input ref={fileRef} type="file" accept="image/png,image/jpeg" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void loadFile(e.target.files?.[0])} />
            <div className="mt-2 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row">
              <Button size="lg" icon={FolderOpen} onClick={() => fileRef.current?.click()} loading={loadingImg} loadingText="Cargando…">
                Seleccionar archivo
              </Button>
              <Button size="lg" variant="secondary" icon={Camera} onClick={() => void onCapture()} disabled={!canCaptureScreen()} title={canCaptureScreen() ? undefined : 'No disponible en este navegador'}>
                Tomar captura
              </Button>
            </div>
          </div>

          <PrivacyNotice />

          {image && (
            <div>
              <p className="mb-2 flex items-center gap-2 text-lg font-bold">
                <CheckCircle2 className="h-6 w-6 text-success" aria-hidden /> Captura cargada
              </p>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <img src={image.dataUrl} alt={`Vista previa de ${image.name}`} className="max-h-48 w-full rounded-2xl border border-line object-contain shadow-soft sm:w-72" />
                <div className="min-w-0 space-y-2">
                  <p className="break-all text-lg font-semibold">{image.name}</p>
                  <p className="text-muted">
                    {formatBytes(image.size)} · {image.width} × {image.height}
                  </p>
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" icon={RefreshCw} onClick={() => fileRef.current?.click()}>
                      Reemplazar
                    </Button>
                    <Button
                      size="sm"
                      variant="danger-outline"
                      icon={Trash2}
                      onClick={() => {
                        setImage(null);
                        setResult(null);
                      }}
                    >
                      Eliminar
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div>
            <label htmlFor={goalId} className="label text-base">
              ¿Qué necesitas hacer en esta pantalla?
            </label>
            <textarea
              id={goalId}
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              rows={2}
              placeholder="Por ejemplo: quiero pedir una cita, no sé qué botón pulsar…"
              className="field resize-y py-3"
            />
          </div>

          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-2xl bg-danger-bg px-4 py-3 text-danger">
              <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
              {error}
            </p>
          )}

          <Button size="lg" fullWidth icon={ScanSearch} onClick={() => void analyze()} disabled={!image} loading={analyzing} loadingText="Analizando tu pantalla…">
            {round > 0 ? 'Analizar nueva captura' : 'Analizar pantalla'}
          </Button>
          {!image && <p className="-mt-3 text-center text-sm text-muted">Primero sube una captura para poder analizarla.</p>}
        </section>

        {/* ---------- Columna derecha: explicación ---------- */}
        <section
          aria-labelledby="explicacion-titulo"
          ref={resultRef}
          tabIndex={-1}
          className="flex flex-col rounded-4xl border border-line bg-surface p-5 shadow-card focus:outline-none sm:p-6"
        >
          <div className="mb-4 flex items-start gap-3">
            <Sparkles className="mt-1 h-9 w-9 shrink-0 text-accent" aria-hidden />
            <div>
              <h2 id="explicacion-titulo" className="text-[1.6rem] font-extrabold text-accent">
                Explicación paso a paso
              </h2>
              <p className="text-lg text-ink/80">Esto es lo que muestra la pantalla y lo que puedes hacer:</p>
            </div>
          </div>

          <div aria-live="polite" aria-busy={analyzing} className="flex flex-1 flex-col">
            {analyzing && (
              <div className="space-y-3" role="status">
                <span className="sr-only">Analizando la captura, espera un momento.</span>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex animate-pulse gap-4">
                    <span className="h-10 w-10 rounded-full bg-lavender" />
                    <div className="flex-1 space-y-2 rounded-2xl border border-line p-4">
                      <div className="h-4 w-2/3 rounded bg-lavender" />
                      <div className="h-3 w-full rounded bg-lavender-light" />
                    </div>
                  </div>
                ))}
              </div>
            )}

            {!analyzing && !result && (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-line-strong bg-surface-muted p-8 text-center">
                <ScanSearch className="h-12 w-12 text-soft" aria-hidden />
                <p className="text-lg font-semibold">Aquí verás la explicación de tu pantalla.</p>
                <p className="max-w-sm text-muted">Sube una captura, cuéntanos qué necesitas y pulsa «Analizar pantalla».</p>
              </div>
            )}

            <AnimatePresence>
              {!analyzing && result && (
                <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-1 flex-col gap-4">
                  {result.demo && <DemoNotice>{result.summary}</DemoNotice>}
                  {!result.demo && <p className="text-ink/90">{result.summary}</p>}

                  <ol className="relative space-y-3">
                    <span className="absolute bottom-6 left-5 top-6 w-0.5 bg-lavender" aria-hidden />
                    {result.steps.map((s, i) => {
                      const Icon = STEP_ICONS[s.icon ?? 'monitor'];
                      return (
                        <li key={i} className="relative flex items-start gap-4">
                          <span className="z-10 mt-3 grid h-10 w-10 shrink-0 place-items-center rounded-full bg-lavender text-lg font-extrabold text-accent ring-4 ring-surface">{i + 1}</span>
                          <div className="flex flex-1 items-start gap-4 rounded-2xl border border-line bg-surface p-4 shadow-soft">
                            <span className="icon-tile h-12 w-12 rounded-xl" aria-hidden>
                              <Icon className="h-6 w-6" />
                            </span>
                            <div>
                              <p className="text-lg font-bold">{s.title}</p>
                              <p className="text-ink/80">{s.detail}</p>
                            </div>
                          </div>
                        </li>
                      );
                    })}
                  </ol>

                  {result.elements.length > 0 && (
                    <div>
                      <h3 className="mb-2 font-bold">{result.demo ? 'Elementos típicos (ejemplo)' : 'Elementos que encontramos'}</h3>
                      <ul className="flex flex-wrap gap-2">
                        {result.elements.map((el) => (
                          <li key={el.label} className="rounded-2xl border border-line bg-lavender-light px-3 py-2 text-sm" title={el.description}>
                            <span className="font-bold text-accent">{KIND_LABEL[el.kind]}:</span> {el.label}
                            {el.description && <span className="block text-muted">{el.description}</span>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="flex items-center gap-4 rounded-3xl border border-line bg-grad-hero p-4 sm:p-5">
                    <MousePointerClick className="h-10 w-10 shrink-0 text-accent" aria-hidden />
                    <span className="h-12 w-px bg-line-strong" aria-hidden />
                    <p className="text-lg">
                      <strong className="text-accent">Siguiente paso:</strong> {result.nextAction}
                    </p>
                  </div>

                  {translated && (
                    <div className="rounded-2xl border border-line p-4" lang={lang}>
                      <p className="mb-1 flex items-center gap-2 font-bold text-accent">
                        <Languages className="h-5 w-5" aria-hidden /> Traducción ({TRANSLATE_LANGUAGES.find((l) => l.code === lang)?.label})
                      </p>
                      <p>{translated}</p>
                    </div>
                  )}

                  <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
                    <SpeakButton text={resultToText(result)} speechKey="analysis" size="lg" />
                    <div className="relative">
                      <Button
                        variant="secondary"
                        size="lg"
                        icon={Languages}
                        iconRight={ChevronDown}
                        loading={translating}
                        loadingText="Traduciendo…"
                        onClick={() => setLangMenu((v) => !v)}
                        aria-expanded={langMenu}
                        aria-haspopup="menu"
                      >
                        Traducir
                      </Button>
                      {langMenu && (
                        <ul role="menu" className="absolute bottom-full left-0 z-20 mb-2 w-56 rounded-2xl border border-line bg-surface p-1.5 shadow-card">
                          {TRANSLATE_LANGUAGES.map((l) => (
                            <li key={l.code} role="none">
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => void translate(l.code)}
                                onKeyDown={(e) => e.key === 'Escape' && setLangMenu(false)}
                                className="flex min-h-[44px] w-full items-center rounded-xl px-3 text-left font-medium hover:bg-lavender-light"
                              >
                                {l.label}
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                    <Button size="lg" iconRight={ArrowRight} onClick={continueNext} className="sm:ml-auto">
                      Continuar
                    </Button>
                  </div>
                  <button type="button" onClick={finish} className="min-h-[44px] self-end text-sm font-semibold text-accent underline underline-offset-2">
                    Ya terminé, cerrar esta actividad
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {isDemo && !result && !analyzing && (
            <DemoNotice className="mt-4">El análisis real de imágenes requiere el servidor de IA. Sin él, verás una explicación de ejemplo claramente marcada.</DemoNotice>
          )}
        </section>
      </div>
    </div>
  );
}
