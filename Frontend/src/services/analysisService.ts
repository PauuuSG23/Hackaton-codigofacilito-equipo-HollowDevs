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
  conversationId?: string;
}

/** POST /api/analizar */
export async function analyzeScreen(req: AnalyzeRequest): Promise<ServiceResult<AnalysisResult>> {
  if (!isBackendOnline()) {
    return { data: await demoAnalyze(req.goal, req.imageMeta, req.context.length), demo: true };
  }
  const form = new FormData();
  const response = await fetch(req.image);
  const blob = await response.blob();
  form.set('image', blob, req.imageMeta.name);
  form.set('goal', req.goal);
  if (req.conversationId) form.set('conversation_id', req.conversationId);

  const data = await apiRequest<{
    status: string;
    id: string;
    analysis: {
      title: string;
      description: string;
      elements: { type: string; label: string; location: string }[];
      next_step: { number: number; title: string; instruction: string; requires_new_screenshot: boolean } | null;
      needs_clarification: boolean;
      warnings: string[];
    };
    simulated: boolean;
  }>('/api/analizar', {
    method: 'POST',
    timeout: 60000,
    body: form,
  });
  return {
    data: {
      summary: data.analysis.description,
      steps: data.analysis.next_step
        ? [{ title: data.analysis.next_step.title, detail: data.analysis.next_step.instruction, icon: 'pointer' }]
        : [],
      elements: data.analysis.elements.map((element) => ({
        label: element.label,
        kind: element.type === 'button' ? 'boton' : element.type === 'field' ? 'campo' : element.type === 'link' ? 'enlace' : element.type === 'menu' ? 'menu' : element.type === 'image' ? 'imagen' : 'texto',
        description: element.location,
      })),
      nextAction: data.analysis.next_step?.instruction ?? (data.analysis.needs_clarification ? 'Indica qué deseas hacer o comparte una captura más clara.' : 'Revisa la pantalla con calma.'),
      warnings: [...(data.analysis.warnings ?? []), ...(data.analysis.needs_clarification ? ['Se requiere aclaración antes de continuar.'] : [])],
      demo: data.simulated,
    },
    demo: data.simulated,
  };
}
