import { Clock3, House, Image, MessageCircle, Moon, SquareCheckBig, Type, Volume2, X, type LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAccessibility } from '../../contexts/AccessibilityContext';
import { cn } from '../../utils/cn';
import { ContrastIcon, Logo } from '../ui/Brand';

export const NAV_ITEMS: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
  { to: '/', label: 'Inicio', icon: House, end: true },
  { to: '/asistente', label: 'Asistente', icon: MessageCircle },
  { to: '/analizar', label: 'Analizar pantalla', icon: Image },
  { to: '/tramites', label: 'Mis trámites', icon: SquareCheckBig },
  { to: '/historial', label: 'Historial', icon: Clock3 },
];

const itemBase =
  'group flex min-h-[54px] w-full items-center gap-4 rounded-2xl px-5 text-left text-[1.12rem] font-medium leading-snug transition-all duration-150';
const itemIdle = 'text-ink hover:bg-surface/80 hover:shadow-soft';
const itemActive = 'bg-grad-primary font-semibold text-primary-fg shadow-button';

function SwitchRow({ icon: Icon, label, checked, onChange }: { icon: LucideIcon | typeof ContrastIcon; label: string; checked: boolean; onChange: () => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={onChange} className={cn(itemBase, itemIdle, 'justify-between pr-3')}>
      <span className="flex items-center gap-4">
        <Icon className="h-6 w-6 shrink-0 text-ink/80" strokeWidth={1.8} aria-hidden />
        {label}
      </span>
      <span
        aria-hidden
        className={cn(
          'relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border-2 transition-colors',
          checked ? 'border-transparent bg-grad-primary' : 'border-line-strong bg-lavender',
        )}
      >
        <span className={cn('absolute h-5 w-5 rounded-full bg-white shadow transition-transform', checked ? 'translate-x-[22px]' : 'translate-x-[2px]')} />
      </span>
    </button>
  );
}

export function Sidebar({ onNavigate, onClose, mobile }: { onNavigate?: () => void; onClose?: () => void; mobile?: boolean }) {
  const { settings, toggle } = useAccessibility();
  const pct = Math.round(settings.fontScale * 100);

  return (
    <div className="relative flex h-full flex-col overflow-hidden bg-grad-sidebar">
      {/* onda decorativa inferior */}
      <svg viewBox="0 0 300 120" preserveAspectRatio="none" className="pointer-events-none absolute bottom-0 left-0 h-28 w-full" aria-hidden>
        <path d="M0 60 C 80 10, 170 110, 300 50 L300 120 L0 120Z" fill="var(--wave-1)" />
      </svg>

      <div className="relative flex items-start justify-center px-4 pb-6 pt-8">
        <Logo />
        {mobile && (
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-xl text-ink hover:bg-surface"
            aria-label="Cerrar menú"
          >
            <X className="h-6 w-6" aria-hidden />
          </button>
        )}
      </div>

      <nav aria-label="Navegación principal" className="relative px-4">
        <ul className="space-y-1.5">
          {NAV_ITEMS.map((item) => (
            <li key={item.to}>
              <NavLink to={item.to} end={item.end} onClick={onNavigate} className={({ isActive }) => cn(itemBase, isActive ? itemActive : itemIdle)}>
                {({ isActive }) => (
                  <>
                    <item.icon className={cn('h-6 w-6 shrink-0', isActive ? 'text-primary-fg' : 'text-ink/80')} strokeWidth={1.8} aria-hidden />
                    {item.label}
                    {isActive && <span className="sr-only">(página actual)</span>}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="relative mx-5 my-5 h-px bg-line-strong" aria-hidden />

      <section aria-labelledby="a11y-heading" className="relative flex-1 overflow-y-auto px-4 pb-24">
        <h2 id="a11y-heading" className="mb-2 px-5 text-lg font-bold text-accent">
          Accesibilidad
        </h2>
        <ul className="space-y-1">
          <li>
            <NavLink
              to="/accesibilidad"
              onClick={onNavigate}
              className={({ isActive }) => cn(itemBase, isActive ? itemActive : itemIdle)}
              aria-label={`Tamaño de letra y opciones de accesibilidad (actual ${pct}%)`}
            >
              {({ isActive }) => (
                <>
                  <Type className={cn('h-6 w-6 shrink-0', isActive ? 'text-primary-fg' : 'text-ink/80')} strokeWidth={1.8} aria-hidden />
                  Tamaño de letra
                </>
              )}
            </NavLink>
          </li>
          <li>
            <SwitchRow icon={ContrastIcon} label="Alto contraste" checked={settings.highContrast} onChange={() => toggle('highContrast')} />
          </li>
          <li>
            <SwitchRow icon={Moon} label="Modo oscuro" checked={settings.darkMode} onChange={() => toggle('darkMode')} />
          </li>
          <li>
            <SwitchRow icon={Volume2} label="Lectura por voz" checked={settings.voiceReading} onChange={() => toggle('voiceReading')} />
          </li>
        </ul>
      </section>
    </div>
  );
}
