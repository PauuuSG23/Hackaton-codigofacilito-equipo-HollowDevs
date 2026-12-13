import { ArrowRight, CalendarDays, CircleCheck, ClipboardList, Eye, Hourglass, Layers, RotateCcw, Sparkles, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { TRAMITE_ICONS } from '../components/tramites/tramiteIcons';
import { Button, ButtonLink, DemoNotice, EmptyState, HeroBanner, ProgressBar, Select, StatusBadge } from '../components/ui';
import { useAppData } from '../contexts/AppDataContext';
import { useBackend } from '../contexts/BackendContext';
import { useToast } from '../contexts/ToastContext';
import { fetchTramiteCatalog, type TramiteTemplate } from '../services';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { progressOf } from '../hooks/useHistory';
import type { Tramite, TramiteStatus } from '../types';
import { cn } from '../utils/cn';
import { formatLongDate, formatRelative } from '../utils/format';

type Filter = 'todos' | TramiteStatus;
type Sort = 'recientes' | 'antiguos' | 'mayor' | 'menor' | 'nombre';

const SORTS: { value: Sort; label: string }[] = [
  { value: 'recientes', label: 'Más recientes' },
  { value: 'antiguos', label: 'Más antiguos' },
  { value: 'mayor', label: 'Mayor progreso' },
  { value: 'menor', label: 'Menor progreso' },
  { value: 'nombre', label: 'Nombre (A-Z)' },
];

function StatCard({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: number }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 rounded-3xl border border-line bg-surface p-4 text-center shadow-card">
      <span className="icon-tile h-14 w-14" aria-hidden>
        <Icon className="h-8 w-8" strokeWidth={1.9} />
      </span>
      <p className="mt-1 text-lg font-bold leading-tight">{label}</p>
      <p className="text-[2.6rem] font-extrabold leading-none text-accent">{value}</p>
    </div>
  );
}

export function TramiteRow({ t }: { t: Tramite }) {
  const Icon = TRAMITE_ICONS[t.icon];
  const pct = progressOf(t.completedSteps, t.steps.length);
  const currentIdx = Math.min(t.completedSteps, t.steps.length - 1);
  const done = t.status === 'completado';

  return (
    <article
      aria-labelledby={`tr-${t.id}`}
      className="grid gap-5 rounded-4xl border border-line bg-surface p-5 shadow-card transition-shadow hover:shadow-lg md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,1.3fr)_minmax(0,0.95fr)_minmax(0,1fr)_auto] xl:items-center"
    >
      <div className="flex items-start gap-4">
        <span className="icon-tile h-[5.5rem] w-[5.5rem] rounded-3xl" aria-hidden>
          <Icon className="h-11 w-11" strokeWidth={1.7} />
        </span>
        <div className="min-w-0">
          <h3 id={`tr-${t.id}`} className="text-[1.35rem] font-extrabold leading-tight">
            {t.shortName}
          </h3>
          <p className="mt-1 text-ink/80">{t.description}</p>
          <StatusBadge status={t.status} className="mt-2" />
        </div>
      </div>

      <div className="xl:border-l xl:border-line xl:pl-6">
        <p className="mb-2 text-lg font-semibold">
          Progreso: <span className="text-xl font-extrabold text-accent">{pct}%</span>
        </p>
        <ProgressBar value={pct} label={`Progreso de ${t.name}`} tone={done ? 'success' : 'primary'} />
        <p className="mt-1.5 text-sm text-muted">
          {t.completedSteps} de {t.steps.length} pasos confirmados
        </p>
      </div>

      <dl className="space-y-3 xl:border-l xl:border-line xl:pl-6">
        <div className="flex items-start gap-3">
          <ClipboardList className="mt-0.5 h-6 w-6 shrink-0 text-ink/70" aria-hidden />
          <div>
            <dt className="text-sm text-muted">{done ? 'Estado:' : 'Paso actual:'}</dt>
            <dd className="text-lg font-bold text-accent">{done ? 'Todos los pasos realizados' : `${currentIdx + 1}. ${t.steps[currentIdx].title}`}</dd>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <CalendarDays className="mt-0.5 h-6 w-6 shrink-0 text-ink/70" aria-hidden />
          <div>
            <dt className="text-sm text-muted">{t.status === 'pendiente' && t.deadline ? 'Fecha límite (ejemplo):' : 'Última actualización:'}</dt>
            <dd className="text-lg">{t.status === 'pendiente' && t.deadline ? formatLongDate(t.deadline) : formatRelative(t.updatedAt)}</dd>
          </div>
        </div>
      </dl>

      <div className="flex flex-col gap-2.5 sm:flex-row md:col-span-2 xl:col-span-1 xl:w-56 xl:flex-col">
        <ButtonLink
          to={`/tramites/${t.id}/continuar`}
          iconRight={done ? RotateCcw : ArrowRight}
          className="flex-1"
          aria-label={`${done ? 'Repasar' : 'Continuar'} ${t.name}`}
        >
          {done ? 'Repasar' : 'Continuar'}
        </ButtonLink>
        <ButtonLink to={`/tramites/${t.id}`} variant="secondary" icon={Eye} className="flex-1" aria-label={`Ver detalles de ${t.name}`}>
          Ver detalles
        </ButtonLink>
      </div>
    </article>
  );
}

