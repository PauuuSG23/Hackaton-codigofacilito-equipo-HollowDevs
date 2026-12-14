import base64
import json
import time
from threading import BoundedSemaphore
import httpx
from app.application.ports import AIRequest, AIResponse
from app.domain.model import AppError


class Ollama:
    def __init__(self, s):
        self.s = s
        self.client = httpx.Client(base_url=s.ollama_base_url, timeout=s.ai_timeout_seconds)
        self.limit = BoundedSemaphore(s.ai_max_concurrent_requests)

    def ready(self):
        response = self.client.get('/api/tags', timeout=3)
        response.raise_for_status()
        names={self.s.ollama_model,self.s.ollama_text_model,self.s.ollama_vision_model,self.s.ollama_structured_model}
        names={name for name in names if name}
        available={x.get('name') or x.get('model') for x in response.json().get('models',[])}
        return bool(names & available)

    def generate(self, request: AIRequest):
        model=self.s.ollama_model
        if request.purpose=='text' and getattr(self.s,'ollama_text_model',''): model=self.s.ollama_text_model
        if request.purpose=='vision' and getattr(self.s,'ollama_vision_model',''): model=self.s.ollama_vision_model
        if request.purpose=='structured' and getattr(self.s,'ollama_structured_model',''): model=self.s.ollama_structured_model
        messages = [{'role':'system','content':request.system}]
        for m in request.messages:
            item = {'role':m.role,'content':m.text}
            if m.image: item['images'] = [base64.b64encode(m.image).decode('ascii')]
            messages.append(item)
        max_tokens={'text':self.s.ai_text_max_output_tokens,'vision':self.s.ai_vision_max_output_tokens,'structured':self.s.ai_structured_max_output_tokens}.get(request.purpose,self.s.ai_max_output_tokens)
        payload = {'model': model, 'messages': messages, 'stream':False,
                   'options': {'temperature':self.s.ai_temperature,'num_predict':max_tokens,
                               'repeat_penalty':self.s.ai_repeat_penalty,'top_p':self.s.ai_top_p,'top_k':self.s.ai_top_k,
                               'repeat_last_n':64}}
        if request.schema: payload['format'] = request.schema
        start = time.monotonic()
        if not self.limit.acquire(blocking=False): raise AppError('AI_BUSY','El asistente está ocupado.',429)
        try:
            for attempt in range(self.s.ai_max_retries + 1):
                try:
                    if any(m.image for m in request.messages):
                        cap = self.client.post('/api/show',json={'model':model})
                        cap.raise_for_status()
                        if 'vision' not in cap.json().get('capabilities', []):
                            raise AppError('VISION_UNSUPPORTED','El modelo configurado no admite imágenes.',503)
                    r = self.client.post('/api/chat', json=payload)
                    r.raise_for_status()
                    data = r.json()
                    text = data['message']['content']
                    if not isinstance(text,str) or not text.strip(): raise ValueError('empty response')
                    return AIResponse(text,'ollama',model,round((time.monotonic()-start)*1000),
                                      {k:int(data[k]) for k in ('prompt_eval_count','eval_count') if k in data})
                except httpx.TimeoutException as e:
                    raise AppError('AI_TIMEOUT','El asistente tardó demasiado.',504) from e
                except httpx.HTTPStatusError as e:
                    if e.response.status_code in (429,502,503,504) and attempt < self.s.ai_max_retries:
                        time.sleep(.25*2**attempt); continue
                    raise AppError('AI_PROVIDER_ERROR','Ollama no pudo procesar la solicitud.',503 if e.response.status_code==404 else 502) from e
                except httpx.TransportError as e:
                    if attempt < self.s.ai_max_retries: time.sleep(.25*2**attempt); continue
                    raise AppError('AI_UNAVAILABLE','Ollama no está disponible.',503) from e
                except (KeyError, ValueError, TypeError) as e:
                    raise AppError('AI_INVALID_RESPONSE','Respuesta inválida del asistente.',502) from e
        finally: self.limit.release()

    def close(self): self.client.close()


