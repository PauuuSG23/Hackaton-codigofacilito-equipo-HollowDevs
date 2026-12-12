import { useId } from 'react';
import { cn } from '../../utils/cn';

interface ProgressBarProps {
  value: number; // 0-100
  label?: string;
  tone?: 'primary' | 'success' | 'warning';
  size?: 'sm' | 'md';
  className?: string;
}

export function ProgressBar({ value, label = 'Progreso', tone = 'primary', size = 'md', className }: ProgressBarProps) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuetext={`${v} por ciento`}
      className={cn('w-full overflow-hidden rounded-full bg-lavender', size === 'sm' ? 'h-2.5' : 'h-3.5', className)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-700 ease-out',
          tone === 'primary' && 'bg-grad-primary',
          tone === 'success' && 'bg-success',
          tone === 'warning' && 'bg-warning',
        )}
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

export function ProgressRing({ value, size = 96, label = 'Avance' }: { value: number; size?: number; label?: string }) {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const gid = `ring-grad-${useId().replace(/:/g, '')}`;
  const stroke = 9;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label}: ${v}%`}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgb(var(--soft))" />
            <stop offset="100%" stopColor="rgb(var(--primary))" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--lavender))" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gid})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (v / 100) * c}
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className="text-xl font-extrabold leading-none text-ink">{v}%</span>
        <span className="mt-0.5 text-xs text-muted">{label}</span>
      </div>
    </div>
  );
}
