import { ChevronDown, type LucideIcon } from 'lucide-react';
import { useId, type SelectHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  hideLabel?: boolean;
  icon?: LucideIcon;
  options: { value: string; label: string }[];
  wrapperClassName?: string;
  inline?: boolean;
}

export function Select({ label, hideLabel, icon: Icon, options, wrapperClassName, inline, className, ...rest }: SelectProps) {
  const id = useId();
  return (
    <div className={cn(inline ? 'flex items-center gap-3' : 'flex flex-col', wrapperClassName)}>
      <label htmlFor={id} className={cn(hideLabel ? 'sr-only' : inline ? 'shrink-0 text-base font-medium text-ink' : 'label')}>
        {label}
      </label>
      <div className="relative w-full">
        {Icon && <Icon className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" aria-hidden />}
        <select id={id} className={cn('field cursor-pointer appearance-none pr-11', Icon && 'pl-12', className)} {...rest}>
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-accent" aria-hidden />
      </div>
    </div>
  );
}
