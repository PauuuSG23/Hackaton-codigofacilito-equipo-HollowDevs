import { useCallback, useSyncExternalStore } from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useToast } from '../contexts/ToastContext';
import { API_CONFIGURED, isBackendOnline } from '../services/config';
import { splitSpeechText, synthesizeVoice } from '../services/voiceService';
import { toPlainText } from '../utils/format';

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
const snapshot = () => state;

const nativeSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;
const cloudSupported = typeof Audio !== 'undefined' && API_CONFIGURED;
export const speechSupported = nativeSupported || cloudSupported;

type Reading = {
  controller: AbortController;
  provider: 'polly' | 'browser';
  audio?: HTMLAudioElement;
  play?: () => void;
};
let reading: Reading | null = null;
const current = (r: Reading) => reading === r && !r.controller.signal.aborted;

function stopReading() {
  const previous = reading;
  reading = null;
  previous?.controller.abort();
  if (nativeSupported) window.speechSynthesis.cancel();
  emit({ speaking: false, paused: false, key: null });
}

function finish(r: Reading) {
  if (current(r)) stopReading();
}

function playAudio(r: Reading, blob: Blob, rate: number): Promise<void> {
  return new Promise((resolve, reject) => {
    if (!current(r)) { reject(new DOMException('Cancelado', 'AbortError')); return; }
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    let settled = false;
    const clean = () => {
      audio.onended = null;
      audio.onerror = null;
      r.controller.signal.removeEventListener('abort', cancel);
      audio.pause();
      audio.removeAttribute('src');
      URL.revokeObjectURL(url);
      if (r.audio === audio) { r.audio = undefined; r.play = undefined; }
    };
    const end = (error?: unknown) => {
      if (settled) return;
      settled = true;
      clean();
      if (error) reject(error); else resolve();
    };
    const cancel = () => end(new DOMException('Cancelado', 'AbortError'));
    audio.onended = () => end();
    audio.onerror = () => end(new Error('No se pudo reproducir el audio'));
    audio.playbackRate = rate;
    r.audio = audio;
    r.play = () => {
      if (current(r) && !state.paused) {
        void audio.play().catch((err: unknown) => { if (!state.paused && current(r)) end(err); });
      }
    };
    r.controller.signal.addEventListener('abort', cancel, { once: true });
    r.play();
  });
}

function browserReading(r: Reading, text: string, lang: string, rate: number, onError: () => void) {
  if (!current(r)) return;
  if (!nativeSupported) { onError(); finish(r); return; }
  r.provider = 'browser';
  const synth = window.speechSynthesis;
  synth.cancel();
  const voices = synth.getVoices();
  const voice = voices.find(v => v.lang === lang) ?? voices.find(v => v.lang.startsWith(lang.slice(0, 2)));
  const parts = splitSpeechText(text, 180);
  if (!parts.length) { finish(r); return; }
  let index = 0;
  const next = () => {
    if (!current(r)) return;
    if (state.paused) { r.play = next; return; }
    r.play = undefined;
    if (index >= parts.length) { finish(r); return; }
    const u = new SpeechSynthesisUtterance(parts[index++]);
    u.lang = lang;
    u.rate = rate;
    if (voice) u.voice = voice;
    u.onend = next;
    u.onerror = (event) => {
      if (current(r)) {
        if (event.error !== 'canceled' && event.error !== 'interrupted') onError();
        finish(r);
      }
    };
    synth.speak(u);
  };
  next();
}

export function useSpeech() {
  const { settings } = useAccessibility();
  const { notify } = useToast();
  const snap = useSyncExternalStore(subscribe, snapshot);
  const stop = useCallback(stopReading, []);

  const speak = useCallback((text: string, key = 'default', rateOverride?: number) => {
    const plain = toPlainText(text).replace(/^\s*#{1,6}\s+/gm, '').replace(/^\s*---+\s*$/gm, '').trim();
    if (!plain || !speechSupported) return false;
    stopReading();
    const lang = settings.language;
    const rate = rateOverride ?? settings.speechRate;
    // La lectura de pantallas, documentos y trámites se conserva en el navegador.
    // Polly recibe solamente respuestas del asistente y el texto de prueba de voz.
    const usePolly = cloudSupported && isBackendOnline() && lang !== 'es-ES' && (key.startsWith('msg-') || key === 'test-voice');
    const r: Reading = { controller: new AbortController(), provider: usePolly ? 'polly' : 'browser' };
    reading = r;
    emit({ speaking: true, paused: false, key });
    const onError = () => notify('warning', 'No se pudo reproducir la lectura', 'Comprueba el audio y vuelve a intentarlo.');
    if (!usePolly) {
      browserReading(r, plain, lang, rate, onError);
      return true;
    }
    void (async () => {
      const parts = splitSpeechText(plain);
      let index = 0;
      try {
        for (; index < parts.length && current(r); index++) {
          const blob = await synthesizeVoice(parts[index], r.controller.signal);
          if (!current(r)) return;
          await playAudio(r, blob, rate);
        }
        finish(r);
      } catch {
        if (!current(r)) return;
        if (nativeSupported) {
          notify('info', 'Lectura alternativa', 'Polly no pudo reproducir el audio. Usaremos la voz del navegador.');
          browserReading(r, parts.slice(index).join(' '), lang, rate, onError);
        } else { onError(); finish(r); }
      }
    })();
    return true;
  }, [settings.language, settings.speechRate, notify]);

  const pause = useCallback(() => {
    if (!reading || !state.speaking) return;
    emit({ paused: true });
    if (reading.provider === 'polly') reading.audio?.pause();
    else if (nativeSupported) window.speechSynthesis.pause();
  }, []);
  const resume = useCallback(() => {
    if (!reading || !state.speaking) return;
    emit({ paused: false });
    if (reading.provider === 'browser' && nativeSupported) window.speechSynthesis.resume();
    reading.play?.();
  }, []);
  const toggle = useCallback((text: string, key: string) => {
    if (state.key === key && state.speaking) stop();
    else speak(text, key);
  }, [speak, stop]);

  return { ...snap, supported: speechSupported, speak, stop, pause, resume, toggle, isActive: (key: string) => snap.key === key && snap.speaking };
}
