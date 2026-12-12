import type { ChatAction, ChatMessage, ServiceResult } from '../types';
import { apiRequest } from './apiClient';
import { isBackendOnline } from './config';
import { demoChat } from './demoEngine';

export interface ChatRequest {
  history: ChatMessage[];
  message: string;
  image?: string; // dataURL de la imagen adjunta (solo se envía al backend)
  tramiteId?: string;
}

export interface ChatResponse {
  reply: string;
  actions?: ChatAction[];
}

/** POST /api/chat */
export async function sendChat(req: ChatRequest): Promise<ServiceResult<ChatResponse>> {
  if (!isBackendOnline()) {
    return { data: await demoChat(req.message, !!req.image), demo: true };
  }
  const data = await apiRequest<ChatResponse>('/api/chat', {
    method: 'POST',
    body: {
      message: req.message,
      image: req.image,
      tramite_id: req.tramiteId,
      history: req.history.slice(-12).map((m) => ({ role: m.role, content: m.content })),
    },
  });
  return { data, demo: false };
}
