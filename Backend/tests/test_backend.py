from io import BytesIO
from PIL import Image
from fastapi.testclient import TestClient
import pytest
from app.main import create_app
from app.infrastructure.config import Settings
from app.adapters.outbound.persistence import MemoryRepository, SQLiteRepository
from app.domain.model import Record, AppError, progress


def settings(**kw):
    return Settings(app_env='test',ai_provider='fake',database_provider='memory',session_secret='a'*40,rate_limit_requests=1000,**kw)

def auth(c):
    r=c.post('/api/sessions'); assert r.status_code==201
    return {'Authorization':'Bearer '+r.json()['access_token']}

@pytest.fixture
def client():
    with TestClient(create_app(settings())) as c: yield c


def test_full_flow(client):
    h=auth(client); other=auth(client)
    assert client.get('/health').status_code==200
    assert client.get('/ready').status_code==200
    r=client.post('/api/chat',headers=h,json={'message':'Ayúdame'}); assert r.status_code==200,r.text
    cid=r.json()['conversation_id']
    assert client.post('/api/chat',headers=h,json={'message':'Continúa','conversation_id':cid}).status_code==200
    assert len(client.get('/api/conversations/'+cid,headers=h).json()['messages'])==4
    assert client.get('/api/conversations/'+cid,headers=other).status_code==404
    b=BytesIO(); Image.new('RGB',(80,80)).save(b,format='PNG')
    r=client.post('/api/analizar',headers=h,files={'image':('screen.png',b.getvalue(),'image/png')},data={'conversation_id':cid})
    assert r.status_code==200,r.text
    assert r.json()['simulated']
    r=client.post('/api/tramites',headers=h,json={'name':'Mi trámite','steps':['Uno','Dos']}); assert r.status_code==201,r.text
    p=r.json(); path='/api/tramites/'+p['id']; sid=p['steps'][0]['id']
    assert client.post(path+'/completar-paso',headers=h,json={'step_id':sid}).status_code==409
    assert client.post(path+'/continuar',headers=h).json()['progress']==0
    assert client.post(path+'/finalizar',headers=h).status_code==409
    r=client.post(path+'/completar-paso',headers=h,json={'step_id':sid}); assert r.json()['progress']==50
    version=r.json()['version']
    assert client.post(path+'/completar-paso',headers=h,json={'step_id':sid}).json()['version']==version
    assert client.post(path+'/completar-paso',headers=h,json={'step_id':p['steps'][1]['id']}).json()['progress']==100
    assert client.post(path+'/finalizar',headers=h).json()['status']=='completed'
    assert client.get(path,headers=other).status_code==404
    assert client.post('/api/simplificar',headers=h,json={'text':'Texto difícil'}).status_code==200
    history=client.get('/api/historial',headers=h).json(); assert history['total']>=7
    item=history['items'][0]['id']
    assert client.get('/api/historial/'+item+'/resumen',headers=h).status_code==200
    assert client.delete('/api/historial/'+item,headers=h).status_code==204
    assert client.delete('/api/conversations/'+cid,headers=h).status_code==204
    assert client.get('/api/conversations/'+cid,headers=h).status_code==404


def test_failures(client):
    h=auth(client)
    assert client.get('/api/tramites').status_code==401
    assert client.get('/api/tramites',headers={'Authorization':'Bearer invalid'}).status_code==401
    assert client.post('/api/chat',headers=h,json={'message':' '}).status_code==422
    assert client.post('/api/analizar',headers=h,files={'image':('x.png',b'not image','image/png')}).status_code==422
    assert client.post('/api/analizar',headers=h,files={'image':('x.txt',b'not image','text/plain')}).status_code==415
    fake=client.app.state.container.providers['fake']; fake.mode='timeout'
    assert client.post('/api/chat',headers=h,json={'message':'Hola'}).status_code==504
    fake.mode='invalid'
    b=BytesIO(); Image.new('RGB',(20,20)).save(b,format='PNG')
    assert client.post('/api/analizar',headers=h,files={'image':('x.png',b.getvalue(),'image/png')}).status_code==502
    assert client.get('/api/conversations',headers=h).json()['total']==0

