import { EyeOff, Info, Sparkles, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export function IconTile({ icon: Icon, size = 'md', solid, className }: { icon: LucideIcon; size?: 'sm' | 'md' | 'lg' | 'xl'; solid?: boolean; className?: string }) {
  return (
    <span
      className={cn(
        'icon-tile',
        size === 'sm' && 'h-11 w-11 rounded-xl',
        size === 'md' && 'h-14 w-14',
        size === 'lg' && 'h-[4.5rem] w-[4.5rem]',
        size === 'xl' && 'h-[5.5rem] w-[5.5rem] rounded-3xl',
        solid && 'bg-grad-primary text-primary-fg shadow-button',
        className,
      )}
      aria-hidden
    >
      <Icon className={cn(size === 'sm' ? 'h-5 w-5' : size === 'md' ? 'h-7 w-7' : size === 'lg' ? 'h-9 w-9' : 'h-11 w-11')} strokeWidth={1.9} />
    </span>
  );
}

export function SectionTitle({ icon: Icon, children, action, as: As = 'h2', className }: { icon?: LucideIcon; children: ReactNode; action?: ReactNode; as?: 'h2' | 'h3'; className?: string }) {
  return (
    <div className={cn('flex items-center justify-between gap-3', className)}>
      <As className="flex items-center gap-2.5 text-xl font-bold text-ink">
        {Icon && <Icon className="h-6 w-6 shrink-0 text-accent" aria-hidden />}
        {children}
      </As>
      {action}
    </div>
  );
}

export function DemoNotice({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div role="note" className={cn('flex items-start gap-3 rounded-2xl border border-warning/30 bg-warning-bg px-4 py-3 text-sm text-ink', className)}>
      <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-warning" aria-hidden />
      <div>
        <strong className="font-bold text-warning">Modo demostración. </strong>
        {children}
      </div>
    </div>
  );
}

export function PrivacyNotice({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    <div role="note" className={cn('flex items-start gap-3 rounded-2xl border border-line bg-lavender-light px-4 py-3 text-sm text-ink', className)}>
      <EyeOff className="mt-0.5 h-5 w-5 shrink-0 text-accent" aria-hidden />
      <p>
        {children ?? (
          <>
            <strong>Protege tu información.</strong> Antes de compartir una captura, tapa o recorta contraseñas, números de documento,
            datos médicos o bancarios.
          </>
        )}
      </p>
    </div>
  );
}

export function InfoNote({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('flex items-start gap-2 text-sm text-muted', className)}>
      <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}

export function EmptyState({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-3xl border border-dashed border-line-strong bg-surface-muted px-6 py-10 text-center">
      <IconTile icon={Icon} size="lg" />
      <h3 className="text-lg font-bold">{title}</h3>
      {children && <p className="max-w-md text-muted">{children}</p>}
      {action}
    </div>
  );
}
