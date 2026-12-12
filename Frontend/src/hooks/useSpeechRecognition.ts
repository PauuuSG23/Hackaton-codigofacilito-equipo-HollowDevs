import { useCallback, useEffect, useRef, useState } from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';

/* Tipos mínimos: la Web Speech API de reconocimiento no está en lib.dom de TypeScript. */
interface RecognitionResultEvent {
  resultIndex: number;
  results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
}
interface Recognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: RecognitionResultEvent) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}
type RecognitionCtor = new () => Recognition;

const getCtor = (): RecognitionCtor | undefined => {
  if (typeof window === 'undefined') return undefined;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition;
};

export const recognitionSupported = !!getCtor();

const ERRORS: Record<string, string> = {
  'not-allowed': 'No tenemos permiso para usar el micrófono. Actívalo en la configuración del navegador.',
  'service-not-allowed': 'No tenemos permiso para usar el micrófono. Actívalo en la configuración del navegador.',
  'no-speech': 'No escuchamos nada. Pulsa el micrófono e inténtalo de nuevo hablando cerca.',
  'audio-capture': 'No encontramos un micrófono conectado.',
  network: 'El dictado por voz necesita conexión a internet.',
};

/** Dictado por voz. `onFinal` recibe el texto reconocido. */
export function useSpeechRecognition(onFinal: (text: string) => void) {
  const { settings } = useAccessibility();
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<Recognition | null>(null);
  const cbRef = useRef(onFinal);
  cbRef.current = onFinal;

  useEffect(() => () => recRef.current?.abort(), []);

  const start = useCallback(() => {
    const Ctor = getCtor();
    if (!Ctor) {
      setError('Tu navegador no permite el dictado por voz. Prueba con Chrome o Edge.');
      return;
    }
    setError(null);
    const rec = new Ctor();
    rec.lang = settings.language;
    rec.continuous = false;
    rec.interimResults = true;
    rec.onresult = (e) => {
      let finalText = '';
      let partial = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript;
        else partial += r[0].transcript;
      }
      setInterim(partial);
      if (finalText) cbRef.current(finalText.trim());
    };
    rec.onerror = (e) => {
      if (e.error !== 'aborted') setError(ERRORS[e.error] ?? 'No pudimos usar el micrófono. Inténtalo de nuevo.');
    };
    rec.onend = () => {
      setListening(false);
      setInterim('');
    };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }, [settings.language]);

  const stop = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
  }, []);

  return { supported: recognitionSupported, listening, interim, error, start, stop, toggle: listening ? stop : start, clearError: () => setError(null) };
}
