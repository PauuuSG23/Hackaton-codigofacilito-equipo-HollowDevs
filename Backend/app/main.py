from contextlib import asynccontextmanager
from collections import deque
from threading import Lock
from uuid import uuid4
import logging, json, secrets, time
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from app.domain.model import AppError
from app.infrastructure.config import Settings
from app.infrastructure.container import Container
from app.adapters.inbound.http import router
from app.adapters.inbound.voice import voice_router
from app.adapters.inbound.dictation import dictation_router


class JsonFormatter(logging.Formatter):
    def format(self,r):
        return json.dumps({'level':r.levelname,'event':r.getMessage(),**{k:getattr(r,k) for k in ('request_id','endpoint','status','duration_ms','provider','model','latency_ms','usage') if hasattr(r,k)}},ensure_ascii=False)

handler=logging.StreamHandler(); handler.setFormatter(JsonFormatter())
log=logging.getLogger('app'); log.setLevel(logging.INFO); log.addHandler(handler); log.propagate=False


class RequestBodyLimitMiddleware:
    """Count received ASGI bytes before any JSON or multipart parser runs."""
    def __init__(self, app, max_bytes):
        self.app = app
        self.max_bytes = max_bytes

    async def __call__(self, scope, receive, send):
        if scope['type'] != 'http':
            return await self.app(scope, receive, send)

        # A bounded buffer lets us reject before invoking any route or provider.
        body = bytearray()
        while True:
            message = await receive()
            if message['type'] == 'http.disconnect':
                return
            if message['type'] != 'http.request':
                continue
            chunk = message.get('body', b'')
            if len(body) + len(chunk) > self.max_bytes:
                response = JSONResponse({'error': {
                    'code': 'PAYLOAD_TOO_LARGE',
                    'message': 'Solicitud demasiado grande.',
                    'request_id': scope.get('state', {}).get('request_id', 'unknown'),
                }}, status_code=413)
                return await response(scope, receive, send)
            body.extend(chunk)
            if not message.get('more_body', False):
                break

        payload = bytes(body)
        del body
        delivered = False

        async def replay():
            nonlocal delivered, payload
            if not delivered:
                delivered = True
                data, payload = payload, b''
                return {'type': 'http.request', 'body': data, 'more_body': False}
            return await receive()

        await self.app(scope, replay, send)


def create_app(settings=None):
    s=settings or Settings()
    @asynccontextmanager
    async def lifespan(app):
        app.state.container=Container(s)
        app.state.settings=s
        app.state.secret=s.session_secret.encode() if s.session_secret else secrets.token_bytes(32)
        try: yield
        finally: app.state.container.close()
    app=FastAPI(title='IncluIA API',version='0.1.0',lifespan=lifespan,docs_url='/docs' if s.enable_swagger else None,redoc_url='/redoc' if s.enable_swagger else None,openapi_url='/openapi.json' if s.enable_swagger else None)
    buckets={}; lock=Lock()
    def error(request,code,message,status):
        return JSONResponse({'error':{'code':code,'message':message,'request_id':getattr(request.state,'request_id','unknown')}},status_code=status)
    # Inner to the HTTP middleware (rate limit and request ID run first).
    app.add_middleware(RequestBodyLimitMiddleware, max_bytes=(s.max_image_size_mb+1)*1024*1024)
    @app.middleware('http')
    async def middleware(request,call_next):
        request.state.request_id=str(uuid4()); start=time.monotonic()
        response=None
        # Enforce a coarse request cap before multipart parsing (also enforce at reverse proxy).
        try: size=int(request.headers.get('content-length','0'))
        except ValueError: size=-1
        if size<0 or size> (s.max_image_size_mb+1)*1024*1024:
            response=error(request,'PAYLOAD_TOO_LARGE','Solicitud demasiado grande.',413)
        if response is None and request.url.path.startswith('/api/'):
            key=request.client.host if request.client else 'unknown'
            with lock:
                if len(buckets)>10000:
                    for k in list(buckets):
                        if not buckets[k] or start-buckets[k][-1]>=s.rate_limit_window_seconds: del buckets[k]
                q=buckets.setdefault(key,deque())
                while q and start-q[0]>=s.rate_limit_window_seconds: q.popleft()
                if len(q)>=s.rate_limit_requests: response=error(request,'RATE_LIMIT','Demasiadas solicitudes.',429)
                else: q.append(start)
        if response is None:
            try: response=await call_next(request)
            except Exception: response=error(request,'INTERNAL_ERROR','Ocurrió un error interno.',500)
        response.headers['X-Request-ID']=request.state.request_id
        response.headers['Cache-Control']='no-store'
        route=request.scope.get('route')
        log.info('http_request',extra={'request_id':request.state.request_id,'endpoint':getattr(route,'path','unmatched'),'status':response.status_code,'duration_ms':round((time.monotonic()-start)*1000)})
        return response
    @app.exception_handler(AppError)
    async def app_error(request,exc): return error(request,exc.code,exc.message,exc.status)
    @app.exception_handler(RequestValidationError)
    async def invalid(request,exc): return error(request,'VALIDATION_ERROR','Revisa los datos enviados.',422)
    @app.get('/health')
    def health(): return {'status':'ok'}
    def checks(request):
        c=request.app.state.container
        result={}
        for name,provider in {'database':c.repo,**c.providers}.items():
            try: result[name]=bool(provider.ready())
            except Exception: result[name]=False
        return result
    @app.get('/ready')
    @app.get('/api/status')
    def ready(request:Request):
        result=checks(request); ok=all(result.values())
        return JSONResponse({'status':'ready' if ok else 'unavailable','dependencies':result},status_code=200 if ok else 503)
    app.include_router(router)
    app.include_router(voice_router)
    app.include_router(dictation_router)
    app.add_middleware(CORSMiddleware,allow_origins=s.cors_allowed_origins,allow_methods=['GET','POST','PATCH','DELETE','OPTIONS'],allow_headers=['Authorization','Content-Type'],expose_headers=['X-Request-ID'])
    return app

app=create_app()
