from fastapi import APIRouter, File, UploadFile
from app.adapters.inbound.http import Owner
from app.adapters.outbound.whisper import MAX_AUDIO_BYTES, transcribe_audio
from app.domain.model import AppError


dictation_router = APIRouter(prefix='/api/voz', tags=['Voz'])
ALLOWED_TYPES = {'audio/webm', 'audio/ogg', 'audio/mp4', 'audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/x-m4a'}


@dictation_router.post('/transcribir')
def dictation(owner: Owner, audio: UploadFile = File(...)):
    try:
        mime = (audio.content_type or '').split(';', 1)[0].strip().lower()
        if mime not in ALLOWED_TYPES:
            raise AppError('VOICE_FORMAT', 'Formato de audio no compatible.', 415)
        data = audio.file.read(MAX_AUDIO_BYTES + 1)
        if len(data) > MAX_AUDIO_BYTES:
            raise AppError('VOICE_TOO_LARGE', 'La grabación es demasiado grande.', 413)
        if not data:
            raise AppError('VOICE_EMPTY', 'La grabación está vacía.', 422)
        return {'text': transcribe_audio(data), 'provider': 'faster-whisper'}
    finally:
        audio.file.close()
