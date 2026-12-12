import { Square, Volume2 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';
import { useSpeech } from '../../hooks/useSpeech';
import { cn } from '../../utils/cn';
import { Button, type ButtonSize, type ButtonVariant } from './Button';

interface SpeakButtonProps {
  text: string;
  speechKey: string;
  label?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconOnly?: boolean;
  className?: string;
}

/** Botón «Escuchar» que alterna entre leer y detener la lectura. */
export function SpeakButton({ text, speechKey, label = 'Escuchar', variant = 'secondary', size = 'md', iconOnly, className }: SpeakButtonProps) {
  const { toggle, isActive, supported } = useSpeech();
  const { notify } = useToast();
  const active = isActive(speechKey);

  const onClick = () => {
    if (!supported) {
      notify('warning', 'Tu navegador no puede leer en voz alta', 'Prueba con Chrome, Edge o Safari actualizados.');
      return;
    }
    toggle(text, speechKey);
  };

  if (iconOnly) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={active}
        aria-label={active ? 'Detener lectura' : `${label} en voz alta`}
        title={active ? 'Detener lectura' : label}
        className={cn(
          'grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors',
          active ? 'bg-grad-primary text-primary-fg' : 'text-accent hover:bg-lavender',
          className,
        )}
      >
        {active ? <Square className="h-4 w-4" aria-hidden /> : <Volume2 className="h-5 w-5" aria-hidden />}
      </button>
    );
  }

  return (
    <Button variant={active ? 'primary' : variant} size={size} icon={active ? Square : Volume2} onClick={onClick} aria-pressed={active} className={className}>
      {active ? 'Detener' : label}
    </Button>
  );
}
