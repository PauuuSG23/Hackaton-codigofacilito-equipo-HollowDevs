import { apiRequest } from './apiClient';
import { API_CONFIGURED } from './config';

export interface HealthResponse {
  status: string;
  model?: string;
}

/** GET /health */
export async function checkHealth(): Promise<HealthResponse | null> {
  if (!API_CONFIGURED) return null;
  return apiRequest<HealthResponse>('/health', { timeout: 6000 });
}
