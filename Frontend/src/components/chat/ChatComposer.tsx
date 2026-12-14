import { Loader2, Mic, MicOff, Paperclip, SendHorizontal, X } from 'lucide-react';
import { useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useToast } from '../../contexts/ToastContext';
import { useSpeech } from '../../hooks/useSpeech';
import { useSpeechRecognition } from '../../hooks/useSpeechRecognition';
import { cn } from '../../utils/cn';
import { formatBytes } from '../../utils/format';
import { prepareImage, validateImage, type PreparedImage } from '../../utils/image';
import './ChatComposer.css';

interface ChatComposerProps {
  onSend: (text: string, image?: PreparedImage) => void | Promise<void>;
  busy?: boolean;
  placeholder?: string;
  /** Muestra el texto «Adjuntar imagen» junto al clip (pantalla del asistente) */
  labeledAttach?: boolean;
  autoFocus?: boolean;
  initialText?: string;
  className?: string;
}

export function ChatComposer({ onSend, busy, placeholder = 'Escribe tu mensaje...', labeledAttach, autoFocus, initialText = '', className }: ChatComposerProps) {
  const [text, setText] = useState(initialText);
  const [image, setImage] = useState<PreparedImage | null>(null);
  const [loadingImg, setLoadingImg] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const inputId = useId();
  const { notify } = useToast();
  const speech = useSpeech();
  const rec = useSpeechRecognition((t) => setText((prev) => (prev ? `${prev} ${t}` : t)));

  useEffect(() => setText(initialText), [initialText]);

  useEffect(() => {
    if (rec.error) {
      notify('warning', 'Micrófono', rec.error);
      rec.clearError();
    }
  }, [rec.error, notify, rec]);

  const inputPlaceholder = rec.listening ? 'Te escucho… habla con calma' : rec.phase === 'processing' ? 'Convirtiendo tu voz en texto…' : placeholder;

  // Recalcular al escribir y cuando cambia el ancho disponible (móvil, zoom, menú).
  useLayoutEffect(() => {
    const ta = taRef.current;
    if (!ta) return;
    const resize = () => {
      ta.style.overflowY = 'hidden';
      ta.style.height = 'auto';
      const needed = ta.scrollHeight;
      ta.style.height = `${Math.min(needed, 180)}px`;
      ta.style.overflowY = needed > ta.clientHeight ? 'auto' : 'hidden';
    };
    resize();
    let width = ta.getBoundingClientRect().width;
    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => {
      const nextWidth = ta.getBoundingClientRect().width;
      if (nextWidth !== width) { width = nextWidth; resize(); }
    }) : undefined;
    observer?.observe(ta);
    window.addEventListener('resize', resize);
    return () => { observer?.disconnect(); window.removeEventListener('resize', resize); };
  }, [text, inputPlaceholder]);

  const pick = async (file?: File) => {
    if (!file) return;
    const err = validateImage(file);
    if (err) return notify('error', 'No pudimos usar esa imagen', err);
    setLoadingImg(true);
    try {
      setImage(await prepareImage(file));
    } catch (e) {
      notify('error', 'No pudimos abrir la imagen', e instanceof Error ? e.message : undefined);
    } finally {
      setLoadingImg(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const submit = async (e?: FormEvent) => {
    e?.preventDefault();
    const t = text.trim();
    if ((!t && !image) || busy || rec.busy) return;
    const img = image ?? undefined;
    setText('');
    setImage(null);
    await onSend(t || 'Te comparto esta captura de pantalla.', img);
    taRef.current?.focus({ preventScroll: true });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void submit();
    }
  };

  const canSend = (text.trim().length > 0 || !!image) && !busy && !rec.busy;

  return (
    <form onSubmit={submit} className={cn('incluia-composer relative w-full min-w-0', className)} aria-label="Enviar mensaje al asistente">
      {image && (
        <div className="mb-2 flex w-fit max-w-full items-center gap-3 rounded-2xl border border-line bg-surface p-2 pr-1 shadow-soft">
          <img src={image.thumb} alt="" className="h-12 w-16 rounded-lg object-cover" />
          <div className="min-w-0 text-sm">
            <p className="truncate font-semibold text-ink">{image.name}</p>
            <p className="text-muted">
              {formatBytes(image.size)} · {image.width} × {image.height}
            </p>
          </div>
          <button type="button" onClick={() => setImage(null)} className="grid h-11 w-11 place-items-center rounded-xl text-muted hover:bg-danger-bg hover:text-danger" aria-label={`Quitar imagen ${image.name}`}>
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>
      )}

      <div className="incluia-composer-grid gap-2 rounded-[22px] border border-line-strong bg-surface p-2 shadow-soft transition-shadow focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/15">
        <input ref={fileRef} type="file" accept="image/png,image/jpeg" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => void pick(e.target.files?.[0])} />
        <label htmlFor={inputId} className="sr-only">
          Escribe tu mensaje
        </label>
        <textarea
          id={inputId}
          ref={taRef}
          rows={1}
          value={rec.listening && rec.interim ? `${text}${text ? ' ' : ''}${rec.interim}` : text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={inputPlaceholder}
          autoFocus={autoFocus}
          className="incluia-composer-message min-w-0 w-full resize-none bg-transparent px-2 py-3 text-lg text-ink rounded-xl placeholder:text-muted"
          aria-describedby={`${inputId}-hint`}
        />
        <span id={`${inputId}-hint`} className="sr-only">
          Pulsa Enter para enviar. Mayúsculas más Enter para una nueva línea.
        </span>

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={loadingImg}
          className={cn(
            'incluia-composer-attach inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl text-accent transition-colors hover:bg-lavender-light active:bg-lavender',
            labeledAttach ? 'border border-line bg-lavender-light font-semibold' : '',
          )}
          aria-label="Adjuntar imagen (PNG o JPEG)"
        >
          {loadingImg ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : <Paperclip className="h-5 w-5" aria-hidden />}
          {labeledAttach && <span className="incluia-composer-attach-label">Adjuntar imagen</span>}
        </button>

        <button
          type="button"
          onClick={() => { if (!rec.listening) speech.stop(); void rec.toggle(); }}
          disabled={!rec.supported || !!busy || (rec.busy && !rec.listening)}
          aria-pressed={rec.listening}
          title={rec.supported ? (rec.listening ? 'Detener dictado' : 'Dictar por voz') : 'Tu navegador no permite el dictado por voz'}
          aria-label={rec.supported ? (rec.listening ? 'Detener dictado por voz' : 'Dictar mensaje por voz') : 'Dictado por voz no disponible en este navegador'}
          className={cn(
            'incluia-composer-mic grid h-12 shrink-0 place-items-center rounded-2xl border transition-colors',
            rec.listening ? 'recording border-danger bg-danger text-white dark:text-[#1E1B4B]' : 'border-line bg-lavender-light text-accent hover:bg-lavender',
          )}
        >
          {rec.phase === 'processing' || rec.phase === 'requesting' ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : rec.supported ? <Mic className="h-5 w-5" aria-hidden /> : <MicOff className="h-5 w-5" aria-hidden />}
        </button>
        <button
          type="submit"
          disabled={!canSend}
          className="incluia-composer-send grid h-12 shrink-0 place-items-center rounded-2xl bg-grad-primary text-primary-fg shadow-button transition-all hover:brightness-110 active:scale-95 disabled:opacity-50 disabled:shadow-none"
          aria-label={busy ? 'Enviando…' : 'Enviar mensaje'}
        >
          {busy ? <Loader2 className="h-6 w-6 animate-spin" aria-hidden /> : <SendHorizontal className="h-6 w-6 -rotate-[30deg]" aria-hidden />}
        </button>
      </div>
      {rec.busy && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <p className={cn('font-semibold', rec.listening ? 'text-danger' : 'text-muted')} role="status">
            {rec.listening ? '● Grabando… pulsa el micrófono para terminar (máximo 1 minuto).' : rec.phase === 'requesting' ? 'Solicitando permiso para usar el micrófono…' : 'Convirtiendo tu voz en texto…'}
          </p>
          <button type="button" onClick={rec.cancel} className="min-h-11 rounded-xl px-3 text-accent underline">Cancelar dictado</button>
        </div>
      )}
    </form>
  );
}
