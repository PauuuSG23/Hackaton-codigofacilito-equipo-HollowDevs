from datetime import datetime
from io import BytesIO
from typing import Annotated
from fastapi import APIRouter, Depends, Request, UploadFile, File, Form, Query, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field, ConfigDict
from PIL import Image, ImageOps, UnidentifiedImageError
from app.domain.model import AppError, Record
import secrets, hashlib, hmac, time

router=APIRouter(prefix='/api')
bearer_auth=HTTPBearer(auto_error=False)


def service(request: Request): return request.app.state.container.services


def owner(request: Request, credentials: Annotated[HTTPAuthorizationCredentials | None,Depends(bearer_auth)] = None):
    if not credentials or credentials.scheme.lower()!='bearer': raise AppError('SESSION_REQUIRED','Inicia una sesión.',401)
    token=credentials.credentials
    if len(token)>200: raise AppError('SESSION_INVALID','Sesión inválida.',401)
    try:
        id, expiry, signature=token.split('.')
        expected=hmac.new(request.app.state.secret,f'{id}.{expiry}'.encode(),hashlib.sha256).hexdigest()
        if not hmac.compare_digest(expected,signature) or int(expiry)<=int(time.time()): raise ValueError()
    except ValueError: raise AppError('SESSION_INVALID','Sesión inválida o vencida.',401)
    if not service(request).repo.get(id,'session',id): raise AppError('SESSION_INVALID','Sesión inválida.',401)
    return id

Owner=Annotated[str,Depends(owner)]


class Input(BaseModel):
    model_config=ConfigDict(extra='forbid',str_strip_whitespace=True)

class Chat(Input):
    message: str=Field(min_length=1,max_length=20000)
    conversation_id: str|None=None

class Conversation(Input):
    title: str=Field('Nueva conversación',min_length=1,max_length=200)

class Procedure(Input):
    template_id: str|None=None
    name: str=Field('',max_length=200)
    institution: str=Field('',max_length=200)
    description: str=Field('',max_length=3000)
    requirements: list[Annotated[str,Field(min_length=1,max_length=500)]]=Field(default_factory=list,max_length=20)
    documents: list[Annotated[str,Field(min_length=1,max_length=500)]]=Field(default_factory=list,max_length=20)
    steps: list[Annotated[str,Field(min_length=1,max_length=500)]]=Field(default_factory=list,max_length=30)
    generate: bool=False

class ProcedureEdit(Input):
    name: str|None=Field(None,min_length=1,max_length=200)
    institution: str|None=Field(None,max_length=200)
    description: str|None=Field(None,max_length=3000)

class StepConfirm(Input):
    step_id: str=Field(min_length=1,max_length=64)

class TextInput(Input):
    text: str=Field(min_length=1,max_length=20000)
    language: str=Field('es-CO',max_length=40)
    level: str=Field('sencillo',max_length=40)

class SessionOutput(BaseModel):
    session_id: str
    access_token: str
    token_type: str='bearer'
    expires_in: int

@router.post('/sessions',status_code=201,response_model=SessionOutput)
def session(request: Request):
    id=secrets.token_hex(24)
    ttl=request.app.state.settings.session_ttl_seconds
    expiry=int(time.time())+ttl
    sig=hmac.new(request.app.state.secret,f'{id}.{expiry}'.encode(),hashlib.sha256).hexdigest()
    r=Record(id,'session',{'language':'es-CO','accessibility':{}},id=id)
    service(request).repo.commit([r],[None])
    return dict(session_id=id,access_token=f'{id}.{expiry}.{sig}',expires_in=ttl)

@router.get('/sessions/me')
def me(request:Request,owner:Owner): return service(request).get(owner,'session',owner).public()

@router.post('/conversations',status_code=201)
def create_conversation(body:Conversation,request:Request,owner:Owner): return service(request).create_conversation(owner,body.title)

@router.get('/conversations')
def conversations(request:Request,owner:Owner,limit:int=Query(20,ge=1,le=100),offset:int=Query(0,ge=0)):
    return service(request).list(owner,'conversation',limit,offset)

@router.get('/conversations/{id}')
def conversation(id:str,request:Request,owner:Owner): return service(request).conversation(owner,id)

@router.delete('/conversations/{id}',status_code=204)
def delete_conversation(id:str,request:Request,owner:Owner): service(request).remove(owner,'conversation',id); return Response(status_code=204)

@router.post('/chat')
def chat(body:Chat,request:Request,owner:Owner):
    if len(body.message)>request.app.state.settings.max_text_length: raise AppError('TEXT_TOO_LONG','El mensaje es demasiado largo.',413)
    return service(request).chat(owner,body.message,body.conversation_id)


