import { CalendarDays, ChevronLeft, ChevronRight, History, Layers, MessageCircle, Search, SearchX, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { HistoryDetail } from '../components/HistoryDetail';
import { HISTORY_ICONS, TYPE_LABEL } from '../components/historyMeta';
import { TRAMITE_ICONS } from '../components/tramites/tramiteIcons';
import { Accent, DemoNotice, EmptyState, HeroBanner, Modal, ProgressBar, Select, StatusBadge } from '../components/ui';
import { useAppData } from '../contexts/AppDataContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useHistoryItems } from '../hooks/useHistory';
import { useMediaQuery } from '../hooks/useMediaQuery';
import type { ActivityStatus, ActivityType, HistoryItem } from '../types';
import { cn } from '../utils/cn';
import { daysAgo, formatRelative, isToday } from '../utils/format';

type DateFilter = 'todo' | 'hoy' | '7d' | '30d';
const PAGE_SIZE = 5;

const normalize = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

function HistoryRow({ item, selected, onSelect }: { item: HistoryItem; selected: boolean; onSelect: () => void }) {
  const Icon = item.tramite ? TRAMITE_ICONS[item.tramite.icon] : HISTORY_ICONS[item.type];
  return (
    <li className="relative flex gap-4">
      <span
        className={cn('relative z-10 mt-7 h-5 w-5 shrink-0 rounded-full border-2', selected ? 'border-primary bg-primary ring-4 ring-soft/40' : 'border-line-strong bg-surface')}
        aria-hidden
      />
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={cn(
          'flex min-w-0 flex-1 flex-wrap items-center gap-4 rounded-3xl border bg-surface p-4 text-left shadow-soft transition-all hover:-translate-y-0.5 hover:shadow-card',
          selected ? 'border-primary ring-2 ring-primary/30' : 'border-line',
        )}
      >
        <span className="icon-tile h-14 w-14" aria-hidden>
          <Icon className="h-7 w-7" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[1.12rem] font-bold leading-tight">{item.title}</span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-ink/75">
            <span className="inline-flex items-center gap-1">
              <CalendarDays className="h-4 w-4" aria-hidden /> {formatRelative(item.updatedAt)}
            </span>
            <span className="text-muted">{TYPE_LABEL[item.type]}</span>
          </span>
          {item.progress !== undefined && (
            <span className="mt-2 flex items-center gap-3">
              <ProgressBar value={item.progress} size="sm" className="max-w-[220px]" tone={item.status === 'completada' ? 'success' : item.status === 'pendiente' ? 'warning' : 'primary'} label={`Progreso de ${item.title}`} />
              <span className="text-sm font-bold">{item.progress}%</span>
            </span>
          )}
        </span>
        <StatusBadge status={item.status} />
        <ChevronRight className="h-6 w-6 text-accent" aria-hidden />
      </button>
    </li>
  );
}

export function HistoryPage() {
  useDocumentTitle('Historial');
  const items = useHistoryItems();
  const { usingDemoData } = useAppData();
  const wide = useMediaQuery('(min-width: 1280px)');

  const [query, setQuery] = useState('');
  const [date, setDate] = useState<DateFilter>('todo');
  const [status, setStatus] = useState<'todos' | ActivityStatus>('todos');
  const [type, setType] = useState<'todos' | ActivityType>('todos');
  const [page, setPage] = useState(1);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [autoSelect, setAutoSelect] = useState(true);
  const closePanel = () => {
    setAutoSelect(false);
    setSelectedKey(null);
  };

  const filtered = useMemo(() => {
    const q = normalize(query.trim());
    return items.filter((it) => {
      if (q && !normalize(`${it.title} ${it.subtitle} ${it.summary} ${it.topics.join(' ')}`).includes(q)) return false;
      if (status !== 'todos' && it.status !== status) return false;
      if (type !== 'todos' && it.type !== type) return false;
      if (date === 'hoy' && !isToday(it.updatedAt)) return false;
      if (date === '7d' && daysAgo(it.updatedAt) > 7) return false;
      if (date === '30d' && daysAgo(it.updatedAt) > 30) return false;
      return true;
    });
  }, [items, query, status, type, date]);

  useEffect(() => setPage(1), [query, status, type, date]);

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  // En escritorio, selecciona la primera actividad por defecto (como en el diseño)
  useEffect(() => {
    if (wide && autoSelect && !selectedKey && visible[0]) setSelectedKey(visible[0].key);
  }, [wide, autoSelect, selectedKey, visible]);

  const selected = items.find((i) => i.key === selectedKey) ?? null;
  const activeFilters = (query ? 1 : 0) + (date !== 'todo' ? 1 : 0) + (status !== 'todos' ? 1 : 0) + (type !== 'todos' ? 1 : 0);

  const QUICK = [
    { label: 'Hoy', icon: CalendarDays, active: date === 'hoy', onClick: () => setDate(date === 'hoy' ? 'todo' : 'hoy') },
    { label: 'Esta semana', icon: CalendarDays, active: date === '7d', onClick: () => setDate(date === '7d' ? 'todo' : '7d') },
    { label: 'Trámites', icon: Layers, active: type === 'tramite', onClick: () => setType(type === 'tramite' ? 'todos' : 'tramite') },
    { label: 'Consultas', icon: MessageCircle, active: type === 'conversacion', onClick: () => setType(type === 'conversacion' ? 'todos' : 'conversacion') },
  ];

  const clearFilters = () => {
    setQuery('');
    setDate('todo');
    setStatus('todos');
    setType('todos');
  };

  return (
    <div className="space-y-5">
      <HeroBanner
        size="sm"
        title={
          <>
            Historial <Accent>de actividades</Accent>
          </>
        }
        description="Revisa tus interacciones anteriores, retoma ayudas y continúa tus trámites."
      />

      {/* Filtros */}
      <section aria-label="Buscar y filtrar" className="space-y-4 rounded-4xl border border-line bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <div className="relative flex-1">
            <label htmlFor="buscar-historial" className="sr-only">
              Buscar en mi historial
            </label>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-6 w-6 -translate-y-1/2 text-muted" aria-hidden />
            <input
              id="buscar-historial"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar trámite, institución o palabra clave…"
              className="field min-h-[54px] rounded-full pl-12 text-lg"
            />
          </div>
          <span className="hidden h-10 w-px bg-line-strong xl:block" aria-hidden />
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtros rápidos">
            {QUICK.map((q) => (
              <button
                key={q.label}
                type="button"
                aria-pressed={q.active}
                onClick={q.onClick}
                className={cn(
                  'inline-flex min-h-[52px] items-center gap-2 rounded-full border px-5 text-base font-semibold transition-colors',
                  q.active ? 'border-transparent bg-grad-primary text-primary-fg shadow-button' : 'border-line bg-surface text-ink hover:border-soft hover:bg-lavender-light',
                )}
              >
                <q.icon className="h-5 w-5" aria-hidden />
                {q.label}
              </button>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Select
            label="Estado"
            value={status}
            onChange={(e) => setStatus(e.target.value as typeof status)}
            options={[
              { value: 'todos', label: 'Todos los estados' },
              { value: 'completada', label: 'Completada' },
              { value: 'en_progreso', label: 'En progreso' },
              { value: 'en_seguimiento', label: 'En seguimiento' },
              { value: 'pendiente', label: 'Pendiente' },
            ]}
          />
          <Select
            label="Fecha"
            icon={CalendarDays}
            value={date}
            onChange={(e) => setDate(e.target.value as DateFilter)}
            options={[
              { value: 'todo', label: 'Todo el periodo' },
              { value: 'hoy', label: 'Hoy' },
              { value: '7d', label: 'Últimos 7 días' },
              { value: '30d', label: 'Últimos 30 días' },
            ]}
          />
          <Select
            label="Tipo de actividad"
            value={type}
            onChange={(e) => setType(e.target.value as typeof type)}
            options={[
              { value: 'todos', label: 'Todas las actividades' },
              { value: 'conversacion', label: 'Conversaciones' },
              { value: 'analisis', label: 'Análisis de pantalla' },
              { value: 'tramite', label: 'Trámites' },
              { value: 'lectura', label: 'Lecturas' },
            ]}
          />
        </div>
        {activeFilters > 0 && (
          <button type="button" onClick={clearFilters} className="inline-flex min-h-[44px] items-center gap-2 font-semibold text-accent hover:underline">
            <X className="h-4 w-4" aria-hidden /> Quitar filtros ({activeFilters})
          </button>
        )}
      </section>

      {usingDemoData && <DemoNotice>El historial incluye actividades ficticias de ejemplo. Puedes borrarlas desde tu perfil.</DemoNotice>}

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.95fr)]">
        <section aria-labelledby="sesiones-h">
          <h2 id="sesiones-h" className="mb-3 text-[1.55rem] font-extrabold">
            Mis sesiones anteriores
          </h2>
          <p className="sr-only" role="status" aria-live="polite">
            {filtered.length} actividad(es) encontradas.
          </p>
          {filtered.length === 0 ? (
            <EmptyState icon={items.length === 0 ? History : SearchX} title={items.length === 0 ? 'Tu historial está vacío' : 'No encontramos actividades'}>
              {items.length === 0 ? 'Cuando uses el asistente, analices una pantalla o avances en un trámite, aparecerá aquí.' : 'Prueba con otras palabras o quita algunos filtros.'}
            </EmptyState>
          ) : (
            <>
              <ol className="relative space-y-3">
                <span className="absolute bottom-8 left-[9px] top-8 w-0.5 bg-line-strong" aria-hidden />
                {visible.map((it) => (
                  <HistoryRow key={it.key} item={it} selected={it.key === selectedKey} onSelect={() => setSelectedKey(it.key)} />
                ))}
              </ol>
              <nav aria-label="Paginación" className="mt-5 flex flex-wrap items-center justify-between gap-3">
                <p className="text-ink/80">
                  Mostrando <strong>{visible.length}</strong> de <strong>{filtered.length}</strong> actividades
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPage(current - 1)}
                    disabled={current === 1}
                    className="grid h-12 w-12 place-items-center rounded-2xl border border-line bg-surface shadow-soft hover:border-soft disabled:opacity-40"
                    aria-label="Página anterior"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden />
                  </button>
                  {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPage(p)}
                      aria-current={p === current ? 'page' : undefined}
                      aria-label={`Página ${p}`}
                      className={cn(
                        'grid h-12 w-12 place-items-center rounded-2xl text-lg font-bold',
                        p === current ? 'bg-grad-primary text-primary-fg shadow-button' : 'border border-line bg-surface hover:border-soft',
                      )}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => setPage(current + 1)}
                    disabled={current === pages}
                    className="grid h-12 w-12 place-items-center rounded-2xl border border-line bg-surface shadow-soft hover:border-soft disabled:opacity-40"
                    aria-label="Página siguiente"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden />
                  </button>
                </div>
              </nav>
            </>
          )}
        </section>

        {/* Panel de detalle: en escritorio, columna fija; en pantallas pequeñas, panel lateral */}
        {wide ? (
          <aside aria-label="Detalle de la actividad" className="sticky top-4 h-fit rounded-4xl border border-line bg-surface p-5 shadow-card">
            {selected ? (
              <HistoryDetail key={selected.key} item={selected} onClose={closePanel} inline />
            ) : (
              <EmptyState icon={History} title="Selecciona una actividad">
                Elige una sesión de la lista para ver su especificación, actividades y mensajes.
              </EmptyState>
            )}
          </aside>
        ) : (
          <Modal open={!!selected} onClose={closePanel} title="Detalle de la actividad" variant="drawer">
            {selected && <HistoryDetail key={selected.key} item={selected} onClose={closePanel} />}
          </Modal>
        )}
      </div>
    </div>
  );
}
