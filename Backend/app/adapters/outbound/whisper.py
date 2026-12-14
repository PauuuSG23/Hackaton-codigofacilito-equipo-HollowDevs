"""Local speech recognition, with a single lazily loaded CPU model."""
from functools import lru_cache
from io import BytesIO
from threading import Lock

from app.domain.model import AppError

MAX_AUDIO_BYTES = 4 * 1024 * 1024
SAMPLE_RATE = 16000
MAX_AUDIO_SECONDS = 65  # grace for the client's 60-second recording limit
_lock = Lock()


@lru_cache(maxsize=1)
def get_model():
    from faster_whisper import WhisperModel

    return WhisperModel('base', device='cpu', compute_type='int8', local_files_only=True)


def decode_limited(audio: bytes):
    import av
    import numpy as np

    chunks = []
    samples = 0
    resampler = av.AudioResampler(format='s16', layout='mono', rate=SAMPLE_RATE)

    def append(frames):
        nonlocal samples
        for frame in frames:
            samples += frame.samples
            if samples > MAX_AUDIO_SECONDS * SAMPLE_RATE:
                raise AppError('VOICE_TOO_LONG', 'La grabación supera un minuto.', 413)
            chunks.append(frame.to_ndarray().reshape(-1))

    try:
        with av.open(BytesIO(audio), mode='r') as container:
            if not container.streams.audio or container.streams.video:
                raise AppError('VOICE_INVALID', 'Envía una grabación de audio válida.', 422)
            for frame in container.decode(audio=0):
                append(resampler.resample(frame))
            append(resampler.resample(None))
    except AppError:
        raise
    except (av.error.FFmpegError, ValueError, OverflowError, EOFError) as exc:
        raise AppError('VOICE_INVALID', 'No pudimos abrir la grabación.', 422) from exc
    if samples < SAMPLE_RATE // 4:
        raise AppError('VOICE_EMPTY', 'Graba una frase un poco más larga.', 422)
    return np.concatenate(chunks).astype(np.float32) / 32768.0


def transcribe_audio(audio: bytes) -> str:
    if not _lock.acquire(blocking=False):
        raise AppError('VOICE_BUSY', 'Hay otra grabación en proceso. Inténtalo de nuevo.', 429)
    try:
        try:
            waveform = decode_limited(audio)
            model = get_model()
            segments, _ = model.transcribe(
                waveform, language='es', beam_size=5, vad_filter=True,
                condition_on_previous_text=False, hotwords='IncluIA',
            )
            text = ' '.join(s.text.strip() for s in segments).strip()
        except AppError:
            raise
        except Exception as exc:
            raise AppError('VOICE_UNAVAILABLE', 'El reconocimiento de voz no está disponible.', 503) from exc
        if not text:
            raise AppError('VOICE_EMPTY', 'No reconocimos ninguna palabra. Inténtalo de nuevo.', 422)
        return text
    finally:
        _lock.release()