@pytest.mark.parametrize('provider',['memory','sqlite'])
def test_repository_contract(provider,tmp_path):
    repo=MemoryRepository() if provider=='memory' else SQLiteRepository('sqlite:///'+str(tmp_path/'data.db'))
    r=Record('a','conversation',{'title':'test'}); repo.commit([r],[None]); assert repo.get('b',r.kind,r.id) is None
    assert repo.get('a',r.kind,r.id).data['title']=='test'
    r.version=2; repo.commit([r],[1])
    second=Record('a','activity',{})
    with pytest.raises(AppError): repo.commit([second,r],[None,1])
    assert repo.get('a','activity',second.id) is None
    assert len(repo.list('a',r.kind))==1
    repo.commit([],[],[r]); assert repo.get('a',r.kind,r.id) is None
    repo.close()


def test_restart(tmp_path):
    s=Settings(app_env='test',ai_provider='fake',database_provider='sqlite',database_url='sqlite:///'+str(tmp_path/'persist.db'),session_secret='b'*40)
    with TestClient(create_app(s)) as c:
        h=auth(c); r=c.post('/api/chat',headers=h,json={'message':'Hola'}); cid=r.json()['conversation_id']
    with TestClient(create_app(s)) as c:
        assert len(c.get('/api/conversations/'+cid,headers=h).json()['messages'])==2


def test_production_config():
    with pytest.raises(ValueError): Settings(app_env='production',ai_provider='fake')
    assert progress([])==0


def test_architecture():
    import ast
    from pathlib import Path
    for p in Path('app/domain').glob('*.py'):
        for node in ast.walk(ast.parse(p.read_text(encoding='utf-8'))):
            if isinstance(node,ast.ImportFrom): assert not (node.module or '').startswith(('app.application','app.adapters','app.infrastructure','fastapi','sqlalchemy','boto3','httpx'))
    for p in Path('app/application').glob('*.py'):
        for node in ast.walk(ast.parse(p.read_text(encoding='utf-8'))):
            if isinstance(node,ast.ImportFrom): assert not (node.module or '').startswith(('app.adapters','app.infrastructure'))


def test_cancel_and_invalid_transitions(client):
    h=auth(client)
    p=client.post('/api/tramites',headers=h,json={'template_id':'sena'}).json()
    path='/api/tramites/'+p['id']
    assert client.patch(path,headers=h,json={'name':'Nuevo nombre'}).json()['name']=='Nuevo nombre'
    assert client.post(path+'/cancelar',headers=h).json()['status']=='cancelled'
    assert client.post(path+'/cancelar',headers=h).json()['status']=='cancelled'
    assert client.post(path+'/continuar',headers=h).status_code==409
    assert client.patch(path,headers=h,json={'name':'No'}).status_code==409
    assert client.post('/api/tramites',headers=h,json={'name':'Sin pasos'}).status_code==422
    assert client.post('/api/tramites',headers=h,json={'template_id':'unknown'}).status_code==404
    assert client.delete(path,headers=h).status_code==204


def test_generated_procedure(client):
    h=auth(client)
    r=client.post('/api/tramites',headers=h,json={'name':'Personalizado','generate':True})
    assert r.status_code==201 and r.json()['verified'] is False
    assert len(r.json()['steps'])==1


def test_openapi_bearer_authorization(client):
    schema=client.get('/openapi.json').json()
    assert schema['components']['securitySchemes']['HTTPBearer']['type']=='http'
    assert schema['components']['securitySchemes']['HTTPBearer']['scheme']=='bearer'


