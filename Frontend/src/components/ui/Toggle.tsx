import { cn } from '../../utils/cn';

interface ToggleProps {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  /** Si es true, la etiqueta solo la leen los lectores de pantalla */
  hideLabel?: boolean;
  description?: string;
  className?: string;
  id?: string;
}

/** Interruptor accesible (role="switch") con estado visible por forma y texto, no solo por color. */
export function Toggle({ checked, onChange, label, hideLabel = true, className, id }: ToggleProps) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn('group inline-flex min-h-[44px] min-w-[44px] items-center gap-2', className)}
    >
      {!hideLabel && <span className="text-sm font-medium text-ink">{label}</span>}
      {hideLabel && <span className="sr-only">{label}</span>}
      <span
        aria-hidden
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 transition-colors duration-200',
          checked ? 'border-transparent bg-grad-primary' : 'border-line-strong bg-lavender',
        )}
      >
        <span
          className={cn(
            'absolute h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-200',
            checked ? 'translate-x-[22px]' : 'translate-x-[2px]',
          )}
        />
      </span>
      <span className="sr-only">{checked ? 'activado' : 'desactivado'}</span>
    </button>
  );
}
