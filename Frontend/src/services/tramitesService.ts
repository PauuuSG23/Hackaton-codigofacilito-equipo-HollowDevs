import type { Tramite } from '../types';
import { apiRequest } from './apiClient';
import { isBackendOnline } from './config';

/** GET /api/tramites — devuelve null en modo demostración (se usan los datos locales). */
export async function fetchTramites(): Promise<Tramite[] | null> {
  if (!isBackendOnline()) return null;
  return apiRequest<Tramite[]>('/api/tramites');
}

/** PATCH /api/tramites/{id} — sincroniza el progreso confirmado por el usuario. */
export async function patchTramite(id: string, patch: Pick<Tramite, 'completedSteps' | 'status'>): Promise<boolean> {
  if (!isBackendOnline()) return false;
  await apiRequest(`/api/tramites/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { completed_steps: patch.completedSteps, status: patch.status },
  });
  return true;
}
