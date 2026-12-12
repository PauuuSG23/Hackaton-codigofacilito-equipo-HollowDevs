import { useId } from 'react';
import { Link } from 'react-router-dom';
import illustration from '../../assets/adultos-mayores.jpg';
import { cn } from '../../utils/cn';

/** Isotipo de IncluIA: estrella de cuatro puntas con destello. */
export function LogoMark({ className }: { className?: string }) {
  // id único: si el degradado se define en un SVG oculto, los demás no lo encuentran
  const gid = `logo-grad-${useId().replace(/:/g, '')}`;
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden fill="none">
      <defs>
        <linearGradient id={gid} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop stopColor="rgb(var(--secondary))" />
          <stop offset="1" stopColor="rgb(var(--primary-strong))" />
        </linearGradient>
      </defs>
      <path
        d="M19 6c1.1 6.9 4.1 9.9 11 11-6.9 1.1-9.9 4.1-11 11-1.1-6.9-4.1-9.9-11-11 6.9-1.1 9.9-4.1 11-11Z"
        stroke={`url(#${gid})`}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M31.5 4.5c.4 2.3 1.3 3.2 3.6 3.6-2.3.4-3.2 1.3-3.6 3.6-.4-2.3-1.3-3.2-3.6-3.6 2.3-.4 3.2-1.3 3.6-3.6Z" fill={`url(#${gid})`} />
      <circle cx="7" cy="31" r="2" fill="rgb(var(--soft))" />
      <circle cx="31" cy="31.5" r="1.6" fill="rgb(var(--soft))" />
    </svg>
  );
}

export function Logo({ compact, className }: { compact?: boolean; className?: string }) {
  return (
    <Link to="/" className={cn('group inline-flex flex-col items-center rounded-2xl px-2 py-1', className)} aria-label="IncluIA, ir al inicio">
      <span className="flex items-center gap-1.5">
        <LogoMark className={compact ? 'h-8 w-8' : 'h-10 w-10'} />
        <span className={cn('font-extrabold tracking-tight text-ink', compact ? 'text-2xl' : 'text-[2.1rem] leading-none')}>
          Inclu<span className="bg-gradient-to-r from-secondary to-primary-strong bg-clip-text text-transparent">IA</span>
        </span>
      </span>
      {!compact && <span className="mt-2 text-center text-[1.05rem] leading-snug text-muted">Tu asistente de<br />inclusión digital</span>}
    </Link>
  );
}

export function SeniorsIllustration({ className }: { className?: string }) {
  return (
    <img
      src={illustration}
      alt="Pareja de adultos mayores sonriendo mientras usan un computador portátil"
      className={cn('illus pointer-events-none select-none object-cover object-bottom', className)}
      draggable={false}
    />
  );
}

/** Ondas decorativas de fondo para banners. */
export function Waves({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 800 240" preserveAspectRatio="none" className={cn('pointer-events-none absolute', className)} aria-hidden>
      <path d="M0 240 C 160 200, 300 130, 470 150 S 700 200, 800 110 L800 240Z" fill="var(--wave-1)" />
      <path d="M180 240 C 330 150, 520 120, 640 150 S 760 150, 800 90 L800 240Z" fill="var(--wave-2)" />
    </svg>
  );
}

export function PoweredBy({ className }: { className?: string }) {
  return (
    <p className={cn('flex items-center justify-center gap-3 py-5 text-sm text-muted', className)}>
      <span className="text-lg font-extrabold lowercase tracking-tight text-ink" aria-label="AWS">
        aws
      </span>
      <span className="h-5 w-px bg-line-strong" aria-hidden />
      <span>Powered by Amazon Bedrock · Nova 2 Lite</span>
    </p>
  );
}

/** Icono de contraste: círculo con la mitad rellena (como en el diseño). */
export function ContrastIcon({ className, strokeWidth = 2 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={strokeWidth} aria-hidden>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3a9 9 0 0 0 0 18Z" fill="currentColor" stroke="none" />
    </svg>
  );
}
