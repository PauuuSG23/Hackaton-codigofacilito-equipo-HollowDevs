import { ensureSession } from './apiClient';
import { API_URL } from './config';

/** Polly admite 3000 caracteres de texto plano por solicitud. */
export function splitSpeechText(text: string, limit = 2800): string[] {
  const chars = Array.from(text.trim());
  const result: string[] = [];
  if (!Number.isInteger(limit) || limit < 1) throw new Error('Límite de voz inválido');
  for (let start = 0; start < chars.length;) {
    let end = Math.min(start + limit, chars.length);
    if (end < chars.length) {
      for (let i = end - 1; i > start + Math.floor(limit / 2); i--) {
        if (/\s/.test(chars[i])) { end = i + 1; break; }
      }
    }
    const part = chars.slice(start, end).join('').trim();
    if (part) result.push(part);
    start = end;
  }
  return result;
}

export async function synthesizeVoice(text: string, signal: AbortSignal): Promise<Blob> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timeout = setTimeout(abort, 90000);
  signal.addEventListener('abort', abort, { once: true });
  try {
    if (signal.aborted) throw new DOMException('Lectura cancelada', 'AbortError');
    const token = await ensureSession();
    if (signal.aborted || controller.signal.aborted) throw new DOMException('Lectura cancelada', 'AbortError');
    const response = await fetch(`${API_URL}/api/voz/sintetizar`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text }),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Polly HTTP ${response.status}`);
    if (!/^audio\/mpeg\b/i.test(response.headers.get('Content-Type') ?? '')) throw new Error('Formato de audio inválido');
    const blob = await response.blob();
    if (!blob.size) throw new Error('Audio vacío');
    return blob;
  } finally {
    clearTimeout(timeout);
    signal.removeEventListener('abort', abort);
  }
}
