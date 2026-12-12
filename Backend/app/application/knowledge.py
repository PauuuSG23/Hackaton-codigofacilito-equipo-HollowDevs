import json
from pathlib import Path
from typing import Protocol


class KnowledgePort(Protocol):
    def retrieve(self, text: str) -> list[dict]: ...


class LocalVerifiedKnowledge:
    def __init__(self, path: str | None = None):
        self.path = Path(path or Path(__file__).resolve().parents[2] / 'data' / 'institutional_knowledge.json')
        self.entries = json.loads(self.path.read_text(encoding='utf-8')) if self.path.exists() else []

    def retrieve(self, text: str) -> list[dict]:
        normalized = text.lower()
        found = []
        for entry in self.entries:
            keywords = entry.get('keywords', [])
            if any(word in normalized for word in keywords):
                found.append(entry)
        return found


def format_verified_context(entries: list[dict]) -> str:
    if not entries:
        return ''
    blocks = []
    for entry in entries:
        url = entry.get('official_url')
        reference = f" Referencia oficial: {url}." if url else ''
        exceptions = entry.get('exceptions')
        exception_text = f" Posibles excepciones: {'; '.join(exceptions)}." if exceptions else ''
        blocks.append(
            f"HECHO INSTITUCIONAL VERIFICADO [{entry['institution']} - {entry['topic']}]: "
            f"{entry['verified_information']}{exception_text}{reference}"
        )
    return (
        'Información institucional verificable prioritaria; no la contradigas ni la completes con supuestos:\n'
        + '\n'.join(blocks)
        + '\nSi necesitas otro dato, indícalo como información no verificada y recomienda consultar el canal oficial.'
    )


def has_sena_paid_claim(text: str) -> bool:
    normalized = text.lower()
    sena = 'sena' in normalized
    explicit_payment = any(phrase in normalized for phrase in (
        'puedes pagar la matrícula', 'puede pagar la matrícula',
        'pagar la matrícula', 'pagas matrícula', 'pago de la matrícula',
        'matrícula en efectivo', 'matrícula por transferencia',
        'matricula en efectivo', 'matricula por transferencia'
    ))
    if sena and explicit_payment:
        return True
    has_cost_term = any(word in normalized for word in (
        'matrícula', 'matricula', 'costo', 'pago', 'pagar', 'cobra', 'cuesta'
    ))
    negates_cost = any(word in normalized for word in (
        'no cuesta', 'no cobra', 'no pagar', 'no se debe pagar',
        'gratuita', 'gratuito', 'sin costo', 'sin matrícula', 'sin matricula'
    ))
    claims_payment = has_cost_term and not negates_cost
    return sena and claims_payment
