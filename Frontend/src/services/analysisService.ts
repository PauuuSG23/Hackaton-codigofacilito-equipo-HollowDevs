import type { AnalysisResult, ServiceResult } from '../types';
import { apiRequest } from './apiClient';
import { isBackendOnline } from './config';
import { demoAnalyze } from './demoEngine';

export interface AnalyzeRequest {
  image: string; // dataURL PNG/JPEG
  goal: string;
  imageMeta: { name: string; width: number; height: number };
  /** Contexto de capturas anteriores de la misma actividad */
  context: { goal: string; summary: string; nextAction: string }[];
  language: string;
}

/** POST /api/analizar */
export async function analyzeScreen(req: AnalyzeRequest): Promise<ServiceResult<AnalysisResult>> {
  if (!isBackendOnline()) {
    return { data: await demoAnalyze(req.goal, req.imageMeta, req.context.length), demo: true };
  }
  const data = await apiRequest<Omit<AnalysisResult, 'demo'>>('/api/analizar', {
    method: 'POST',
    timeout: 60000,
    body: { image: req.image, goal: req.goal, context: req.context, language: req.language },
  });
  return { data: { ...data, demo: false }, demo: false };
}