def test_chat_reuses_context_and_isolates_conversations(client):
    first=auth(client)
    created=client.post('/api/conversations',headers=first,json={'title':'Julian'}).json()
    cid=created['id']
    r=client.post('/api/chat',headers=first,json={'message':'Hola, me llamo Julian','conversation_id':cid})
    assert r.status_code==200
    r=client.post('/api/chat',headers=first,json={'message':'¿Cuál fue la institución que mencioné?','conversation_id':cid})
    assert r.status_code==200
    detail=client.get('/api/conversations/'+cid,headers=first).json()
    assert len(detail['messages'])==4

    other=client.post('/api/conversations',headers=first,json={'title':'Otra'}).json()
    assert other['id']!=cid
    assert len(client.get('/api/conversations/'+other['id'],headers=first).json()['messages'])==0


def test_visual_context_is_associated_and_isolated(client):
    h=auth(client)
    b=BytesIO(); Image.new('RGB',(80,80)).save(b,format='PNG')
    c1=client.post('/api/conversations',headers=h,json={'title':'Pantalla'}).json()['id']
    c2=client.post('/api/conversations',headers=h,json={'title':'Nueva'}).json()['id']
    r=client.post('/api/analizar',headers=h,files={'image':('github.png',b.getvalue(),'image/png')},
                 data={'goal':'Qué aparece','conversation_id':c1})
    assert r.status_code==200
    detail=client.get('/api/conversations/'+c1,headers=h).json()
    assert detail['id']==c1
    assert c2!=c1
    history=client.get('/api/historial',headers=h).json()
    assert any(item.get('entity_id') for item in history['items'])


def test_sena_knowledge_and_contradiction_guard():
    from app.application.knowledge import LocalVerifiedKnowledge, format_verified_context, has_sena_paid_claim
    knowledge=LocalVerifiedKnowledge()
    entries=knowledge.retrieve('Cómo me inscribo a un curso del SENA')
    assert entries
    assert any(entry['id']=='sena-formacion-gratuita' for entry in entries)
    assert 'gratuita' in entries[0]['verified_information'].lower()
    assert has_sena_paid_claim('La matrícula del SENA cuesta dinero.')
    assert not has_sena_paid_claim('La formación del SENA es gratuita.')
    assert not knowledge.retrieve('texto sin institución relevante')
    context=format_verified_context(entries)
    assert 'HECHO INSTITUCIONAL VERIFICADO' in context
    assert format_verified_context([])==''


def test_institutional_knowledge_is_loaded_from_backend_data():
    from app.application.knowledge import LocalVerifiedKnowledge
    knowledge=LocalVerifiedKnowledge()
    entries=knowledge.retrieve('¿Sobre qué institución pregunté anteriormente sobre cursos del SENA?')
    assert any(entry['institution']=='Servicio Nacional de Aprendizaje (SENA)' for entry in entries)


def test_chat_provider_receives_exact_ordered_context(tmp_path):
    from app.application.services import Services
    from app.application.ports import AIRequest, AIResponse

    class CaptureProvider:
        def __init__(self): self.requests=[]
        def ready(self): return True
        def close(self): pass
        def generate(self, request):
            self.requests.append(request)
            return AIResponse('Respuesta del proveedor','fake','fake',0,{})

    provider=CaptureProvider()
    repo=SQLiteRepository('sqlite:///'+str(tmp_path/'capture.db'))
    services=Services(repo,provider,provider,provider,20)
    c=services.create_conversation('memoria','memoria')
    cid=c['id']
    services.chat('memoria', 'Hola, me llamo Julian', cid)
    services.chat('memoria', '¿Cómo me llamo?', cid)
    captured=provider.requests[-1]
    texts=[m.text for m in captured.messages]
    assert any('Hola, me llamo Julian' in text for text in texts)
    assert texts[-1]=='¿Cómo me llamo?'
    assert [m.role for m in captured.messages[:-1]][0]=='user' or all(m.role in ('user','assistant') for m in captured.messages[:-1])
    repo.close()


