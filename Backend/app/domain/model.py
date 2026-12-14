from dataclasses import dataclass, field
from datetime import datetime, timezone
from uuid import uuid4
from typing import Any


def now() -> str:
    return datetime.now(timezone.utc).isoformat()


class AppError(Exception):
    def __init__(self, code: str, message: str, status: int = 400):
        super().__init__(message)
        self.code, self.message, self.status = code, message, status


@dataclass
class Record:
    owner: str
    kind: str
    data: dict[str, Any]
    id: str = field(default_factory=lambda: str(uuid4()))
    created_at: str = field(default_factory=now)
    updated_at: str = field(default_factory=now)
    version: int = 1

    def public(self) -> dict[str, Any]:
        return {**self.data, 'id': self.id, 'created_at': self.created_at,
                'updated_at': self.updated_at, 'version': self.version}


def progress(steps: list[dict[str, Any]]) -> int:
    return round(100 * sum(s['status'] == 'completed' for s in steps) / len(steps)) if steps else 0


def procedure_transition(record: Record, action: str, step_id: str | None = None) -> bool:
    d = record.data
    steps = d['steps']
    if action == 'complete_step':
        step = next((s for s in steps if s['id'] == step_id), None)
        if step is None:
            raise AppError('STEP_NOT_FOUND', 'No se encontró el paso.', 404)
        if step['status'] == 'completed':
            return False
    if d['status'] in ('cancelled', 'completed'):
        if (action == 'finish' and d['status'] == 'completed') or (action == 'cancel' and d['status'] == 'cancelled'):
            return False
        raise AppError('INVALID_STATE', 'El trámite ya está cerrado.', 409)
    current = next((s for s in steps if s['status'] != 'completed'), None)
    if action == 'continue':
        if d['status'] == 'in_progress':
            return False
        d['status'] = 'in_progress'
        if current:
            current['status'] = 'in_progress'
    elif action == 'complete_step':
        if d['status'] != 'in_progress' or current is None or current['id'] != step_id:
            raise AppError('INVALID_STEP', 'Confirma el paso actual después de iniciar el trámite.', 409)
        current['status'] = 'completed'
        current['confirmed_at'] = now()
        next_step = next((s for s in steps if s['status'] != 'completed'), None)
        if next_step:
            next_step['status'] = 'in_progress'
    elif action == 'finish':
        if not steps or current or d['status'] != 'in_progress':
            raise AppError('PENDING_STEPS', 'Debes completar todos los pasos antes de finalizar.', 409)
        d['status'] = 'completed'
    elif action == 'cancel':
        d['status'] = 'cancelled'
    else:
        raise AppError('INVALID_ACTION', 'Acción no admitida.')
    d['progress'] = progress(steps)
    d['current_step'] = next((s['id'] for s in steps if s['status'] != 'completed'), None)
    return True
