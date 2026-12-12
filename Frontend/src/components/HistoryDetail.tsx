import {
  CalendarDays,
  Check,
  CircleCheck,
  CirclePlay,
  ClipboardList,
  Clock3,
  Download,
  FileText,
  FolderOpen,
  Info,
  List,
  MessageCircle,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppData } from '../contexts/AppDataContext';
import { buildTramiteSummary } from '../pages/TramiteGuidePage';
import type { HistoryItem } from '../types';
import { downloadText, slugify } from '../utils/download';
import { formatDateTime, formatRelative } from '../utils/format';
import { HISTORY_ICONS, TYPE_LABEL } from './historyMeta';
import { Button, ConfirmDialog, ProgressRing, StatusBadge, Tabs } from './ui';

type Tab = 'spec' | 'actividades' | 'mensajes';

const Block = ({ icon: Icon, title, children }: { icon: typeof Info; title: string; children: React.ReactNode }) => (
  <section className="rounded-2xl border border-line bg-surface p-4">
    <h4 className="mb-1.5 flex items-center gap-2 font-bold">
      <Icon className="h-5 w-5 text-accent" aria-hidden /> {title}
    </h4>
    <div className="text-[0.97rem] text-ink/85">{children}</div>
  </section>
);

export function HistoryDetail({ item, onClose, inline }: { item: HistoryItem; onClose: () => void; inline?: boolean }) {
  const [tab, setTab] = useState<Tab>('spec');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const navigate = useNavigate();
  const data = useAppData();
  const Icon = HISTORY_ICONS[item.type];
  const t = item.tramite;
  const linkedConversation =
    item.type === 'conversacion' ? item.id : item.type === 'tramite' ? data.conversations.find((c) => c.tramiteId === item.id)?.id : undefined;

  const repeatHelp = () => {
    if (item.type === 'tramite') return navigate(`/tramites/${item.id}/continuar`);
    if (item.type === 'analisis') {
      const a = data.analyses.find((x) => x.id === item.id);
      return navigate(`/analizar?goal=${encodeURIComponent(a?.goal ?? '')}`);
    }
    if (item.type === 'lectura') {
      const r = data.readings.find((x) => x.id === item.id);
      return navigate(`/leer?texto=${encodeURIComponent(r?.original ?? '')}`);
    }
    const c = data.conversations.find((x) => x.id === item.id);
    const firstUser = c?.messages.find((m) => m.role === 'user');
    navigate(`/asistente?q=${encodeURIComponent(firstUser?.content ?? item.title)}`);
  };

  const download = () => {
    const content = t
      ? buildTramiteSummary(t)
      : [
          `RESUMEN DE ACTIVIDAD — IncluIA`,
          `================================`,
          `Actividad: ${item.title} (${TYPE_LABEL[item.type]})`,
          `Creada: ${formatDateTime(item.createdAt)}`,
          `Última actualización: ${formatDateTime(item.updatedAt)}`,
          item.durationMin ? `Duración aproximada: ${item.durationMin} min` : '',
          '',
          `Resumen: ${item.summary}`,
          '',
          'Mensajes:',
          ...item.messages.map((m) => `[${formatDateTime(m.at)}] ${m.role === 'user' ? 'Tú' : 'IncluIA'}: ${m.text}`),
        ].join('\n');
    downloadText(`incluia-${slugify(item.title)}.txt`, content);
  };

  const remove = () => {
    if (item.type === 'conversacion') data.deleteConversation(item.id);
    if (item.type === 'analisis') data.deleteAnalysis(item.id);
    if (item.type === 'lectura') data.deleteReading(item.id);
    if (item.type === 'tramite') data.deleteTramite(item.id);
    setConfirmDelete(false);
    onClose();
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start gap-3 rounded-3xl bg-grad-hero p-4">
        <span className="icon-tile h-16 w-16 bg-surface" aria-hidden>
          <Icon className="h-8 w-8" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-xl font-extrabold leading-tight">{item.title}</h3>
          <p className="text-sm text-muted">{item.subtitle}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink/80">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-4 w-4" aria-hidden /> {formatRelative(item.createdAt)}
            </span>
            {item.durationMin !== undefined && (
              <span className="inline-flex items-center gap-1">
                <Clock3 className="h-4 w-4" aria-hidden /> Duración: {item.durationMin} min
              </span>
            )}
          </p>
          <StatusBadge status={item.status} className="mt-2" />
        </div>
        {item.progress !== undefined && <ProgressRing value={item.progress} size={92} />}
        {inline && (
          <button type="button" onClick={onClose} className="-mr-1 -mt-1 grid h-11 w-11 shrink-0 place-items-center rounded-xl text-muted hover:bg-surface hover:text-ink" aria-label="Cerrar panel">
            <X className="h-6 w-6" aria-hidden />
          </button>
        )}
      </div>

      <div className="mt-4">
        <Tabs<Tab>
          idPrefix={`hist-${item.key}`}
          label="Detalle de la actividad"
          value={tab}
          onChange={setTab}
          tabs={[
            { id: 'spec', label: 'Especificación', icon: FileText },
            { id: 'actividades', label: 'Actividades', icon: List },
            { id: 'mensajes', label: 'Mensajes', icon: MessageCircle },
          ]}
        />
      </div>

      <div role="tabpanel" id={`hist-${item.key}-panel-${tab}`} aria-labelledby={`hist-${item.key}-tab-${tab}`} tabIndex={0} className="mt-4 flex-1 space-y-3">
        {tab === 'spec' &&
          (t ? (
            <>
              <Block icon={Info} title="Descripción">
                {t.summary}
              </Block>
              <Block icon={ClipboardList} title="Requisitos">
                <ul className="space-y-1">
                  {t.requirements.map((r) => (
                    <li key={r} className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden /> {r}
                    </li>
                  ))}
                </ul>
                {!t.dataVerified && <p className="mt-1 text-xs text-warning">Ejemplo de demostración, sin verificar.</p>}
              </Block>
              <Block icon={FolderOpen} title="Documentos">
                <ul className="space-y-1">
                  {t.documents.map((d) => (
                    <li key={d.name}>
                      {d.name} <span className="text-muted">{d.note}</span>
                    </li>
                  ))}
                </ul>
              </Block>
              <Block icon={CircleCheck} title="Pasos realizados">
                {t.completedSteps === 0 ? (
                  <p className="text-muted">Aún no hay pasos confirmados.</p>
                ) : (
                  <ul className="space-y-1">
                    {t.steps.slice(0, t.completedSteps).map((s, i) => (
                      <li key={s.title} className="flex items-center gap-2">
                        <CircleCheck className="h-5 w-5 shrink-0 text-success" aria-hidden /> {i + 1}. {s.title}
                      </li>
                    ))}
                  </ul>
                )}
              </Block>
              <Block icon={CirclePlay} title="Próximos pasos">
                {t.completedSteps >= t.steps.length ? (
                  <p className="text-success">Trámite completado.</p>
                ) : (
                  <ul className="space-y-1">
                    {t.steps.slice(t.completedSteps).map((s, i) => (
                      <li key={s.title} className="flex items-center gap-2">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-lavender text-xs font-bold text-accent">{t.completedSteps + i + 1}</span>
                        {s.title}
                      </li>
                    ))}
                  </ul>
                )}
              </Block>
            </>
          ) : (
            <>
              <Block icon={Info} title="Resumen de la interacción">
                {item.summary}
              </Block>
              <Block icon={List} title="Temas abordados">
                <ul className="flex flex-wrap gap-2">
                  {item.topics.map((tp) => (
                    <li key={tp} className="rounded-full bg-lavender px-3 py-1 text-sm font-semibold text-accent">
                      {tp}
                    </li>
                  ))}
                </ul>
              </Block>
              <Block icon={CalendarDays} title="Fechas">
                <p>Creada: {formatDateTime(item.createdAt)}</p>
                <p>Última actualización: {formatDateTime(item.updatedAt)}</p>
              </Block>
            </>
          ))}

        {tab === 'actividades' && (
          <ol className="relative space-y-3 border-l-2 border-line-strong pl-5">
            {item.log.length === 0 && <li className="text-muted">No hay actividades registradas.</li>}
            {[...item.log].reverse().map((l, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-primary ring-4 ring-surface" aria-hidden />
                <p className="font-medium">{l.text}</p>
                <p className="text-sm text-muted">{formatDateTime(l.at)}</p>
              </li>
            ))}
          </ol>
        )}

        {tab === 'mensajes' && (
          <ul className="space-y-2">
            {item.messages.length === 0 && <li className="text-muted">No hay mensajes asociados a esta actividad.</li>}
            {item.messages.map((m, i) => (
              <li key={i} className={`rounded-2xl px-4 py-2.5 ${m.role === 'user' ? 'ml-6 bg-lavender' : 'mr-6 border border-line bg-lavender-light'}`}>
                <p className="text-xs font-bold text-accent">{m.role === 'user' ? 'Tú' : 'IncluIA'} · {formatRelative(m.at)}</p>
                <p className="whitespace-pre-line text-[0.97rem]">{m.text}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2">
        {item.type === 'tramite' && (
          <Button icon={CirclePlay} onClick={() => navigate(`/tramites/${item.id}/continuar`)} className="col-span-2 sm:col-span-1">
            Retomar trámite
          </Button>
        )}
        {linkedConversation && (
          <Button icon={MessageCircle} variant={item.type === 'tramite' ? 'secondary' : 'primary'} onClick={() => navigate(`/asistente?c=${linkedConversation}`)} className="col-span-2 sm:col-span-1">
            Abrir conversación
          </Button>
        )}
        <Button variant="secondary" icon={RotateCcw} onClick={repeatHelp}>
          Repetir ayuda
        </Button>
        <Button variant="secondary" icon={Download} onClick={download}>
          Descargar resumen
        </Button>
        <Button variant="danger-outline" icon={Trash2} onClick={() => setConfirmDelete(true)}>
          Eliminar
        </Button>
        <Button variant="ghost" icon={X} onClick={onClose}>
          Cerrar panel
        </Button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        danger
        title="¿Eliminar esta actividad?"
        message={
          item.type === 'tramite'
            ? `Se eliminará «${item.title}» del historial y también de «Mis trámites». No se puede deshacer.`
            : `Se eliminará «${item.title}» de tu historial. No se puede deshacer.`
        }
        confirmLabel="Sí, eliminar"
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
