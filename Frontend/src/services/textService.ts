import type { ServiceResult } from '../types';
import { apiRequest } from './apiClient';
import { isBackendOnline } from './config';
import { demoSimplify } from './demoEngine';

export const TRANSLATE_LANGUAGES = [
  { code: 'en', label: 'Inglés' },
  { code: 'pt', label: 'Portugués' },
  { code: 'fr', label: 'Francés' },
  { code: 'es', label: 'Español sencillo' },
] as const;

export class FeatureUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FeatureUnavailableError';
  }
}

/** POST /api/simplificar */
export async function simplifyText(text: string, language = 'es'): Promise<ServiceResult<string>> {
  if (!isBackendOnline()) return { data: await demoSimplify(text), demo: true };
  const res = await apiRequest<{ text?: string; result?: string }>('/api/simplificar', { method: 'POST', body: { text, language } });
  return { data: res.result ?? res.text ?? '', demo: false };
}

/** POST /api/traducir — requiere el servicio de IA; en demostración no se simula. */
export async function translateText(text: string, target: string): Promise<ServiceResult<string>> {
  if (!isBackendOnline()) {
    throw new FeatureUnavailableError(
      'La traducción necesita el servidor de IA (Amazon Bedrock). En el modo de demostración no se traduce el texto.',
    );
  }
  const res = await apiRequest<{ text: string; result: string }>('/api/traducir', { method: 'POST', body: { text, language: target } });
  return { data: res.text ?? res.result, demo: false };
}
