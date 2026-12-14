"""Síntesis de voz con Amazon Polly; no persiste texto ni audio."""
import boto3
from botocore.config import Config
from botocore.exceptions import BotoCoreError, ClientError
from app.domain.model import AppError


def synthesize(text: str, region: str) -> bytes:
    try:
        client = boto3.client('polly', region_name=region, config=Config(
            connect_timeout=5, read_timeout=30,
            retries={'mode': 'standard', 'total_max_attempts': 2},
        ))
        response = client.synthesize_speech(
            Text=text, TextType='text', OutputFormat='mp3',
            VoiceId='Lupe', LanguageCode='es-US', Engine='standard',
        )
        stream = response['AudioStream']
        try:
            audio = stream.read()
        finally:
            stream.close()
        if not audio:
            raise AppError('VOICE_EMPTY', 'No se recibió audio.', 502)
        return audio
    except ClientError as exc:
        code = exc.response.get('Error', {}).get('Code', '')
        if code in {'AccessDenied', 'AccessDeniedException', 'UnauthorizedOperation'}:
            raise AppError('VOICE_PERMISSION', 'El servidor no tiene permiso para utilizar Polly.', 503) from exc
        raise AppError('VOICE_UNAVAILABLE', 'No se pudo generar el audio.', 503) from exc
    except BotoCoreError as exc:
        raise AppError('VOICE_UNAVAILABLE', 'No se pudo conectar con el servicio de voz.', 503) from exc
