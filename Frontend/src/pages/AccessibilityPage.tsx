import { Eye, Gauge, Globe, Image, Keyboard, ListChecks, Moon, Rabbit, RotateCcw, Sparkles, Turtle, Type, UserRound, Volume2, Wind, type LucideIcon } from 'lucide-react';
import { useId, useState, type ReactNode } from 'react';
import { Accent, Button, ConfirmDialog, ContrastIcon, HeroBanner, LogoMark, SeniorsIllustration, Select, Toggle } from '../components/ui';
import { DEFAULT_SETTINGS, FONT_SCALES, useAccessibility } from '../contexts/AccessibilityContext';
import { useToast } from '../contexts/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useSpeech } from '../hooks/useSpeech';
import type { VoiceLang } from '../types';
import { cn } from '../utils/cn';

const speedLabel = (r: number) => (r <= 0.75 ? 'Lenta' : r <= 0.9 ? 'Pausada' : r <= 1.1 ? 'Normal' : r <= 1.3 ? 'Rápida' : 'Muy rápida');

function SettingCard({
  icon: Icon,
  title,
  description,
  control,
  children,
  className,
  id,
}: {
  icon: LucideIcon | ((p: { className?: string }) => JSX.Element);
  title: string;
  description: string;
  control?: ReactNode;
  children?: ReactNode;
  className?: string;
  id?: string;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className={cn('rounded-4xl border border-line bg-surface p-5 shadow-card', className)}>
      <div className="flex items-start gap-4">
        <span className="icon-tile h-14 w-14" aria-hidden>
          <Icon className="h-7 w-7" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 id={`${id}-h`} className="text-[1.2rem] font-bold leading-tight">
            {title}
          </h2>
          <p className="mt-0.5 text-[0.95rem] text-ink/75">{description}</p>
        </div>
        {control}
      </div>
      {children && <div className="mt-4">{children}</div>}
    </section>
  );
}

const AAIcon = () => (
  <span className="font-extrabold leading-none text-accent">
    <span className="text-base">A</span>
    <span className="text-2xl">A</span>
  </span>
);