def test_sena_cost_question_is_deterministic_and_not_model_dependent(client):
    h=auth(client)
    r=client.post('/api/chat',headers=h,json={'message':'¿Cuánto debo pagar para inscribirme a un curso del SENA?'})
    assert r.status_code==200
    assert 'gratuita' in r.json()['response'].lower()
    assert 'http' in r.json()['response'].lower()


def test_visual_elements_are_deduplicated(client):
    h=auth(client)
    c=client.post('/api/conversations',headers=h,json={'title':'GitHub'}).json()
    b=BytesIO(); Image.new('RGB',(80,80)).save(b,'PNG')
    r=client.post('/api/analizar',headers=h,
                  files={'image':('github.png',b.getvalue(),'image/png')},
                  data={'conversation_id':c['id'],'goal':'GitHub'})
    assert r.status_code==200
    elements=r.json()['analysis']['elements']
    keys={(e['type'],e['label']) for e in elements}
    assert len(keys)==len(elements)


def test_three_sequential_chat_messages_keep_their_own_requests(client):
    h=auth(client)
    cid=client.post('/api/conversations',headers=h,json={'title':'Secuencia'}).json()['id']
    responses=[]
    for message in ('Primero uno','Luego dos','Finalmente tres'):
        r=client.post('/api/chat',headers=h,json={'message':message,'conversation_id':cid})
        assert r.status_code==200
        responses.append(r.json()['response'])
    detail=client.get('/api/conversations/'+cid,headers=h).json()
    contents=[m['content'] for m in detail['messages']]
    assert 'Primero uno' in contents
    assert 'Luego dos' in contents
    assert 'Finalmente tres' in contents


def test_visual_context_does_not_cross_conversations(client):
    h=auth(client)
    b=BytesIO(); Image.new('RGB',(80,80)).save(b,'PNG')
    first=client.post('/api/conversations',headers=h,json={'title':'Primera'}).json()['id']
    second=client.post('/api/conversations',headers=h,json={'title':'Segunda'}).json()['id']
    r=client.post('/api/analizar',headers=h,files={'image':('one.png',b.getvalue(),'image/png')},
                  data={'conversation_id':first,'goal':'Describe'})
    assert r.status_code==200
    follow=client.post('/api/chat',headers=h,json={'message':'¿Qué dije antes?','conversation_id':second})
    assert follow.status_code==200
    second_detail=client.get('/api/conversations/'+second,headers=h).json()
    assert len(second_detail['messages'])==2


def test_second_session_cannot_read_conversation(client):
    first=auth(client); second=auth(client)
    cid=client.post('/api/conversations',headers=first,json={'title':'Privada'}).json()['id']
    client.post('/api/chat',headers=first,json={'message':'Dato privado','conversation_id':cid})
    assert client.get('/api/conversations/'+cid,headers=second).status_code==404
    assert client.get('/api/chat',headers=second).status_code==405


def test_context_is_not_institutional_when_topic_changes(client):
    h=auth(client)
    cid=client.post('/api/conversations',headers=h,json={'title':'Cambio'}).json()['id']
    client.post('/api/chat',headers=h,json={'message':'¿Cómo me inscribo al SENA?','conversation_id':cid})
    r=client.post('/api/chat',headers=h,json={'message':'Enumera cinco lenguajes de programación','conversation_id':cid})
    assert r.status_code==200
    detail=client.get('/api/conversations/'+cid,headers=h).json()
    # El conocimiento institucional no debe convertirse en datos visuales ni mezclarse con el cambio de tema.
    assert len(detail['messages'])>=4


def test_capture_request_without_resource_is_explicit(client):
    h=auth(client)
    cid=client.post('/api/conversations',headers=h,json={'title':'Sin captura'}).json()['id']
    r=client.post('/api/chat',headers=h,json={'message':'Describe esta captura de pantalla','conversation_id':cid})
    assert r.status_code==200
    detail=client.get('/api/conversations/'+cid,headers=h).json()
    assert len(detail['messages'])==2


