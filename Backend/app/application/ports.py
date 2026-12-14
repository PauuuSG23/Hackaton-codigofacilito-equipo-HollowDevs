from __future__ import annotations
from dataclasses import dataclass, field
from typing import Any, Protocol
from app.domain.model import Record


@dataclass(frozen=True)
class Message:
    role: str
    text: str
    image: bytes | None = None


@dataclass(frozen=True)
class AIRequest:
    system: str
    messages: list[Message]
    schema: dict[str, Any] | None = None
    purpose: str = 'text'


@dataclass(frozen=True)
class AIResponse:
    text: str
    provider: str
    model: str
    latency_ms: int
    usage: dict[str, int] = field(default_factory=dict)


class TextGenerationPort(Protocol):
    def generate(self, request: AIRequest) -> AIResponse: ...


class VisionAnalysisPort(TextGenerationPort, Protocol):
    pass


class StructuredGenerationPort(TextGenerationPort, Protocol):
    pass


class ProviderHealthPort(Protocol):
    def ready(self) -> bool: ...


class Repository(Protocol):
    def get(self, owner: str, kind: str, id: str) -> Record | None: ...
    def list(self, owner: str, kind: str) -> list[Record]: ...
    def commit(self, records: list[Record], expected: list[int | None], deletes: list[Record] | None = None) -> None: ...
    def ready(self) -> bool: ...