function Preview() {
  return (
    <section aria-labelledby="preview-h" className="rounded-4xl border border-line bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between gap-2">
        <h2 id="preview-h" className="flex items-center gap-2.5 text-[1.4rem] font-extrabold">
          <Eye className="h-8 w-8 text-accent" aria-hidden /> Vista previa
        </h2>
        <span className="chip border border-line bg-surface text-success">
          <span className="h-2.5 w-2.5 rounded-full bg-success" aria-hidden /> En tiempo real
        </span>
      </div>
      <p className="mt-1 text-center text-muted">Así se verá la plataforma con tus ajustes actuales.</p>

      <div className="mt-4 overflow-hidden rounded-3xl border border-line bg-app shadow-soft" aria-hidden>
        <div className="flex items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2">
          <span className="flex items-center gap-1 font-extrabold text-ink">
            <LogoMark className="h-6 w-6" />
            <span>
              Inclu<span className="text-accent">IA</span>
            </span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="rounded-full border border-line px-2 py-0.5 text-xs font-bold text-accent">AA</span>
            <span className="grid h-6 w-6 place-items-center rounded-full border border-line text-accent">
              <ContrastIcon className="h-3.5 w-3.5" />
            </span>
            <span className="grid h-6 w-6 place-items-center rounded-full bg-lavender text-accent">
              <UserRound className="h-3.5 w-3.5" />
            </span>
          </span>
        </div>
        <div className="relative min-h-[150px] overflow-hidden bg-grad-hero p-4">
          <SeniorsIllustration className="absolute bottom-0 right-0 h-full w-[60%]" />
          <p className="relative max-w-[60%] text-[1.35rem] font-extrabold leading-tight text-ink">
            La tecnología, más fácil <Accent>para todos.</Accent>
          </p>
        </div>
        <div className="grid grid-cols-3 gap-2 p-3">
          {[
            { icon: Image, label: 'Analizar una pantalla' },
            { icon: ListChecks, label: 'Realizar un trámite' },
            { icon: Volume2, label: 'Leer y comprender' },
          ].map((x) => (
            <div key={x.label} className="flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-surface p-2 text-center shadow-soft">
              <x.icon className="h-7 w-7 text-accent" />
              <span className="text-[0.8rem] font-bold leading-tight text-ink">{x.label}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AccessibilityPage() {
  useDocumentTitle('Opciones de accesibilidad');
  const { settings, update, toggle, reset } = useAccessibility();
  const { notify } = useToast();
  const speech = useSpeech();
  const [confirmReset, setConfirmReset] = useState(false);
  const fontId = useId();
  const speedId = useId();
  const fontIndex = FONT_SCALES.indexOf(settings.fontScale) === -1 ? 1 : FONT_SCALES.indexOf(settings.fontScale);
  const isDefault = JSON.stringify(settings) === JSON.stringify(DEFAULT_SETTINGS);

  const testVoice = () => {
    if (!speech.supported) return notify('warning', 'Tu navegador no puede leer en voz alta');
    speech.speak('Hola. Así sonará la lectura en voz alta de IncluIA, a la velocidad que elegiste.', 'test-voice');
  };

  return (
    <div className="space-y-6">
      <HeroBanner
        badge={{ icon: Sparkles, label: 'Configuración' }}
        title={
          <>
            Opciones de <Accent>accesibilidad</Accent>
          </>
        }
        description="Personaliza IncluIA para que se adapte a tus necesidades. Haz la plataforma más cómoda, clara y fácil de usar para ti."
      />

      <div className="grid gap-5 2xl:grid-cols-[minmax(0,1fr)_400px]">
        <div className="grid gap-5 md:grid-cols-2">
          <SettingCard id="tamano" icon={AAIcon} title="Tamaño de letra" description="Ajusta el tamaño del texto en toda la plataforma.">
            <div className="flex items-center gap-3">
              <span className="text-lg font-bold text-accent" aria-hidden>
                A
              </span>
              <label htmlFor={fontId} className="sr-only">
                Tamaño de letra
              </label>
              <input
                id={fontId}
                type="range"
                min={0}
                max={FONT_SCALES.length - 1}
                step={1}
                value={fontIndex}
                onChange={(e) => update({ fontScale: FONT_SCALES[Number(e.target.value)] })}
                aria-valuetext={`${Math.round(settings.fontScale * 100)} por ciento`}
                className="h-11 w-full cursor-pointer accent-[rgb(var(--primary))]"
              />
              <span className="text-3xl font-bold text-accent" aria-hidden>
                A
              </span>
            </div>
            <p className="rounded-2xl bg-lavender-light px-4 py-3 text-center text-ink">
              Así se verá el texto con el tamaño seleccionado. <strong>({Math.round(settings.fontScale * 100)}%)</strong>
            </p>
          </SettingCard>

          <SettingCard
            id="contraste"
            icon={ContrastIcon}
            title="Alto contraste"
            description="Aumenta el contraste de colores para una mejor legibilidad."
            control={<Toggle checked={settings.highContrast} onChange={() => toggle('highContrast')} label="Alto contraste" />}
          >
            <p className="mx-auto w-fit rounded-xl bg-[#2E1065] px-5 py-2.5 text-center font-bold text-white">Texto de ejemplo con alto contraste.</p>
          </SettingCard>

          <SettingCard
            id="oscuro"
            icon={Moon}
            title="Modo oscuro"
            description="Usa una apariencia oscura y más cómoda para la vista."
            control={<Toggle checked={settings.darkMode} onChange={() => toggle('darkMode')} label="Modo oscuro" />}
          >
            <div className="mx-auto flex h-14 max-w-[360px] items-center gap-3 rounded-2xl bg-[#2A1B5C] px-4" aria-hidden>
              <span className="flex gap-1">
                <span className="h-2.5 w-2.5 rounded-full bg-white" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/80" />
                <span className="h-2.5 w-2.5 rounded-full bg-white/60" />
              </span>
              <span className="flex-1 space-y-1.5">
                <span className="block h-2 w-full rounded-full bg-[#A78BFA]" />
                <span className="block h-2 w-3/4 rounded-full bg-white/40" />
              </span>
            </div>
          </SettingCard>

          <SettingCard
            id="voz"
            icon={Volume2}
            title="Lectura por voz"
            description="Lee en voz alta las respuestas del asistente y activa el botón «Leer pantalla»."
            control={<Toggle checked={settings.voiceReading} onChange={() => toggle('voiceReading')} label="Lectura por voz" />}
          >
            <Button size="sm" variant="secondary" icon={Volume2} onClick={testVoice}>
              Probar la voz
            </Button>
            {!speech.supported && <p className="mt-2 text-sm text-warning">Este navegador no permite la lectura en voz alta.</p>}
          </SettingCard>

          <SettingCard id="velocidad" icon={Gauge} title="Velocidad de lectura" description="Ajusta qué tan rápido se lee el texto.">
            <div className="flex items-center gap-3">
              <Turtle className="h-7 w-7 shrink-0 text-accent" aria-hidden />
              <label htmlFor={speedId} className="sr-only">
                Velocidad de lectura
              </label>
              <input
                id={speedId}
                type="range"
                min={0.6}
                max={1.6}
                step={0.1}
                value={settings.speechRate}
                onChange={(e) => update({ speechRate: Number(e.target.value) })}
                aria-valuetext={speedLabel(settings.speechRate)}
                className="h-11 w-full cursor-pointer accent-[rgb(var(--primary))]"
              />
              <Rabbit className="h-7 w-7 shrink-0 text-accent" aria-hidden />
            </div>
            <p className="mx-auto mt-1 w-fit rounded-xl bg-lavender-light px-4 py-1.5">
              Velocidad: <strong className="text-accent">{speedLabel(settings.speechRate)}</strong>
            </p>
          </SettingCard>

          <SettingCard id="idioma" icon={Globe} title="Idioma" description="Elige la variante de español para la voz, el dictado y las fechas.">
            <Select
              label="Idioma"
              hideLabel
              value={settings.language}
              onChange={(e) => update({ language: e.target.value as VoiceLang })}
              options={[
                { value: 'es-CO', label: 'Español (Colombia)' },
                { value: 'es-ES', label: 'Español (España)' },
                { value: 'es-MX', label: 'Español (México)' },
              ]}
            />
            <p className="mt-2 text-sm text-muted">Por ahora la interfaz está disponible solo en español.</p>
          </SettingCard>

          <SettingCard id="tipografia" icon={Type} title="Tipografía" description="Elige la letra que te resulte más fácil de leer.">
            <div role="radiogroup" aria-label="Tipografía" className="grid grid-cols-2 gap-2">
              {[
                { value: 'inter', label: 'Inter', sample: 'Aa Bb 123', font: "'Inter Variable', sans-serif" },
                { value: 'atkinson', label: 'Atkinson Hyperlegible', sample: 'Aa Bb 123', font: "'Atkinson Hyperlegible', sans-serif" },
              ].map((f) => {
                const active = settings.fontFamily === f.value;
                return (
                  <button
                    key={f.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => update({ fontFamily: f.value as 'inter' | 'atkinson' })}
                    className={cn(
                      'flex min-h-[72px] flex-col items-center justify-center rounded-2xl border-2 p-2 text-center transition-colors',
                      active ? 'border-primary bg-lavender-light' : 'border-line hover:border-soft',
                    )}
                    style={{ fontFamily: f.font }}
                  >
                    <span className="text-xl font-bold">{f.sample}</span>
                    <span className="text-sm">{f.label}</span>
                  </button>
                );
              })}
            </div>
          </SettingCard>

          <SettingCard
            id="animaciones"
            icon={Wind}
            title="Reducir animaciones"
            description="Quita movimientos y transiciones de la pantalla."
            control={<Toggle checked={settings.reduceMotion} onChange={() => toggle('reduceMotion')} label="Reducir animaciones" />}
          />

          <SettingCard
            id="teclado"
            className="md:col-span-2"
            icon={Keyboard}
            title="Navegación por teclado"
            description="Puedes usar IncluIA siempre con el teclado (tecla Tab). Activa esta opción para resaltar aún más el elemento seleccionado."
            control={<Toggle checked={settings.strongFocus} onChange={() => toggle('strongFocus')} label="Indicador de enfoque reforzado" />}
          >
            <ul className="flex flex-wrap gap-2 text-sm">
              {[
                ['Tab', 'Siguiente elemento'],
                ['Mayús + Tab', 'Elemento anterior'],
                ['Enter', 'Activar'],
                ['Esc', 'Cerrar ventanas'],
                ['← →', 'Cambiar de pestaña'],
              ].map(([k, d]) => (
                <li key={k} className="flex items-center gap-2 rounded-xl bg-lavender-light px-3 py-1.5">
                  <kbd className="rounded-md border border-line-strong bg-surface px-2 py-0.5 font-mono font-bold text-accent">{k}</kbd>
                  {d}
                </li>
              ))}
            </ul>
          </SettingCard>

          <div className="flex flex-wrap items-center gap-3 md:col-span-2">
            <Button variant="secondary" icon={RotateCcw} onClick={() => setConfirmReset(true)} disabled={isDefault} className="!whitespace-normal py-2 text-left">
              Restaurar configuración predeterminada
            </Button>
            <p className="text-sm text-muted">Tus preferencias se guardan automáticamente en este navegador.</p>
          </div>
        </div>

        <div className="2xl:sticky 2xl:top-4 2xl:h-fit">
          <Preview />
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="¿Restaurar la configuración?"
        message="Todas las opciones de accesibilidad volverán a sus valores iniciales."
        confirmLabel="Sí, restaurar"
        onConfirm={() => {
          reset();
          setConfirmReset(false);
          notify('success', 'Configuración restaurada');
        }}
        onCancel={() => setConfirmReset(false)}
      />
    </div>
  );
}
