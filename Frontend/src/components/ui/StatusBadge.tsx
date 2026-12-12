import { CheckCircle2, Clock3, Hourglass, LoaderCircle, Sparkles } from 'lucide-react';
import type { ActivityStatus, TramiteStatus } from '../../types';
import { cn } from '../../utils/cn';

type AnyStatus = ActivityStatus | TramiteStatus;

const MAP: Record<AnyStatus, { label: string; icon: typeof Clock3; cls: string }> = {
  completado: { label: 'Completado', icon: CheckCircle2, cls: 'bg-success-bg text-success' },
  completada: { label: 'Completada', icon: CheckCircle2, cls: 'bg-success-bg text-success' },
  en_progreso: { label: 'En progreso', icon: LoaderCircle, cls: 'bg-lavender text-accent' },
  en_seguimiento: { label: 'En seguimiento', icon: LoaderCircle, cls: 'bg-lavender text-accent' },
  pendiente: { label: 'Pendiente', icon: Hourglass, cls: 'bg-warning-bg text-warning' },
};

/** Estado con icono + texto (no depende solo del color). */
export function StatusBadge({ status, className, iconless }: { status: AnyStatus; className?: string; iconless?: boolean }) {
  const s = MAP[status];
  return (
    <span className={cn('chip whitespace-nowrap', s.cls, className)}>
      {!iconless && <s.icon className="h-4 w-4" aria-hidden />}
      {s.label}
    </span>
  );
}

export const statusLabel = (s: AnyStatus) => MAP[s].label;

export function DemoBadge({ className, label = 'Demostración' }: { className?: string; label?: string }) {
  return (
    <span className={cn('chip border border-warning/30 bg-warning-bg text-warning', className)}>
      <Sparkles className="h-3.5 w-3.5" aria-hidden />
      {label}
    </span>
  );
}