def normalize_image(file,settings):
    if file.content_type not in ('image/png','image/jpeg','image/webp'): raise AppError('UNSUPPORTED_IMAGE','Usa una imagen PNG, JPEG o WebP.',415)
    limit=settings.max_image_size_mb*1024*1024
    raw=file.file.read(limit+1)
    if len(raw)>limit: raise AppError('IMAGE_TOO_LARGE','La imagen es demasiado grande.',413)
    try:
        with Image.open(BytesIO(raw)) as im:
            if im.format not in ('PNG','JPEG','WEBP') or Image.MIME.get(im.format)!=file.content_type: raise AppError('UNSUPPORTED_IMAGE','El formato no coincide con el archivo.',415)
            if max(im.size)>settings.max_image_dimension or getattr(im,'n_frames',1)!=1: raise AppError('IMAGE_DIMENSIONS','Dimensiones o cantidad de cuadros no admitidas.',422)
            im.verify()
        with Image.open(BytesIO(raw)) as im:
            normalized=ImageOps.exif_transpose(im).convert('RGB'); normalized.thumbnail((2048,2048))
            # Create new image to avoid copying embedded metadata.
            clean=Image.new('RGB',normalized.size); clean.paste(normalized)
            buf=BytesIO(); clean.save(buf,format='PNG')
            if len(buf.getvalue())>limit: raise AppError('IMAGE_TOO_LARGE','La imagen normalizada supera el límite.',413)
            return buf.getvalue()
    except (UnidentifiedImageError,OSError,Image.DecompressionBombError,ValueError) as e: raise AppError('INVALID_IMAGE','No se pudo leer la imagen.',422) from e

@router.post('/analizar')
def analyze(request:Request,owner:Owner,image:UploadFile=File(...),goal:str=Form('',max_length=4000),conversation_id:str|None=Form(None),procedure_id:str|None=Form(None)):
    try: return service(request).analyze(owner,normalize_image(image,request.app.state.settings),goal,conversation_id,procedure_id)
    finally: image.file.close()

@router.get('/tramites/catalogo')
def catalog():
    from app.application.services import CATALOG
    return {'items':[{**x,'verified':False} for x in CATALOG]}

@router.get('/tramites')
def procedures(request:Request,owner:Owner,limit:int=Query(20,ge=1,le=100),offset:int=Query(0,ge=0),status:str|None=None): return service(request).list(owner,'procedure',limit,offset,status)

@router.post('/tramites',status_code=201)
def create_procedure(body:Procedure,request:Request,owner:Owner): return service(request).create_procedure(owner,body.model_dump())

@router.get('/tramites/{id}')
def procedure(id:str,request:Request,owner:Owner): return service(request).get(owner,'procedure',id).public()

@router.patch('/tramites/{id}')
def edit_procedure(id:str,body:ProcedureEdit,request:Request,owner:Owner): return service(request).edit_procedure(owner,id,body.model_dump(exclude_none=True))

@router.post('/tramites/{id}/continuar')
def continue_procedure(id:str,request:Request,owner:Owner): return service(request).transition(owner,id,'continue')

@router.post('/tramites/{id}/completar-paso')
def complete_step(id:str,body:StepConfirm,request:Request,owner:Owner): return service(request).transition(owner,id,'complete_step',body.step_id)

@router.post('/tramites/{id}/finalizar')
def finish(id:str,request:Request,owner:Owner): return service(request).transition(owner,id,'finish')

@router.post('/tramites/{id}/cancelar')
def cancel(id:str,request:Request,owner:Owner): return service(request).transition(owner,id,'cancel')

@router.delete('/tramites/{id}',status_code=204)
def delete_procedure(id:str,request:Request,owner:Owner): service(request).remove(owner,'procedure',id); return Response(status_code=204)

@router.get('/historial')
def history(request:Request,owner:Owner,limit:int=Query(20,ge=1,le=100),offset:int=Query(0,ge=0),status:str|None=None,type:str|None=None,date_from:datetime|None=None,date_to:datetime|None=None):
    from datetime import timezone
    def utc(d):
        if d is None: return None
        if d.tzinfo is None: raise AppError('DATE_TIMEZONE','Incluye la zona horaria.',422)
        return d.astimezone(timezone.utc).isoformat()
    return service(request).list(owner,'activity',limit,offset,status,type,utc(date_from),utc(date_to))

@router.get('/historial/{id}')
def history_detail(id:str,request:Request,owner:Owner): return service(request).history_detail(owner,id)

@router.get('/historial/{id}/resumen')
def history_summary(id:str,request:Request,owner:Owner): return service(request).summary(owner,id)

@router.delete('/historial/{id}',status_code=204)
def delete_history(id:str,request:Request,owner:Owner): service(request).remove(owner,'activity',id); return Response(status_code=204)


def text_handler(operation):
    def handler(body:TextInput,request:Request,owner:Owner):
        if len(body.text)>request.app.state.settings.max_text_length: raise AppError('TEXT_TOO_LONG','El texto es demasiado largo.',413)
        return service(request).process_text(owner,operation,body.text,body.language,body.level)
    handler.__name__=operation
    return handler
for op in ('simplificar','traducir','resumir','explicar'): router.add_api_route('/'+op,text_handler(op),methods=['POST'])
