import { ClipboardPaste, Copy, Eraser, Gauge, Languages, Pause, Play, Rabbit, Sparkles, Square, Turtle, Volume2, Wand2 } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Accent, Button, DemoNotice, HeroBanner, RichText, Select } from '../components/ui';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useAppData } from '../contexts/AppDataContext';
import { useBackend } from '../contexts/BackendContext';
import { useToast } from '../contexts/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useSpeech } from '../hooks/useSpeech';
import { FeatureUnavailableError, getFriendlyError, simplifyText, TRANSLATE_LANGUAGES, translateText } from '../services';
import { toPlainText } from '../utils/format';

const SAMPLE =
  'Para efectuar la radicación de su solicitud deberá diligenciar el formulario único y adjuntar los soportes correspondientes previo al vencimiento del plazo establecido. Posteriormente, recibirá una notificación en el correo electrónico registrado.';

const speedLabel = (r: number) => (r <= 0.75 ? 'Lenta' : r <= 0.9 ? 'Pausada' : r <= 1.1 ? 'Normal' : r <= 1.3 ? 'Rápida' : 'Muy rápida');

function Player({ text, speechKey, label }: { text: string; speechKey: string; label: string }) {
  const speech = useSpeech();
  const { notify } = useToast();
  const active = speech.key === speechKey && speech.speaking;
  const disabled = !text.trim();

  const play = () => {
    if (!speech.supported) return notify('warning', 'Tu navegador no puede leer en voz alta', 'Prueba con Chrome, Edge o Safari.');
    speech.speak(text, speechKey);
  };

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={`Controles de lectura: ${label}`}>
      {!active ? (
        <Button icon={Volume2} onClick={play} disabled={disabled}>
          Escuchar
        </Button>
      ) : speech.paused ? (
        <Button icon={Play} onClick={speech.resume}>
          Reanudar
        </Button>
      ) : (
        <Button icon={Pause} onClick={speech.pause}>
          Pausar
        </Button>
      )}
      <Button variant="secondary" icon={Square} onClick={speech.stop} disabled={!active}>
        Detener
      </Button>
    </div>
  );
}

