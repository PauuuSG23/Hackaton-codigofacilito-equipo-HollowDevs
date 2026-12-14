import { API_CONFIGURED, API_TIMEOUT, API_URL } from './config';

export class ApiError extends Error {
  status: number;
  friendly: string;
  constructor(message: string, status: number, friendly: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.friendly = friendly;
  }
}

const friendlyFor = (status: number): string => {
  if (status === 0) return 'No pudimos conectar con el servidor. Revisa tu conexión a internet e inténtalo otra vez.';
  if (status === 408) return 'El servidor tardó demasiado en responder. Inténtalo de nuevo en un momento.';
  if (status === 413) return 'La imagen es demasiado grande para enviarla. Prueba con una captura más pequeña.';
  if (status === 429) return 'Hay muchas solicitudes en este momento. Espera unos segundos e inténtalo de nuevo.';
  if (status >= 500) return 'El servicio de IA no está disponible ahora mismo. Inténtalo más tarde.';
  return 'Algo no salió bien con tu solicitud. Inténtalo de nuevo.';
};

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  timeout?: number;
  signal?: AbortSignal;
  form?: boolean;
}

const SESSION_KEY = 'incluia:session-token';
const SESSION_EXPIRY_KEY = 'incluia:session-expiry';

export const getSessionToken = (): string | null => {
  try {
    const token = localStorage.getItem(SESSION_KEY);
    const expiry = Number(localStorage.getItem(SESSION_EXPIRY_KEY) ?? '0');
    if (!token) return null;
    if (expiry && Date.now() >= expiry) {
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_EXPIRY_KEY);
      return null;
    }
    return token;
  } catch {
    return null;
  }
};

export async function ensureSession(): Promise<string> {
  const existing = getSessionToken();
  if (existing) return existing;

  const res = await fetch(`${API_URL}/api/sessions`, {
    method: 'POST',
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) throw new ApiError('SESSION_CREATE_FAILED', res.status, 'No pudimos iniciar una sesión segura. Inténtalo de nuevo.');
  const session = await res.json() as { access_token: string; expires_in: number };
  try {
    localStorage.setItem(SESSION_KEY, session.access_token);
    localStorage.setItem(SESSION_EXPIRY_KEY, String(Date.now() + session.expires_in * 1000));
  } catch {
    // La sesión seguirá disponible durante la pestaña, pero no sobrevivirá la recarga.
  }
  return session.access_token;
}

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort('timeout'), opts.timeout ?? API_TIMEOUT);
  opts.signal?.addEventListener('abort', () => controller.abort('cancelled'));

  try {
    const token = API_CONFIGURED ? await ensureSession() : null;
    const isFormData = typeof FormData !== 'undefined' && opts.body instanceof FormData;
    const headers = new Headers({ Accept: 'application/json' });
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (opts.body && !isFormData) headers.set('Content-Type', 'application/json');

    const res = await fetch(`${API_URL}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body ? (isFormData ? opts.body as FormData : JSON.stringify(opts.body)) : undefined,
      signal: controller.signal,
    });
    if (!res.ok) {
      let detail = res.statusText;
      try {
        const j = await res.json();
        detail = j?.error?.message ?? j?.detail ?? detail;
      } catch {
        /* sin cuerpo JSON */
      }
      throw new ApiError(String(detail), res.status, friendlyFor(res.status));
    }
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (controller.signal.aborted && controller.signal.reason === 'timeout') {
      throw new ApiError('timeout', 408, friendlyFor(408));
    }
    throw new ApiError(err instanceof Error ? err.message : 'network', 0, friendlyFor(0));
  } finally {
    clearTimeout(timeout);
  }
}

export const getFriendlyError = (err: unknown): string =>
  err instanceof ApiError ? err.friendly : 'Ocurrió un error inesperado. Inténtalo de nuevo.';
