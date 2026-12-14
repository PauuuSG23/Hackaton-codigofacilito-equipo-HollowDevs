from fastapi import APIRouter, Request, Response
from pydantic import BaseModel, ConfigDict, Field
from app.adapters.inbound.http import Owner
from app.adapters.outbound.polly import synthesize

voice_router = APIRouter(prefix='/api/voz', tags=['Voz'])


class SpeechInput(BaseModel):
    model_config = ConfigDict(extra='forbid', str_strip_whitespace=True)
    text: str = Field(min_length=1, max_length=3000)


@voice_router.post('/sintetizar', response_class=Response, responses={200: {'content': {'audio/mpeg': {}}}})
def speech(body: SpeechInput, request: Request, owner: Owner):
    audio = synthesize(body.text, request.app.state.settings.aws_region)
    return Response(content=audio, media_type='audio/mpeg', headers={'Cache-Control': 'no-store'})
