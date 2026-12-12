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
        for node in ast.walk(ast.parse(p.read_text())):
            if isinstance(node,ast.ImportFrom): assert not (node.module or '').startswith(('app.application','app.adapters','app.infrastructure','fastapi','sqlalchemy','boto3','httpx'))
    for p in Path('app/application').glob('*.py'):
        for node in ast.walk(ast.parse(p.read_text())):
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
