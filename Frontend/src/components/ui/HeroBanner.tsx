import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { SeniorsIllustration, Waves } from './Brand';

interface HeroBannerProps {
  badge?: { icon: LucideIcon; label: string };
  title: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  titleIcon?: LucideIcon;
  /** Tamaño del banner: 'lg' (inicio), 'md' (secciones), 'sm' (compacto) */
  size?: 'lg' | 'md' | 'sm';
  illustration?: boolean;
  className?: string;
  headingLevel?: 1 | 2;
}

export function HeroBanner({ badge, title, description, children, titleIcon: TitleIcon, size = 'md', illustration = true, className, headingLevel = 1 }: HeroBannerProps) {
  const H = headingLevel === 1 ? 'h1' : 'h2';
  return (
    <section
      className={cn(
        'relative isolate overflow-hidden rounded-4xl border border-line bg-grad-hero shadow-card',
        size === 'lg' && 'min-h-[300px] lg:min-h-[322px]',
        size === 'md' && 'min-h-[200px] lg:min-h-[216px]',
        size === 'sm' && 'min-h-[180px]',
        className,
      )}
    >
      <Waves className="bottom-0 right-0 h-[70%] w-[78%] opacity-90" />
      {illustration && (
        <div
          className={cn(
            'absolute bottom-0 right-0 z-0 hidden sm:block',
            size === 'lg' && 'h-[92%] w-[52%] max-w-[640px]',
            size === 'md' && 'h-[100%] w-[42%] max-w-[520px]',
            size === 'sm' && 'h-[100%] w-[44%] max-w-[420px]',
          )}
        >
          <SeniorsIllustration className="h-full w-full" />
        </div>
      )}
      <div
        className={cn(
          'relative z-10 flex flex-col',
          size === 'lg' ? 'gap-4 p-6 sm:p-9 lg:p-11 sm:max-w-[62%]' : 'gap-3 p-6 sm:p-8 lg:px-10 sm:max-w-[62%]',
        )}
      >
        {badge && (
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-line-strong bg-surface/80 px-4 py-2 text-base font-bold text-accent shadow-soft backdrop-blur">
            <badge.icon className="h-5 w-5" aria-hidden />
            {badge.label}
          </span>
        )}
        <H
          className={cn(
            'flex items-center gap-3 font-extrabold leading-[1.08] tracking-tight',
            size === 'lg' ? 'text-[2.15rem] sm:text-[2.6rem] lg:text-[2.95rem]' : 'text-[1.9rem] sm:text-[2.3rem] lg:text-[2.55rem]',
          )}
        >
          {TitleIcon && <TitleIcon className="h-10 w-10 shrink-0 text-accent" strokeWidth={2} aria-hidden />}
          <span>{title}</span>
        </H>
        {description && <div className="max-w-[640px] text-lg leading-relaxed text-ink/80 sm:text-[1.2rem]">{description}</div>}
        {children}
      </div>
    </section>
  );
}

export const Accent = ({ children }: { children: ReactNode }) => (
  <span className="bg-gradient-to-r from-secondary to-primary-strong bg-clip-text text-transparent [html.hc_&]:bg-none [html.hc_&]:text-accent">{children}</span>
);
