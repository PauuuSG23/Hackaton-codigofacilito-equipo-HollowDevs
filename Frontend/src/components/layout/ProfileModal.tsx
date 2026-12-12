import { Database, RefreshCw, RotateCcw, Settings2, ShieldCheck, Trash2, UserRound } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAccessibility } from '../../contexts/AccessibilityContext';
import { useAppData } from '../../contexts/AppDataContext';
import { useBackend } from '../../contexts/BackendContext';
import { useToast } from '../../contexts/ToastContext';
import { formatDateTime } from '../../utils/format';
import { Button, ConfirmDialog, Modal } from '../ui';

type Pending = null | 'history' | 'prefs' | 'all' | 'demo';

const CONFIRM: Record<Exclude<Pending, null>, { title: string; message: string; label: string }> = {
  history: {
    title: '¿Borrar el historial?',
    message: 'Se eliminarán tus conversaciones, análisis y lecturas guardados en este dispositivo. Tus trámites se conservan.',
    label: 'Sí, borrar historial',
  },
  prefs: {
    title: '¿Restablecer las preferencias?',
    message: 'El tamaño de letra, el contraste, el modo oscuro y la voz volverán a sus valores iniciales.',
    label: 'Sí, restablecer',
  },
  all: {
    title: '¿Borrar todos los datos locales?',
    message: 'Se eliminarán el historial, el progreso de los trámites y tus preferencias de este navegador. Esta acción no se puede deshacer.',
    label: 'Sí, borrar todo',
  },
  demo: {
    title: '¿Restaurar los datos de demostración?',
    message: 'Se reemplazarán tus datos actuales por los ejemplos iniciales de la demostración.',
    label: 'Sí, restaurar',
  },
};

export function ProfileModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { status, apiUrl, model, lastChecked, recheck } = useBackend();
  const { reset } = useAccessibility();
  const data = useAppData();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [pending, setPending] = useState<Pending>(null);
  const [checking, setChecking] = useState(false);

  const run = () => {
    if (pending === 'history') data.clearHistory();
    if (pending === 'prefs') reset();
    if (pending === 'all') {
      data.clearAllData();
      reset();
    }
    if (pending === 'demo') data.restoreDemoData();
    notify('success', pending === 'demo' ? 'Datos de demostración restaurados' : 'Listo, los datos se borraron');
    setPending(null);
  };

  const statusText =
    status === 'online'
      ? `Conectado al servidor de IA${model ? ` (${model})` : ''}.`
      : status === 'offline'
        ? 'No se pudo conectar con el servidor. La app funciona en modo demostración.'
        : status === 'checking'
          ? 'Comprobando conexión…'
          : 'Sin servidor configurado (VITE_API_URL vacío). La app funciona en modo demostración.';

  return (
    <>
      <Modal
        open={open && !pending}
        onClose={onClose}
        title="Mi perfil"
        description="Perfil de demostración. IncluIA no te pide contraseñas ni datos personales."
        icon={
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-lavender text-accent">
            <UserRound className="h-7 w-7" aria-hidden />
          </span>
        }
      >
        <div className="space-y-6">
          <section aria-labelledby="perfil-servicio" className="rounded-2xl border border-line p-4">
            <h3 id="perfil-servicio" className="flex items-center gap-2 font-bold">
              <Database className="h-5 w-5 text-accent" aria-hidden /> Servicio de inteligencia artificial
            </h3>
            <p className="mt-2 text-ink" role="status">
              {statusText}
            </p>
            {apiUrl && <p className="mt-1 break-all text-sm text-muted">Servidor: {apiUrl}</p>}
            {lastChecked && <p className="text-sm text-muted">Última comprobación: {formatDateTime(lastChecked)}</p>}
            <Button
              className="mt-3"
              size="sm"
              variant="secondary"
              icon={RefreshCw}
              loading={checking}
              loadingText="Comprobando…"
              onClick={async () => {
                setChecking(true);
                await recheck();
                setChecking(false);
              }}
            >
              Comprobar conexión
            </Button>
          </section>

          <section aria-labelledby="perfil-privacidad">
            <h3 id="perfil-privacidad" className="flex items-center gap-2 font-bold">
              <ShieldCheck className="h-5 w-5 text-accent" aria-hidden /> Privacidad y datos
            </h3>
            <p className="mt-1 text-sm text-muted">
              Tu historial y tus preferencias se guardan solo en este navegador (LocalStorage). Puedes borrarlos cuando quieras.
            </p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              <Button variant="secondary" icon={Trash2} onClick={() => setPending('history')}>
                Borrar historial
              </Button>
              <Button variant="secondary" icon={RotateCcw} onClick={() => setPending('prefs')}>
                Restablecer preferencias
              </Button>
              <Button variant="secondary" icon={RefreshCw} onClick={() => setPending('demo')}>
                Restaurar demostración
              </Button>
              <Button variant="danger-outline" icon={Trash2} onClick={() => setPending('all')}>
                Borrar todos mis datos
              </Button>
            </div>
          </section>

          <Button
            variant="soft"
            fullWidth
            icon={Settings2}
            onClick={() => {
              onClose();
              navigate('/accesibilidad');
            }}
          >
            Opciones de accesibilidad
          </Button>
        </div>
      </Modal>

      {pending && (
        <ConfirmDialog
          open
          danger={pending !== 'demo'}
          title={CONFIRM[pending].title}
          message={CONFIRM[pending].message}
          confirmLabel={CONFIRM[pending].label}
          onConfirm={run}
          onCancel={() => setPending(null)}
        />
      )}
    </>
  );
}
