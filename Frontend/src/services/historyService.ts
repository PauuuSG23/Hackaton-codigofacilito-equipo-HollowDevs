import type { HistoryItem } from '../types';
import { apiRequest } from './apiClient';
import { isBackendOnline } from './config';

/** GET /api/historial — null en modo demostración (el historial se construye en el navegador). */
export async function fetchHistory(): Promise<HistoryItem[] | null> {
  if (!isBackendOnline()) return null;
  return apiRequest<HistoryItem[]>('/api/historial');
}
