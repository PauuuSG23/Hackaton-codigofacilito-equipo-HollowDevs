import { useCallback, useEffect, useRef, useState } from 'react';
import { MAX_AUDIO_BYTES, MAX_RECORDING_MS, transcribeRecording } from '../services/dictationService';

export const recognitionSupported = typeof window !== 'undefined' &&
  typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

type Phase = 'idle' | 'requesting' | 'recording' | 'processing';
type Job = { controller: AbortController; stream?: MediaStream; recorder?: MediaRecorder; timer?: ReturnType<typeof setTimeout> };

function release(job: Job) {
  if (job.timer !== undefined) clearTimeout(job.timer);
  job.stream?.getTracks().forEach(track => track.stop());
}

export function useSpeechRecognition(onFinal: (text: string) => void) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<string | null>(null);
  const active = useRef<Job | null>(null);
  const callback = useRef(onFinal);
  callback.current = onFinal;

  const discard = useCallback(() => {
    const job = active.current;
    active.current = null;
    if (!job) return;
    job.controller.abort();
    if (job.recorder?.state === 'recording') job.recorder.stop();
    release(job);
  }, []);
  useEffect(() => discard, [discard]);

  const cancel = useCallback(() => {
    discard();
    setPhase('idle');
  }, [discard]);

  const start = useCallback(async () => {
    if (active.current) return;
    if (!recognitionSupported) { setError('El micrófono requiere un navegador compatible y HTTPS o localhost.'); return; }
    const job: Job = { controller: new AbortController() };
    active.current = job;
    setError(null);
    setPhase('requesting');
    const current = () => active.current === job && !job.controller.signal.aborted;
    const fail = (message: string) => {
      if (!current()) return;
      discard();
      setPhase('idle');
      setError(message);
    };
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false });
      job.stream = stream;
      if (!current()) { release(job); return; }
      const mimeType = ['audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg;codecs=opus'].find(m => MediaRecorder.isTypeSupported(m));
      const recorder = new MediaRecorder(stream, { ...(mimeType ? { mimeType } : {}), audioBitsPerSecond: 64000 });
      job.recorder = recorder;
      const chunks: Blob[] = [];
      let bytes = 0;
      recorder.ondataavailable = event => {
        if (!current() || !event.data.size) return;
        bytes += event.data.size;
        if (bytes > MAX_AUDIO_BYTES) { fail('La grabación es demasiado grande.'); return; }
        chunks.push(event.data);
      };
      recorder.onerror = () => fail('No pudimos grabar el audio. Inténtalo de nuevo.');
      recorder.onstop = async () => {
        release(job);
        if (!current()) return;
        setPhase('processing');
        try {
          const blob = new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type || 'audio/webm' });
          const text = await transcribeRecording(blob, job.controller.signal);
          if (current()) callback.current(text);
        } catch (err) {
          if (current()) setError(err instanceof Error ? err.message : 'No pudimos transcribir el audio.');
        } finally {
          if (current()) { active.current = null; setPhase('idle'); }
        }
      };
      recorder.start(500);
      setPhase('recording');
      job.timer = setTimeout(() => { if (current() && recorder.state === 'recording') { setPhase('processing'); recorder.stop(); } }, MAX_RECORDING_MS);
    } catch (err) {
      const name = err instanceof DOMException ? err.name : '';
      fail(name === 'NotAllowedError' ? 'Permite el acceso al micrófono en el navegador.' : name === 'NotFoundError' ? 'No encontramos un micrófono conectado.' : 'No pudimos iniciar el micrófono.');
    }
  }, [discard]);

  const stop = useCallback(() => {
    const job = active.current;
    if (job?.recorder?.state === 'recording') {
      setPhase('processing');
      job.recorder.stop();
    }
  }, []);
  const listening = phase === 'recording';
  return { supported: recognitionSupported, listening, interim: '', phase, busy: phase !== 'idle', error, start, stop, cancel, toggle: listening ? stop : start, clearError: () => setError(null) };
}
