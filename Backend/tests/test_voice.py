from io import BytesIO
from unittest.mock import Mock
from botocore.exceptions import ClientError
from fastapi.testclient import TestClient
from app.main import create_app
from app.infrastructure.config import Settings
from app.adapters.outbound import polly
import pytest


@pytest.fixture
def client():
    settings = Settings(app_env='test', ai_provider='fake', database_provider='memory', session_secret='a'*40, aws_region='us-east-2', rate_limit_requests=1000)
    with TestClient(create_app(settings)) as c:
        yield c


def auth(client):
    return {'Authorization': 'Bearer ' + client.post('/api/sessions').json()['access_token']}


def test_audio(client, monkeypatch):
    stream = BytesIO(b'fake-mp3')
    sdk = Mock()
    sdk.synthesize_speech.return_value = {'AudioStream': stream}
    factory = Mock(return_value=sdk)
    monkeypatch.setattr(polly.boto3, 'client', factory)
    response = client.post('/api/voz/sintetizar', headers=auth(client), json={'text': 'Hola'})
    assert response.status_code == 200
    assert response.headers['content-type'] == 'audio/mpeg'
    assert response.content == b'fake-mp3'
    assert stream.closed
    assert factory.call_args.kwargs['region_name'] == 'us-east-2'
    sdk.synthesize_speech.assert_called_once_with(Text='Hola', TextType='text', OutputFormat='mp3', VoiceId='Lupe', LanguageCode='es-US', Engine='standard')


def test_auth_required(client, monkeypatch):
    factory = Mock()
    monkeypatch.setattr(polly.boto3, 'client', factory)
    assert client.post('/api/voz/sintetizar', json={'text': 'Hola'}).status_code == 401
    factory.assert_not_called()


@pytest.mark.parametrize('text', [' ', 'x'*3001])
def test_validation(client, monkeypatch, text):
    factory = Mock()
    monkeypatch.setattr(polly.boto3, 'client', factory)
    assert client.post('/api/voz/sintetizar', headers=auth(client), json={'text': text}).status_code == 422
    factory.assert_not_called()


def test_aws_permission(client, monkeypatch):
    sdk = Mock()
    sdk.synthesize_speech.side_effect = ClientError({'Error': {'Code': 'AccessDeniedException', 'Message': 'denied'}}, 'SynthesizeSpeech')
    monkeypatch.setattr(polly.boto3, 'client', Mock(return_value=sdk))
    response = client.post('/api/voz/sintetizar', headers=auth(client), json={'text': 'Hola'})
    assert response.status_code == 503
    assert response.json()['error']['code'] == 'VOICE_PERMISSION'