export function TramitesPage() {
  useDocumentTitle('Mis trámites');
  const { tramites, usingDemoData, startTramite } = useAppData();
  const { status } = useBackend();
  const { notify } = useToast();
  const [catalog, setCatalog] = useState<TramiteTemplate[]>([]);
  const [selected, setSelected] = useState('');
  const [creating, setCreating] = useState(false);
  const [catalogError, setCatalogError] = useState(false);
  const [reload, setReload] = useState(0);
  const creatingRef = useRef(false);
  useEffect(() => {
    if (status !== 'online') return;
    let active = true;
    setCatalogError(false);
    void fetchTramiteCatalog().then((items) => {
      if (active) {
        setCatalog(items);
        setSelected((previous) => items.some((item) => item.id === previous) ? previous : (items[0]?.id ?? ''));
      }
    }).catch(() => { if (active) setCatalogError(true); });
    return () => { active = false; };
  }, [status, reload]);
  const [params, setParams] = useSearchParams();
  const filter = (params.get('estado') as Filter) || 'todos';
  const [sort, setSort] = useState<Sort>('recientes');

  const create = async () => {
    if (!selected || creatingRef.current || status !== 'online') return;
    creatingRef.current = true;
    setCreating(true);
    try {
      await startTramite(selected);
      setParams({});
      notify('success', 'Trámite creado', 'Pulsa Continuar para empezar la guía.');
    } catch {
      notify('error', 'No pudimos crear el trámite', 'Inténtalo nuevamente.');
    } finally {
      creatingRef.current = false;
      setCreating(false);
    }
  };

  const counts = useMemo(
    () => ({
      todos: tramites.length,
      en_progreso: tramites.filter((t) => t.status === 'en_progreso').length,
      pendiente: tramites.filter((t) => t.status === 'pendiente').length,
      completado: tramites.filter((t) => t.status === 'completado').length,
    }),
    [tramites],
  );

  const list = useMemo(() => {
    const filtered = filter === 'todos' ? tramites : tramites.filter((t) => t.status === filter);
    const p = (t: Tramite) => t.completedSteps / t.steps.length;
    return [...filtered].sort((a, b) => {
      switch (sort) {
        case 'antiguos':
          return a.updatedAt.localeCompare(b.updatedAt);
        case 'mayor':
          return p(b) - p(a);
        case 'menor':
          return p(a) - p(b);
        case 'nombre':
          return a.name.localeCompare(b.name, 'es');
        default:
          return b.updatedAt.localeCompare(a.updatedAt);
      }
    });
  }, [tramites, filter, sort]);

  const FILTERS: { id: Filter; label: string; icon: LucideIcon }[] = [
    { id: 'todos', label: 'Todos', icon: Layers },
    { id: 'en_progreso', label: 'En progreso', icon: Hourglass },
    { id: 'pendiente', label: 'Pendientes', icon: CalendarDays },
    { id: 'completado', label: 'Completados', icon: CircleCheck },
  ];

  return (
    <div className="space-y-6">
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <HeroBanner
          size="sm"
          badge={{ icon: Sparkles, label: 'Mis trámites' }}
          title="Mis trámites"
          description="Gestiona tus trámites de forma guiada, accesible y sin complicaciones."
        />
        <div className="grid grid-cols-3 gap-3 sm:gap-4" role="group" aria-label="Resumen de trámites">
          <StatCard icon={Hourglass} label="En progreso" value={counts.en_progreso} />
          <StatCard icon={CircleCheck} label="Completados" value={counts.completado} />
          <StatCard icon={CalendarDays} label="Pendientes" value={counts.pendiente} />
        </div>
      </div>

      <section className="space-y-3 rounded-3xl border border-line bg-surface p-5 shadow-card" aria-labelledby="new-tramite">
        <h2 id="new-tramite" className="text-xl font-extrabold">Nuevo trámite</h2>
        <p className="text-muted">Elige una guía de orientación. IncluIA no realiza el trámite por ti; confirma los requisitos en el portal oficial.</p>
        {status === 'online' ? (
          catalogError ? <Button variant="secondary" onClick={() => setReload((v) => v + 1)}>Volver a cargar catálogo</Button> : (
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <Select label="Tipo de trámite" value={selected} onChange={(e) => setSelected(e.target.value)}
                options={catalog.length ? catalog.map((item) => ({ value: item.id, label: item.name })) : [{ value: '', label: 'Cargando catálogo…' }]}
                disabled={!catalog.length || creating} wrapperClassName="flex-1" />
              <Button icon={ClipboardList} loading={creating} disabled={!selected} onClick={create}>Crear trámite</Button>
            </div>
          )
        ) : <p role="status">Conecta el servidor para crear trámites reales.</p>}
      </section>

      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="radiogroup" aria-label="Filtrar por estado" className="flex flex-wrap gap-2 rounded-3xl border border-line bg-surface p-1.5 shadow-soft">
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setParams(f.id === 'todos' ? {} : { estado: f.id })}
                className={cn(
                  'inline-flex min-h-[48px] items-center gap-2 rounded-2xl px-4 text-base font-semibold transition-colors',
                  active ? 'bg-grad-primary text-primary-fg shadow-button' : 'text-ink hover:bg-lavender-light',
                )}
              >
                <f.icon className="h-5 w-5" aria-hidden />
                {f.label} ({counts[f.id]})
              </button>
            );
          })}
        </div>
        <Select
          inline
          label="Ordenar por:"
          value={sort}
          onChange={(e) => setSort(e.target.value as Sort)}
          options={SORTS}
          wrapperClassName="lg:w-[340px]"
        />
      </div>

      {usingDemoData && (
        <DemoNotice>Estos trámites son ejemplos ficticios. Los requisitos, pasos y fechas sirven para probar la plataforma y no son información oficial.</DemoNotice>
      )}

      <p className="sr-only" role="status" aria-live="polite">
        Mostrando {list.length} trámite(s).
      </p>

      {list.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No hay trámites con este estado">
          Selecciona un tipo de trámite arriba y pulsa Crear trámite, o prueba otro filtro.
        </EmptyState>
      ) : (
        <div className="space-y-4">
          {list.map((t) => (
            <TramiteRow key={t.id} t={t} />
          ))}
        </div>
      )}
    </div>
  );
}
