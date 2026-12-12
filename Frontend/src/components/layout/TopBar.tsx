import { Menu, Moon, Square, Sparkles, UserRound, Volume2, Wifi, WifiOff } from 'lucide-react';
import { useState } from 'react';
import { FONT_SCALES, useAccessibility } from '../../contexts/AccessibilityContext';
import { useBackend } from '../../contexts/BackendContext';
import { useSpeech } from '../../hooks/useSpeech';
import { cn } from '../../utils/cn';
import { ContrastIcon, Logo } from '../ui/Brand';
import { ProfileModal } from './ProfileModal';

const pill = 'flex items-center rounded-full border border-line bg-surface p-1 shadow-soft';
const pillBtn =
  'grid h-11 min-w-[44px] place-items-center rounded-full px-2 text-accent transition-colors hover:bg-lavender-light active:bg-lavender disabled:opacity-40 aria-pressed:bg-lavender';

export function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { settings, toggle, increaseFont, decreaseFont, resetFont } = useAccessibility();
  const { status } = useBackend();
  const speech = useSpeech();
  const [profileOpen, setProfileOpen] = useState(false);
  const reading = speech.isActive('screen');

  const readScreen = () => {
    if (reading) return speech.stop();
    const main = document.getElementById('contenido');
    if (main) speech.speak(main.innerText, 'screen');
  };

  return (
    <header className="sticky top-0 z-40 -mx-4 mb-4 flex items-center gap-2 bg-app/85 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:static lg:mx-0 lg:mb-5 lg:bg-transparent lg:px-0 lg:pb-0 lg:pt-5 lg:backdrop-blur-none">
      <button
        type="button"
        onClick={onOpenMenu}
        className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl border border-line bg-surface text-ink shadow-soft lg:hidden"
        aria-label="Abrir menú de navegación"
      >
        <Menu className="h-6 w-6" aria-hidden />
      </button>
      <div className="lg:hidden">
        <Logo compact />
      </div>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        {/* Estado del servicio de IA */}
        <button
          type="button"
          onClick={() => setProfileOpen(true)}
          className={cn(
            'hidden min-h-[44px] items-center gap-2 rounded-full border px-3.5 text-sm font-semibold md:inline-flex',
            status === 'online' ? 'border-success/30 bg-success-bg text-success' : 'border-warning/30 bg-warning-bg text-warning',
          )}
          aria-label={
            status === 'online'
              ? 'Servicio de IA conectado. Ver detalles'
              : 'Modo demostración: el servicio de IA no está conectado. Ver detalles'
          }
        >
          {status === 'online' ? <Wifi className="h-4 w-4" aria-hidden /> : status === 'offline' ? <WifiOff className="h-4 w-4" aria-hidden /> : <Sparkles className="h-4 w-4" aria-hidden />}
          {status === 'online' ? 'IA conectada' : status === 'checking' ? 'Conectando…' : 'Modo demostración'}
        </button>

        {settings.voiceReading && speech.supported && (
          <button
            type="button"
            onClick={readScreen}
            aria-pressed={reading}
            className={cn(
              'hidden min-h-[48px] items-center gap-2 rounded-full border border-line px-4 text-sm font-semibold shadow-soft xl:inline-flex',
              reading ? 'bg-grad-primary text-primary-fg' : 'bg-surface text-ink hover:bg-lavender-light',
            )}
          >
            {reading ? <Square className="h-4 w-4" aria-hidden /> : <Volume2 className="h-5 w-5 text-accent" aria-hidden />}
            {reading ? 'Detener lectura' : 'Leer pantalla'}
          </button>
        )}

        <div className={cn(pill, 'hidden sm:flex')} role="group" aria-label={`Tamaño de letra, actual ${Math.round(settings.fontScale * 100)}%`}>
          <button type="button" className={cn(pillBtn, 'text-base font-semibold')} onClick={decreaseFont} disabled={settings.fontScale <= FONT_SCALES[0]} aria-label="Disminuir tamaño de letra" title="Disminuir letra">
            A−
          </button>
          <button type="button" className={cn(pillBtn, 'text-lg font-bold')} onClick={resetFont} aria-label="Tamaño de letra normal" title="Tamaño normal">
            <span aria-hidden>
              <span className="text-sm">A</span>A
            </span>
          </button>
          <button type="button" className={cn(pillBtn, 'text-lg font-bold')} onClick={increaseFont} disabled={settings.fontScale >= FONT_SCALES[FONT_SCALES.length - 1]} aria-label="Aumentar tamaño de letra" title="Aumentar letra">
            A+
          </button>
        </div>

        <div className={pill} role="group" aria-label="Apariencia">
          <button type="button" className={pillBtn} onClick={() => toggle('highContrast')} aria-pressed={settings.highContrast} aria-label="Alto contraste" title="Alto contraste">
            <ContrastIcon className="h-6 w-6" strokeWidth={2.2} />
          </button>
          <span className="h-6 w-px bg-line-strong" aria-hidden />
          <button type="button" className={pillBtn} onClick={() => toggle('darkMode')} aria-pressed={settings.darkMode} aria-label="Modo oscuro" title="Modo oscuro">
            <Moon className="h-6 w-6" strokeWidth={2} aria-hidden />
          </button>
        </div>

        <button
          type="button"
          onClick={() => setProfileOpen(true)}
          className="grid h-14 w-14 shrink-0 place-items-center rounded-full border border-line bg-lavender text-accent shadow-soft transition-colors hover:bg-lavender/70"
          aria-label="Mi perfil, privacidad y datos"
          aria-haspopup="dialog"
        >
          <UserRound className="h-7 w-7" strokeWidth={2} aria-hidden />
        </button>
      </div>

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} />
    </header>
  );
}
