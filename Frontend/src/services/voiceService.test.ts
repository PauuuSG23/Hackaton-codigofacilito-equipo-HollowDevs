import { afterEach, describe, expect, it, vi } from 'vitest';
import { splitSpeechText, synthesizeVoice } from './voiceService';

vi.mock('./apiClient', () => ({ ensureSession: async () => 'test-token' }));
vi.mock('./config', () => ({ API_URL: 'http://localhost:8000' }));

afterEach(() => vi.unstubAllGlobals());

describe('lectura con Polly', () => {
  it('separa texto largo sin perder palabras', () => {
    const text = 'Hola, ¿cómo estás? '.repeat(500).trim();
    const parts = splitSpeechText(text);
    expect(parts.length).toBeGreaterThan(1);
    expect(parts.every(part => Array.from(part).length <= 2800)).toBe(true);
    expect(parts.join(' ')).toBe(text);
  });
  it('limita cadenas largas sin espacios y conserva caracteres Unicode', () => {
    const text = '😀'.repeat(6001);
    const parts = splitSpeechText(text);
    expect(parts.every(part => Array.from(part).length <= 2800)).toBe(true);
    expect(parts.join('')).toBe(text);
  });
  it('solicita audio MP3 mediante la sesión existente', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(new Blob(['mp3']), { headers: { 'Content-Type': 'audio/mpeg' } }));
    vi.stubGlobal('fetch', fetchMock);
    const blob = await synthesizeVoice('Hola', new AbortController().signal);
    expect(blob.size).toBe(3);
    expect(fetchMock).toHaveBeenCalledWith('http://localhost:8000/api/voz/sintetizar', expect.objectContaining({
      method: 'POST', headers: expect.objectContaining({ Authorization: 'Bearer test-token' }), body: JSON.stringify({ text: 'Hola' }),
    }));
  });
  it('rechaza respuestas HTTP erróneas', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 429 })));
    await expect(synthesizeVoice('Hola', new AbortController().signal)).rejects.toThrow('429');
  });
  it('no envía la solicitud si la lectura ya fue cancelada', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const controller = new AbortController();
    controller.abort();
    await expect(synthesizeVoice('Hola', controller.signal)).rejects.toMatchObject({ name: 'AbortError' });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
