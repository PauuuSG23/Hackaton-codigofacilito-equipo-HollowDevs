from fastapi.testclient import TestClient
import pytest
from app.main import create_app
from app.infrastructure.config import Settings
from app.adapters.inbound import dictation
from app.domain.model import AppError


@pytest.fixture
def client():
    app = create_app(Settings(app_env='test', ai_provider='fake', database_provider='memory', session_secret='a'*40, rate_limit_requests=1000))
    with TestClient(app) as c:
        yield c


def auth(client):
    return {'Authorization': 'Bearer ' + client.post('/api/sessions').json()['access_token']}


def test_requires_auth(client):
    assert client.post('/api/voz/transcribir', files={'audio': ('test.webm', b'x', 'audio/webm')}).status_code == 401


def test_transcription(client, monkeypatch):
    monkeypatch.setattr(dictation, 'transcribe_audio', lambda audio: 'Hola IncluIA' if audio == b'fake audio' else '')
    result = client.post('/api/voz/transcribir', headers=auth(client), files={'audio': ('test.webm', b'fake audio', 'audio/webm;codecs=opus')})
    assert result.status_code == 200
    assert result.json() == {'text': 'Hola IncluIA', 'provider': 'faster-whisper'}



@pytest.mark.parametrize(
    "mime,data,status",
    [
        ("text/plain", b"x", 415),
        ("audio/webm", b"", 422),
        ("audio/webm", b"x" * (4 * 1024 * 1024 + 1), 413),
    ],
    ids=[
        "formato-invalido",
        "audio-vacio",
        "audio-demasiado-grande",
    ],
)

def test_invalid_input(client, mime, data, status):
    assert client.post('/api/voz/transcribir', headers=auth(client), files={'audio': ('test', data, mime)}).status_code == status


def test_busy(client, monkeypatch):
    def busy(_):
        raise AppError('VOICE_BUSY', 'Ocupado', 429)
    monkeypatch.setattr(dictation, 'transcribe_audio', busy)
    assert client.post('/api/voz/transcribir', headers=auth(client), files={'audio': ('test.webm', b'x', 'audio/webm')}).status_code == 429