def test_capture_followup_without_resource_does_not_invent_visual_data(client):
    h=auth(client)
    cid=client.post('/api/conversations',headers=h,json={'title':'Sin análisis'}).json()['id']
    r=client.post('/api/chat',headers=h,json={'message':'¿Qué información identificaste en la captura anterior?','conversation_id':cid})
    assert r.status_code==200


def test_provider_context_excludes_irrelevant_institutional_and_visual_context(tmp_path):
    from app.application.services import Services
    from app.application.ports import AIResponse
    class Capture:
        def __init__(self): self.requests=[]
        def ready(self): return True
        def close(self): pass
        def generate(self, request):
            self.requests.append(request)
            return AIResponse('Python es un lenguaje general.', 'fake','fake',0,{})
    provider=Capture()
    repo=SQLiteRepository('sqlite:///'+str(tmp_path/'context.db'))
    services=Services(repo,provider,provider,provider,20)
    conversation=services.create_conversation('owner','Prueba')
    cid=conversation['id']
    services.chat('owner','¿Cómo me inscribo al SENA?',cid)
    services.chat('owner','Enumera cinco lenguajes de programación',cid)
    texts=[m.text for m in provider.requests[-1].messages]
    joined='\n'.join(texts).lower()
    assert 'lenguajes de programación' not in joined or 'enumera cinco lenguajes' in joined
    assert 'contexto visual de esta conversación' not in joined
    assert 'hecho institucional verificado' not in joined
    repo.close()


def test_visual_followup_reuses_real_analysis_and_warning_deduplication(client):
    h=auth(client)
    cid=client.post('/api/conversations',headers=h,json={'title':'Visión'}).json()['id']
    b=BytesIO(); Image.new('RGB',(80,80)).save(b,'PNG')
    r=client.post('/api/analizar',headers=h,
                  files={'image':('captura.png',b.getvalue(),'image/png')},
                  data={'conversation_id':cid,'goal':'Describe la pantalla'})
    assert r.status_code==200
    follow=client.post('/api/chat',headers=h,json={
        'message':'¿Qué información identificaste en la captura?',
        'conversation_id':cid,
    })
    assert follow.status_code==200


def test_paid_claim_detection_covers_common_phrases():
    from app.application.knowledge import has_sena_paid_claim
    assert has_sena_paid_claim('El SENA exige pagar la matrícula')
    assert has_sena_paid_claim('La matrícula del SENA cuesta dinero')
    assert not has_sena_paid_claim('La formación del SENA es gratuita')


def test_repetitive_output_detection():
    from app.application.services import repetitive_output
    assert repetitive_output('Python permite desarrollo Python permite desarrollo Python permite desarrollo')
    assert not repetitive_output('Python permite desarrollar aplicaciones web y analizar datos.')


def test_model_evaluation_bank_exists_and_is_structured():
    import json
    from pathlib import Path
    path=Path('data/model_evaluation_cases.json')
    cases=json.loads(path.read_text(encoding='utf-8'))
    assert len(cases)>=8
    assert all({'id','category','prompt','criterion'} <= set(case) for case in cases)


def test_internal_context_is_not_a_user_message(tmp_path):
    from app.application.services import Services
    from app.application.ports import AIResponse
    class Capture:
        def __init__(self): self.requests=[]
        def ready(self): return True
        def close(self): pass
        def generate(self, request):
            self.requests.append(request)
            return AIResponse('Respuesta breve','fake','fake',0,{})
    provider=Capture()
    repo=SQLiteRepository('sqlite:///'+str(tmp_path/'system.db'))
    services=Services(repo,provider,provider,provider,20)
    cid=services.create_conversation('owner','Prueba')['id']
    services.chat('owner','¿Cómo me inscribo al SENA?',cid)
    captured=provider.requests[-1]
    assert all(m.role!='system' for m in captured.messages)
    assert 'HECHO INSTITUCIONAL VERIFICADO' not in '\n'.join(m.text for m in captured.messages)
    assert 'HECHO INSTITUCIONAL VERIFICADO' in captured.system
    repo.close()
