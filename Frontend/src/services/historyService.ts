import type { HistoryItem } from '../types';
import { apiRequest } from './apiClient';
import { isBackendOnline } from './config';

/** GET /api/historial — null en modo demostración (el historial se construye en el navegador). */
export async function fetchHistory(): Promise<HistoryItem[] | null> {
  if (!isBackendOnline()) return null;
  const data = await apiRequest<{
    items: Array<{
      id: string; type: string; entity_id: string; title: string; summary: string;
      status: string; created_at: string; updated_at: string;
      resource?: Record<string, unknown>;
    }>;
  }>('/api/historial');
  return data.items.map((item) => {
    const type = item.type === 'screen_analysis' ? 'analisis' : item.type === 'procedure' || item.type === 'procedure_step' ? 'tramite' : item.type === 'text' ? 'lectura' : 'conversacion';
    const status = item.status === 'completed' ? 'completada' : item.status === 'in_progress' ? 'en_progreso' : item.status === 'pending' ? 'pendiente' : 'completada';
    const resource = item.resource ?? {};
    return {
      key: `historial:${item.id}`,
      id: item.id,
      type,
      title: item.title,
      subtitle: type === 'tramite' ? 'Trámite' : type === 'analisis' ? 'Análisis de pantalla' : type === 'lectura' ? 'Procesamiento de texto' : 'Conversación',
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      status,
      summary: item.summary || 'Actividad registrada por IncluIA.',
      topics: [type === 'tramite' ? 'Trámite' : type === 'analisis' ? 'Análisis de pantalla' : type === 'lectura' ? 'Lectura' : 'Conversación'],
      progress: typeof resource.progress === 'number' ? resource.progress : undefined,
      log: [],
      messages: [],
    } as HistoryItem;
  });
}

export async function fetchHistoryDetail(id: string): Promise<Record<string, unknown>> {
  return apiRequest(`/api/historial/${encodeURIComponent(id)}`);
}

export async function fetchHistorySummary(id: string): Promise<{ summary: string; simulated: boolean }> {
  return apiRequest(`/api/historial/${encodeURIComponent(id)}/resumen`);
}

export async function deleteHistoryItem(id: string): Promise<void> {
  await apiRequest<void>(`/api/historial/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
