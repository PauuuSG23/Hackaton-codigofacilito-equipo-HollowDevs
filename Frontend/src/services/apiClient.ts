import { API_TIMEOUT, API_URL } from './config';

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
}

export async function apiRequest<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort('timeout'), opts.timeout ?? API_TIMEOUT);
  opts.signal?.addEventListener('abort', () => controller.abort('cancelled'));

  try {
    const res = await fetch(`${API_URL}${path}`, {
      method: opts.method ?? 'GET',
      headers: opts.body ? { 'Content-Type': 'application/json', Accept: 'application/json' } : { Accept: 'application/json' },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: controller.signal,
    });
    if (!res.ok) {
      let detail = res.statusText;
      try {
        const j = await res.json();
        detail = j?.detail ?? detail;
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
