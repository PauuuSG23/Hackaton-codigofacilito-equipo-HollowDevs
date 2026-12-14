import { ensureSession } from './apiClient';
import { API_URL } from './config';

export const MAX_RECORDING_MS = 60000;
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024;

export async function transcribeRecording(audio: Blob, signal: AbortSignal): Promise<string> {
  if (!audio.size) throw new Error('No se grabó ningún audio.');
  if (audio.size > MAX_AUDIO_BYTES) throw new Error('La grabación es demasiado grande.');
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, 90000);
  signal.addEventListener('abort', abort, { once: true });
  try {
    if (signal.aborted) throw new DOMException('Cancelado', 'AbortError');
    const token = await ensureSession();
    if (controller.signal.aborted) throw new DOMException('Cancelado', 'AbortError');
    const body = new FormData();
    const mime = audio.type.split(';')[0];
    const extension = mime === 'audio/mp4' ? 'm4a' : mime === 'audio/ogg' ? 'ogg' : mime === 'audio/wav' ? 'wav' : 'webm';
    body.append('audio', audio, `grabacion.${extension}`);
    const response = await fetch(`${API_URL}/api/voz/transcribir`, {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      body, signal: controller.signal,
    });
    const data = await response.json().catch(() => null);
    if (!response.ok) throw new Error(data?.error?.message || 'No pudimos transcribir la grabación.');
    if (typeof data?.text !== 'string' || !data.text.trim()) throw new Error('No reconocimos ninguna palabra.');
    return data.text.trim();
  } catch (error) {
    if (controller.signal.aborted && !signal.aborted) throw new Error('El reconocimiento tardó demasiado. Inténtalo con una frase más corta.');
    throw error;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}
