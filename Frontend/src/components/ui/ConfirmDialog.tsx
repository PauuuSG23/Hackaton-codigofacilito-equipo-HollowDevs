import { AlertTriangle, HelpCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Confirmación explícita antes de acciones importantes o irreversibles. */
export function ConfirmDialog({ open, title, message, confirmLabel, cancelLabel = 'Cancelar', danger, onConfirm, onCancel }: ConfirmDialogProps) {
  return (
    <Modal
      open={open}
      onClose={onCancel}
      title={title}
      size="sm"
      icon={
        <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${danger ? 'bg-danger-bg text-danger' : 'bg-lavender text-accent'}`}>
          {danger ? <AlertTriangle className="h-6 w-6" aria-hidden /> : <HelpCircle className="h-6 w-6" aria-hidden />}
        </span>
      }
      footer={
        <>
          <Button variant="secondary" onClick={onCancel} data-autofocus>
            {cancelLabel}
          </Button>
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-lg leading-relaxed text-ink">{message}</div>
    </Modal>
  );
}
