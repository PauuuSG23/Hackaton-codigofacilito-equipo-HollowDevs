import { useEffect, useMemo, useState } from 'react';
import { useAppData } from '../contexts/AppDataContext';
import type { ActivityStatus, HistoryItem, TramiteStatus } from '../types';
import { minutesBetween, toPlainText } from '../utils/format';
import { useBackend } from '../contexts/BackendContext';
import { fetchHistory } from '../services';

const tramiteStatus: Record<TramiteStatus, ActivityStatus> = {
  completado: 'completada',
  en_progreso: 'en_progreso',
  pendiente: 'pendiente',
};

export const progressOf = (completed: number, total: number) => (total === 0 ? 0 : Math.round((completed / total) * 100));

/** Une conversaciones, análisis, lecturas y trámites en un único historial. */
export function useHistoryItems(): HistoryItem[] {
  const { conversations, analyses, readings, tramites } = useAppData();
  const { status } = useBackend();
  const [remoteItems, setRemoteItems] = useState<HistoryItem[]>([]);

  useEffect(() => {
    if (status !== 'online') return;
    void fetchHistory()
      .then((items) => setRemoteItems(items ?? []))
      .catch(() => setRemoteItems([]));
  }, [status]);

  return useMemo(() => {
    const items: HistoryItem[] = [];

    conversations
      .filter((c) => c.messages.some((m) => m.role === 'user'))
      .forEach((c) => {
        const linked = c.tramiteId ? tramites.find((t) => t.id === c.tramiteId) : undefined;
        const firstUser = c.messages.find((m) => m.role === 'user');
        items.push({
          key: `conversacion:${c.id}`,
          id: c.id,
          type: 'conversacion',
          title: c.title,
          subtitle: 'Conversación con el asistente',
          createdAt: c.createdAt,
          updatedAt: c.updatedAt,
          durationMin: minutesBetween(c.createdAt, c.updatedAt),
          status: linked && linked.status !== 'completado' ? 'en_seguimiento' : 'completada',
          summary: firstUser
            ? `Consultaste: «${toPlainText(firstUser.content).slice(0, 140)}». El asistente te respondió con ${c.messages.filter((m) => m.role === 'assistant').length} mensaje(s) en lenguaje sencillo.`
            : 'Conversación con el asistente.',
          topics: [linked ? linked.shortName : 'Consulta', 'Asistente'],
          log: c.messages.map((m) => ({ at: m.createdAt, text: m.role === 'user' ? 'Escribiste una pregunta.' : 'El asistente respondió.' })),
          messages: c.messages.map((m) => ({ role: m.role, text: toPlainText(m.content), at: m.createdAt })),
        });
      });

    analyses.forEach((a) => {
      const last = a.rounds[a.rounds.length - 1];
      items.push({
        key: `analisis:${a.id}`,
        id: a.id,
        type: 'analisis',
        title: a.title,
        subtitle: `${a.rounds.length} captura(s) analizada(s)`,
        createdAt: a.createdAt,
        updatedAt: a.updatedAt,
        durationMin: minutesBetween(a.createdAt, a.updatedAt),
        status: a.status,
        summary: last
          ? `Objetivo: «${a.goal || 'entender la pantalla'}». Última recomendación: ${last.result.nextAction}`
          : `Objetivo: «${a.goal || 'entender la pantalla'}».`,
        topics: ['Análisis de pantalla', ...(a.rounds.some((r) => r.result.demo) ? ['Demostración'] : [])],
        log: a.rounds.map((r, i) => ({ at: r.createdAt, text: `Captura ${i + 1} analizada: ${r.imageName}.` })),
        messages: a.rounds.flatMap((r) => [
          { role: 'user' as const, text: r.goal || 'Explícame esta pantalla.', at: r.createdAt },
          { role: 'assistant' as const, text: r.result.steps.map((s, i) => `${i + 1}. ${s.title} ${s.detail}`).join('\n'), at: r.createdAt },
        ]),
      });
    });

    readings.forEach((r) => {
      items.push({
        key: `lectura:${r.id}`,
        id: r.id,
        type: 'lectura',
        title: r.mode === 'escuchar' ? 'Lectura en voz alta' : r.mode === 'traducir' ? 'Traducción de texto' : 'Texto simplificado',
        subtitle: 'Leer y comprender',
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        durationMin: minutesBetween(r.createdAt, r.updatedAt),
        status: 'completada',
        summary: `Texto: «${r.original.slice(0, 160)}${r.original.length > 160 ? '…' : ''}»`,
        topics: ['Lectura', r.mode === 'escuchar' ? 'Voz alta' : r.mode === 'traducir' ? 'Traducción' : 'Simplificación'],
        log: [{ at: r.createdAt, text: 'Usaste Leer y comprender.' }],
        messages: [
          { role: 'user', text: r.original, at: r.createdAt },
          ...(r.result ? [{ role: 'assistant' as const, text: toPlainText(r.result), at: r.updatedAt }] : []),
        ],
      });
    });

    tramites.forEach((t) => {
      if (t.log.length === 0) return;
      const progress = progressOf(t.completedSteps, t.steps.length);
      items.push({
        key: `tramite:${t.id}`,
        id: t.id,
        type: 'tramite',
        title: t.name,
        subtitle: t.institution,
        createdAt: t.createdAt,
        updatedAt: t.updatedAt,
        status: tramiteStatus[t.status],
        summary: t.summary,
        topics: ['Trámite', t.institution.split('–')[0].trim()],
        progress,
        log: t.log,
        messages: conversations
          .filter((c) => c.tramiteId === t.id)
          .flatMap((c) => c.messages.map((m) => ({ role: m.role, text: toPlainText(m.content), at: m.createdAt }))),
        tramite: t,
      });
    });

    if (status === 'online' && remoteItems.length > 0) {
      items.length = 0;
      items.push(...remoteItems);
    }
    return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [conversations, analyses, readings, tramites, status, remoteItems]);
}