export function ReadPage() {
  useDocumentTitle('Leer y comprender');
  const [params] = useSearchParams();
  const { settings, update } = useAccessibility();
  const { isDemo } = useBackend();
  const { saveReading } = useAppData();
  const { notify } = useToast();
  const [original, setOriginal] = useState(params.get('texto') ?? '');
  const [result, setResult] = useState('');
  const [resultKind, setResultKind] = useState<'simplificar' | 'traducir' | null>(null);
  const [resultDemo, setResultDemo] = useState(false);
  const [lang, setLang] = useState('en');
  const [loading, setLoading] = useState<null | 'simplificar' | 'traducir'>(null);
  const originalId = useId();
  const speedId = useId();
  const savedFor = useRef('');

  const remember = (mode: 'simplificar' | 'traducir' | 'escuchar', res = '') => {
    const key = `${mode}:${original}`;
    if (savedFor.current === key) return;
    savedFor.current = key;
    saveReading({ original, result: res, mode });
  };

  const simplify = async () => {
    setLoading('simplificar');
    try {
      const res = await simplifyText(original, settings.language);
      setResult(res.data);
      setResultKind('simplificar');
      setResultDemo(res.demo);
      remember('simplificar', res.data);
    } catch (e) {
      notify('error', 'No pudimos simplificar el texto', getFriendlyError(e));
    } finally {
      setLoading(null);
    }
  };

  const translate = async () => {
    setLoading('traducir');
    try {
      const res = await translateText(original, lang);
      setResult(res.data);
      setResultKind('traducir');
      setResultDemo(false);
      remember('traducir', res.data);
    } catch (e) {
      if (e instanceof FeatureUnavailableError) notify('info', 'Traducción no disponible en modo demostración', e.message);
      else notify('error', 'No pudimos traducir el texto', getFriendlyError(e));
    } finally {
      setLoading(null);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(toPlainText(result));
      notify('success', 'Texto copiado', 'Ya puedes pegarlo donde quieras.');
    } catch {
      notify('error', 'No pudimos copiar el texto', 'Selecciónalo y usa Ctrl + C (o Cmd + C).');
    }
  };

  const paste = async () => {
    try {
      const txt = await navigator.clipboard.readText();
      if (txt) setOriginal(txt);
      else notify('info', 'No hay texto copiado');
    } catch {
      notify('info', 'No tenemos permiso para pegar', 'Haz clic en el cuadro de texto y usa Ctrl + V (o Cmd + V).');
    }
  };

  const clear = () => {
    setOriginal('');
    setResult('');
    setResultKind(null);
    savedFor.current = '';
  };

  return (
    <div className="space-y-6">
      <HeroBanner
        badge={{ icon: Volume2, label: 'Leer y comprender' }}
        title={
          <>
            Escucha y entiende <Accent>cualquier texto.</Accent>
          </>
        }
        description="Pega instrucciones, cartas o mensajes difíciles. Te los leemos en voz alta y te ayudamos a entenderlos con palabras sencillas."
      />

      {/* Barra de herramientas */}
      <section aria-label="Herramientas" className="grid gap-4 rounded-4xl border border-line bg-surface p-4 shadow-card sm:p-5 lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)] lg:items-end">
        <Button size="lg" icon={Wand2} onClick={() => void simplify()} disabled={!original.trim()} loading={loading === 'simplificar'} loadingText="Simplificando…">
          Simplificar
        </Button>
        <div className="flex items-end gap-2">
          <Select label="Traducir a" value={lang} onChange={(e) => setLang(e.target.value)} options={TRANSLATE_LANGUAGES.map((l) => ({ value: l.code, label: l.label }))} wrapperClassName="flex-1" />
          <Button size="md" variant="secondary" icon={Languages} onClick={() => void translate()} disabled={!original.trim()} loading={loading === 'traducir'} loadingText="Traduciendo…">
            Traducir
          </Button>
        </div>
        <div>
          <label htmlFor={speedId} className="label flex items-center gap-2">
            <Gauge className="h-5 w-5 text-accent" aria-hidden /> Velocidad de lectura: <span className="text-accent">{speedLabel(settings.speechRate)}</span>
          </label>
          <div className="flex items-center gap-3">
            <Turtle className="h-6 w-6 shrink-0 text-accent" aria-hidden />
            <input
              id={speedId}
              type="range"
              min={0.6}
              max={1.6}
              step={0.1}
              value={settings.speechRate}
              onChange={(e) => update({ speechRate: Number(e.target.value) })}
              aria-valuetext={`${speedLabel(settings.speechRate)}, ${settings.speechRate.toFixed(1)} veces`}
              className="h-11 w-full cursor-pointer accent-[rgb(var(--primary))]"
            />
            <Rabbit className="h-6 w-6 shrink-0 text-accent" aria-hidden />
          </div>
        </div>
      </section>

      {isDemo && <DemoNotice>«Simplificar» usa reglas fijas de ejemplo (frases cortas y palabras comunes), no inteligencia artificial. «Traducir» necesita el servidor de IA.</DemoNotice>}

      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="original-h" className="flex flex-col gap-4 rounded-4xl border border-line bg-surface p-5 shadow-card sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="original-h" className="text-[1.45rem] font-extrabold">
              Texto original
            </h2>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" icon={ClipboardPaste} onClick={() => void paste()}>
                Pegar
              </Button>
              <Button size="sm" variant="ghost" icon={Sparkles} onClick={() => setOriginal(SAMPLE)}>
                Ejemplo
              </Button>
            </div>
          </div>
          <label htmlFor={originalId} className="sr-only">
            Escribe o pega aquí el texto
          </label>
          <textarea
            id={originalId}
            value={original}
            onChange={(e) => setOriginal(e.target.value)}
            rows={10}
            placeholder="Escribe o pega aquí el texto que quieres entender…"
            className="field min-h-[260px] flex-1 resize-y py-4 text-lg leading-relaxed"
          />
          <p className="text-sm text-muted" aria-live="polite">
            {original.length} caracteres
          </p>
          <div className="flex flex-wrap justify-between gap-3">
            <div onClickCapture={() => original.trim() && remember('escuchar')}>
              <Player text={original} speechKey="read-original" label="texto original" />
            </div>
            <Button variant="danger-outline" icon={Eraser} onClick={clear} disabled={!original && !result}>
              Limpiar
            </Button>
          </div>
        </section>

        <section aria-labelledby="resultado-h" className="flex flex-col gap-4 rounded-4xl border border-line bg-grad-hero p-5 shadow-card sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="resultado-h" className="text-[1.45rem] font-extrabold text-accent">
              {resultKind === 'traducir' ? 'Traducción' : 'Explicación sencilla'}
            </h2>
            {resultDemo && <span className="chip bg-warning-bg text-warning">Ejemplo sin IA</span>}
          </div>
          <div className="min-h-[260px] flex-1 rounded-3xl border border-line bg-surface p-5 text-lg leading-relaxed" aria-live="polite" lang={resultKind === 'traducir' ? lang : undefined}>
            {result ? (
              <RichText text={result} />
            ) : (
              <p className="text-muted">Aquí aparecerá el texto explicado con palabras sencillas. Escribe un texto y pulsa «Simplificar».</p>
            )}
          </div>
          <div className="flex flex-wrap justify-between gap-3">
            <Player text={result} speechKey="read-result" label="explicación" />
            <Button variant="secondary" icon={Copy} onClick={() => void copy()} disabled={!result}>
              Copiar
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
