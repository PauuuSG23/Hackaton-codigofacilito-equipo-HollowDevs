import { useCallback, useSyncExternalStore } from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { toPlainText } from '../utils/format';

/**
 * Lectura en voz alta con la Web Speech API (speechSynthesis).
 * Estado global compartido: solo se lee un texto a la vez y cada botón sabe si es «el suyo».
 */
type SpeechState = { speaking: boolean; paused: boolean; key: string | null };
let state: SpeechState = { speaking: false, paused: false, key: null };
const listeners = new Set<() => void>();
const emit = (next: Partial<SpeechState>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const speechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

const chunk = (text: string): string[] =>
  text
    .split(/(?<=[.!?¡¿:;\n])\s+/)
    .reduce<string[]>((acc, s) => {
      const last = acc[acc.length - 1];
      if (last && (last + ' ' + s).length < 180) acc[acc.length - 1] = `${last} ${s}`;
      else if (s.trim()) acc.push(s.trim());
      return acc;
    }, []);

const pickVoice = (lang: string) => {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === lang) ??
    voices.find((v) => v.lang.startsWith(lang.slice(0, 2)) && /google|natural|premium|enhanced/i.test(v.name)) ??
    voices.find((v) => v.lang.startsWith(lang.slice(0, 2)))
  );
};

export function useSpeech() {
  const { settings } = useAccessibility();
  const snap = useSyncExternalStore(subscribe, () => state);

  const stop = useCallback(() => {
    if (!speechSupported) return;
    window.speechSynthesis.cancel();
    emit({ speaking: false, paused: false, key: null });
  }, []);

  const speak = useCallback(
    (text: string, key = 'default', rateOverride?: number) => {
      if (!speechSupported) return false;
      const synth = window.speechSynthesis;
      synth.cancel();
      const parts = chunk(toPlainText(text).replace(/^\d+\.\s+/gm, (m) => `${m.trim()} `));
      if (parts.length === 0) return false;
      const voice = pickVoice(settings.language);
      parts.forEach((p, i) => {
        const u = new SpeechSynthesisUtterance(p);
        u.lang = settings.language;
        u.rate = rateOverride ?? settings.speechRate;
        if (voice) u.voice = voice;
        if (i === parts.length - 1) {
          u.onend = () => state.key === key && emit({ speaking: false, paused: false, key: null });
        }
        u.onerror = (e) => {
          if (e.error !== 'interrupted' && e.error !== 'canceled') emit({ speaking: false, paused: false, key: null });
        };
        synth.speak(u);
      });
      emit({ speaking: true, paused: false, key });
      return true;
    },
    [settings.language, settings.speechRate],
  );

  const pause = useCallback(() => {
    if (!speechSupported) return;
    window.speechSynthesis.pause();
    emit({ paused: true });
  }, []);

  const resume = useCallback(() => {
    if (!speechSupported) return;
    window.speechSynthesis.resume();
    emit({ paused: false });
  }, []);

  /** Alterna: si este mismo texto se está leyendo, lo detiene; si no, empieza a leerlo. */
  const toggle = useCallback(
    (text: string, key: string) => {
      if (state.key === key && state.speaking) stop();
      else speak(text, key);
    },
    [speak, stop],
  );

  return { ...snap, supported: speechSupported, speak, stop, pause, resume, toggle, isActive: (key: string) => snap.key === key && snap.speaking };
}
