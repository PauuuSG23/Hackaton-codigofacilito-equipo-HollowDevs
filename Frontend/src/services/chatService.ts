import type { ChatAction, ChatMessage, ServiceResult } from '../types';
import { apiRequest } from './apiClient';
import { isBackendOnline } from './config';
import { demoChat } from './demoEngine';

export interface ChatRequest {
  history: ChatMessage[];
  message: string;
  image?: string; // dataURL de la imagen adjunta (solo se envía al backend)
  tramiteId?: string;
  conversationId?: string;
}

export interface ChatResponse {
  reply: string;
  actions?: ChatAction[];
  conversation_id?: string;
}

export async function createConversation(title = 'Nueva conversación'): Promise<{ id: string }> {
  const data = await apiRequest<{ id: string }>('/api/conversations', {
    method: 'POST',
    body: { title },
  });
  return data;
}

export async function deleteConversation(conversationId: string): Promise<void> {
  await apiRequest<void>(`/api/conversations/${encodeURIComponent(conversationId)}`, { method: 'DELETE' });
}

export async function fetchConversations(): Promise<Array<{ id: string; title: string; created_at: string; updated_at: string }>> {
  const data = await apiRequest<{ items: Array<{ id: string; title: string; created_at: string; updated_at: string }> }>('/api/conversations');
  return data.items;
}

export async function fetchConversation(conversationId: string): Promise<{
  id: string; title: string; created_at: string; updated_at: string;
  messages: Array<{ id: string; role: 'user' | 'assistant'; content: string; created_at: string }>;
}> {
  return apiRequest(`/api/conversations/${encodeURIComponent(conversationId)}`);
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
      conversation_id: req.conversationId,
    },
  });
  return {
    data: {
      reply: (data as unknown as { response?: string }).response ?? (data as unknown as { reply?: string }).reply ?? '',
      actions: data.actions,
      conversation_id: (data as unknown as { conversation_id?: string }).conversation_id,
    },
    demo: false,
  };
}
