import { useCallback, useSyncExternalStore } from 'react';
import { useAccessibility } from '../contexts/AccessibilityContext';
import { useAppData } from '../contexts/AppDataContext';
import { analyzeScreen, createConversation, getFriendlyError, sendChat } from '../services';
import type { PreparedImage } from '../utils/image';
import { useSpeech } from './useSpeech';

// Conversaciones esperando respuesta: estado global para que el indicador se vea en cualquier página.
let busy = new Set<string>();
const listeners = new Set<() => void>();
const setBusy = (id: string, on: boolean) => {
  busy = new Set(busy);
  if (on) busy.add(id);
  else busy.delete(id);
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Envía mensajes al asistente (backend o modo demostración) y los guarda en la conversación. */
export function useChat() {
  const { conversations, addMessage, setConversationBackendId } = useAppData();
  const { settings } = useAccessibility();
  const { speak } = useSpeech();
  const busySet = useSyncExternalStore(subscribe, () => busy);

  const send = useCallback(
    async (conversationId: string, text: string, image?: PreparedImage, opts?: { tramiteId?: string }) => {
      const conv = conversations.find((c) => c.id === conversationId);
      const history = conv?.messages ?? [];
      addMessage(conversationId, {
        role: 'user',
        content: text,
        image: image ? { name: image.name, thumb: image.thumb } : undefined,
      });
      setBusy(conversationId, true);
      try {
        let remoteId = conv?.backendId;
        if (image) {
          if (!remoteId) {
            const created = await createConversation(conv?.title ?? 'Nueva conversación');
            remoteId = created.id;
            setConversationBackendId(conversationId, created.id);
          }
          const analysis = await analyzeScreen({
            image: image.dataUrl,
            goal: text || 'Describe esta captura y explica qué aparece.',
            imageMeta: { name: image.name, width: image.width, height: image.height },
            context: [],
            language: 'es-CO',
            conversationId: remoteId,
          });
          const sections = [
            `Análisis de **${image.name}**:`,
            analysis.data.summary,
          ];
          if (analysis.data.elements.length) {
            sections.push('### Elementos identificados\n' + analysis.data.elements
              .map((element) => `- **${element.label}**${element.description ? `: ${element.description}` : ''}`)
              .join('\n'));
          }
          if (analysis.data.nextAction) {
            sections.push('### Qué puedes hacer\n' + analysis.data.nextAction);
          }
          if (analysis.data.warnings?.length) {
            sections.push('### Advertencias\n' + analysis.data.warnings
              .map((warning) => `- ${warning}`).join('\n'));
          }
          addMessage(conversationId, {
            role: 'assistant',
            content: sections.join('\n\n'),
            demo: analysis.demo,
          });
          return;
        }

        const res = await sendChat({ history, message: text, tramiteId: conv?.tramiteId ?? opts?.tramiteId, conversationId: remoteId });
        if (res.data.conversation_id) setConversationBackendId(conversationId, res.data.conversation_id);
        const msg = addMessage(conversationId, { role: 'assistant', content: res.data.reply, actions: res.data.actions, demo: res.demo });
        if (settings.voiceReading) speak(msg.content, `msg-${msg.id}`);
      } catch (err) {
        addMessage(conversationId, {
          role: 'assistant',
          error: true,
          content: `${getFriendlyError(err)}\nTu mensaje quedó guardado. Puedes intentarlo de nuevo.`,
        });
      } finally {
        setBusy(conversationId, false);
      }
    },
    [conversations, addMessage, setConversationBackendId, settings.voiceReading, speak],
  );

  return { send, isBusy: (id: string) => busySet.has(id) };
}
