import type { Tramite } from '../types';
import { apiRequest } from './apiClient';
import { isBackendOnline } from './config';

/** GET /api/tramites — devuelve null en modo demostración (se usan los datos locales). */
export async function fetchTramites(): Promise<Tramite[] | null> {
  if (!isBackendOnline()) return null;
  const data = await apiRequest<{ items: Array<Record<string, unknown>>; total: number }>('/api/tramites');
  return data.items.map(mapProcedure);
}

function mapProcedure(raw: Record<string, unknown>): Tramite {
  const statusRaw = String(raw.status ?? 'not_started');
  const status = statusRaw === 'completed' ? 'completado' : statusRaw === 'in_progress' ? 'en_progreso' : 'pendiente';
  const rawSteps = Array.isArray(raw.steps) ? raw.steps as Array<Record<string, unknown>> : [];
  const completedSteps = rawSteps.filter((step) => step.status === 'completed').length;
  return {
    id: String(raw.id),
    name: String(raw.name ?? 'Trámite'),
    shortName: String(raw.name ?? 'Trámite'),
    institution: String(raw.institution ?? 'Institución correspondiente'),
    description: String(raw.description ?? ''),
    summary: String(raw.description ?? ''),
    icon: 'document',
    status,
    completedSteps,
    steps: rawSteps.map((step) => ({
      id: String(step.id),
      title: String(step.title ?? step.instruction ?? 'Paso'),
      short: String(step.instruction ?? step.title ?? ''),
      explanation: String(step.instruction ?? step.title ?? ''),
      mock: 'prepare',
    })),
    estimatedTime: 'Depende de la entidad',
    difficulty: 'Media',
    requirements: Array.isArray(raw.requirements) ? raw.requirements.map(String) : [],
    documents: Array.isArray(raw.documents) ? raw.documents.map((name) => ({ name: String(name), note: 'Documento indicado por la entidad' })) : [],
    faqs: [],
    dataVerified: Boolean(raw.verified),
    createdAt: String(raw.created_at ?? new Date().toISOString()),
    updatedAt: String(raw.updated_at ?? raw.created_at ?? new Date().toISOString()),
    log: [],
  };
}

export interface TramiteTemplate {
  id: string;
  name: string;
  institution: string;
  description: string;
  verified: boolean;
}

export async function fetchTramiteCatalog(): Promise<TramiteTemplate[]> {
  const data = await apiRequest<{ items: TramiteTemplate[] }>('/api/tramites/catalogo');
  return data.items;
}

export async function createTramite(body: Record<string, unknown>): Promise<Tramite> {
  const raw = await apiRequest<Record<string, unknown>>('/api/tramites', { method: 'POST', body });
  return mapProcedure(raw);
}

export async function continueTramite(id: string): Promise<Tramite> {
  const raw = await apiRequest<Record<string, unknown>>(`/api/tramites/${encodeURIComponent(id)}/continuar`, { method: 'POST' });
  return mapProcedure(raw);
}

export async function completeTramiteStep(id: string, stepId: string): Promise<Tramite> {
  const raw = await apiRequest<Record<string, unknown>>(`/api/tramites/${encodeURIComponent(id)}/completar-paso`, { method: 'POST', body: { step_id: stepId } });
  return mapProcedure(raw);
}

export async function finishTramite(id: string): Promise<Tramite> {
  const raw = await apiRequest<Record<string, unknown>>(`/api/tramites/${encodeURIComponent(id)}/finalizar`, { method: 'POST' });
  return mapProcedure(raw);
}

export async function deleteTramite(id: string): Promise<void> {
  await apiRequest<void>(`/api/tramites/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

/** Compatibilidad con estados locales heredados; el progreso real usa los endpoints específicos. */
export async function patchTramite(id: string, patch: Pick<Tramite, 'completedSteps' | 'status'>): Promise<boolean> {
  if (!isBackendOnline()) return false;
  if (patch.status === 'completado') {
    await finishTramite(id);
  }
  return true;
}