class Bedrock:
    def __init__(self,s):
        import boto3
        from botocore.config import Config
        self.s=s
        self.client=boto3.client('bedrock-runtime',region_name=s.aws_region,
                                 config=Config(connect_timeout=5,read_timeout=s.ai_timeout_seconds,
                                               retries={'mode':'standard','total_max_attempts':s.ai_max_retries+1}))
        self.limit=BoundedSemaphore(s.ai_max_concurrent_requests)

    def ready(self):
        # Non-inference check; credentials and actual model authorization are separate.
        import boto3
        return boto3.Session().get_credentials() is not None

    def generate(self, request):
        from botocore.exceptions import ClientError, ReadTimeoutError, ConnectTimeoutError, BotoCoreError
        system=request.system
        model_id=self.s.bedrock_model_id
        if request.purpose=='text' and getattr(self.s,'bedrock_text_model_id',''): model_id=self.s.bedrock_text_model_id
        if request.purpose=='vision' and getattr(self.s,'bedrock_vision_model_id',''): model_id=self.s.bedrock_vision_model_id
        if request.purpose=='structured' and getattr(self.s,'bedrock_structured_model_id',''): model_id=self.s.bedrock_structured_model_id
        max_tokens={'text':self.s.ai_text_max_output_tokens,'vision':self.s.ai_vision_max_output_tokens,'structured':self.s.ai_structured_max_output_tokens}.get(request.purpose,self.s.ai_max_output_tokens)
        if request.schema: system += '\nDevuelve exclusivamente JSON válido, sin Markdown, según este esquema: '+json.dumps(request.schema,ensure_ascii=False)
        messages=[]
        for m in request.messages:
            content=[{'text':m.text or 'Analiza la captura.'}]
            if m.image: content.append({'image':{'format':'png','source':{'bytes':m.image}}})
            messages.append({'role':m.role,'content':content})
        start=time.monotonic()
        if not self.limit.acquire(blocking=False): raise AppError('AI_BUSY','El asistente está ocupado.',429)
        try:
            result=self.client.converse(modelId=model_id,system=[{'text':system}],messages=messages,
                                        inferenceConfig={'maxTokens':max_tokens,'temperature':self.s.ai_temperature})
            text=''.join(b.get('text','') for b in result['output']['message']['content'])
            if not text.strip(): raise ValueError('empty response')
            return AIResponse(text,'bedrock',model_id,round((time.monotonic()-start)*1000),
                              {k:int(v) for k,v in result.get('usage',{}).items() if isinstance(v,int)})
        except (ReadTimeoutError,ConnectTimeoutError) as e: raise AppError('AI_TIMEOUT','El asistente tardó demasiado.',504) from e
        except ClientError as e:
            code=e.response['Error']['Code']
            status=429 if 'Throttl' in code else 503 if code in ('AccessDeniedException','ResourceNotFoundException','ServiceUnavailableException') else 502
            raise AppError('AI_PROVIDER_ERROR','Amazon Bedrock no pudo procesar la solicitud.',status) from e
        except BotoCoreError as e: raise AppError('AI_UNAVAILABLE','Amazon Bedrock no está disponible.',503) from e
        except (KeyError,ValueError,TypeError) as e: raise AppError('AI_INVALID_RESPONSE','Respuesta inválida del asistente.',502) from e
        finally: self.limit.release()

    def close(self): self.client.close()


class FakeAI:
    def __init__(self,s=None): self.mode='ok'
    def ready(self): return True
    def close(self): pass
    def generate(self, request):
        if self.mode=='timeout': raise AppError('AI_TIMEOUT','Tiempo agotado (simulado).',504)
        if self.mode=='error': raise AppError('AI_UNAVAILABLE','Error simulado.',503)
        if self.mode=='invalid': text='not json'
        elif request.schema:
            if 'elements' in request.schema.get('properties',{}):
                result={'title':'Captura simulada','description':'No se ha interpretado realmente la imagen.','elements':[], 'next_step':None,'needs_clarification':True,'warnings':['SIMULADO']}
            else: result={'requirements':['Orientación simulada'],'documents':[],'steps':['Paso simulado']}
            text=json.dumps(result,ensure_ascii=False)
        else: text='[SIMULADO] Revisa la información y confirma el siguiente paso.'
        return AIResponse(text,'fake','fake',0,{})
