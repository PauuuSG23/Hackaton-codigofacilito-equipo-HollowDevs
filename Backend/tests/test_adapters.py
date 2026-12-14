import json
from unittest.mock import Mock
import httpx
import pytest
from app.adapters.outbound.ai import Ollama, Bedrock
from app.adapters.outbound.persistence import DynamoRepository
from app.application.ports import AIRequest, Message
from app.infrastructure.config import Settings
from app.domain.model import AppError, Record
from botocore.stub import Stubber
from botocore.exceptions import ClientError


def test_ollama_protocol():
    s=Settings(app_env='test',ai_provider='ollama',ai_max_retries=0)
    p=Ollama(s)
    def handler(req):
        if req.url.path=='/api/tags': return httpx.Response(200,json={'models':[{'name':s.ollama_model}]})
        if req.url.path=='/api/show': return httpx.Response(200,json={'capabilities':['completion','vision']})
        body=json.loads(req.content)
        assert body['stream'] is False and body['messages'][1]['images']==['eA==']
        assert body['format']=={'type':'object'}
        return httpx.Response(200,json={'message':{'content':'{}'},'eval_count':4})
    p.client.close(); p.client=httpx.Client(base_url=s.ollama_base_url,transport=httpx.MockTransport(handler))
    assert p.ready()
    result=p.generate(AIRequest('system',[Message('user','image',b'x')],{'type':'object'}))
    assert result.provider=='ollama' and result.text=='{}'
    p.close()


def test_ollama_errors():
    s=Settings(app_env='test',ai_max_retries=0)
    p=Ollama(s)
    p.client.close(); p.client=httpx.Client(base_url=s.ollama_base_url,transport=httpx.MockTransport(lambda r:httpx.Response(200,json={'capabilities':['completion']})))
    with pytest.raises(AppError,match='no admite'): p.generate(AIRequest('system',[Message('user','image',b'x')]))
    p.client.close(); p.client=httpx.Client(base_url=s.ollama_base_url,transport=httpx.MockTransport(lambda r:httpx.Response(503)))
    with pytest.raises(AppError) as err: p.generate(AIRequest('system',[Message('user','text')]))
    assert err.value.status==502
    p.close()


def test_bedrock_protocol(monkeypatch):
    import boto3
    s=Settings(app_env='test',ai_provider='bedrock')
    client=boto3.client('bedrock-runtime',region_name='us-east-1',aws_access_key_id='testing',aws_secret_access_key='testing')
    monkeypatch.setattr(boto3,'client',lambda *a,**k:client)
    p=Bedrock(s)
    response={'output':{'message':{'role':'assistant','content':[{'text':'hola'}]}},'stopReason':'end_turn','usage':{'inputTokens':1,'outputTokens':1,'totalTokens':2},'metrics':{'latencyMs':5}}
    expected={'modelId':s.bedrock_model_id,'system':[{'text':'system'}],'messages':[{'role':'user','content':[{'text':'text'}]}],'inferenceConfig':{'maxTokens':s.ai_text_max_output_tokens,'temperature':s.ai_temperature}}
    with Stubber(client) as stub:
        stub.add_response('converse',response,expected)
        stub.add_client_error('converse','AccessDeniedException',expected_params=expected)
        assert p.generate(AIRequest('system',[Message('user','text')])).text=='hola'
        with pytest.raises(AppError) as err: p.generate(AIRequest('system',[Message('user','text')]))
        assert err.value.status==503
        stub.assert_no_pending_responses()
    p.close()


def test_independent_model_selection_for_ollama_and_bedrock(monkeypatch):
    s=Settings(app_env='test',
               ollama_text_model='text-model',
               ollama_vision_model='vision-model',
               ollama_structured_model='structured-model',
               bedrock_text_model_id='bedrock-text',
               bedrock_vision_model_id='bedrock-vision',
               bedrock_structured_model_id='bedrock-structured')
    seen=[]
    def handler(req):
        body=json.loads(req.content)
        seen.append((req.url.path,body.get('model'),body.get('options',{})))
        if req.url.path=='/api/show':
            return httpx.Response(200,json={'capabilities':['vision']})
        if req.url.path=='/api/tags':
            return httpx.Response(200,json={'models':[]})
        return httpx.Response(200,json={'message':{'content':'ok'}})
    ollama=Ollama(s)
    ollama.client.close()
    ollama.client=httpx.Client(base_url=s.ollama_base_url,transport=httpx.MockTransport(handler))
    assert ollama.generate(AIRequest('system',[Message('user','text')],purpose='text')).model=='text-model'
    assert ollama.generate(AIRequest('system',[Message('user','image',b'x')],purpose='vision')).model=='vision-model'
    assert ollama.generate(AIRequest('system',[Message('user','json')],purpose='structured')).model=='structured-model'
    chat_models=[entry[1] for entry in seen if entry[0]=='/api/chat']
    assert chat_models==['text-model','vision-model','structured-model']
    ollama.close()


def test_dynamo_wire_contract(monkeypatch):
    import boto3
    client=Mock(); monkeypatch.setattr(boto3,'client',lambda *a,**k:client)
    repo=DynamoRepository(Settings(app_env='test',dynamodb_endpoint_url='http://localhost:8001'))
    r=Record('owner','procedure',{'name':'test'})
    repo.commit([r],[None]); put=client.transact_write_items.call_args.kwargs['TransactItems'][0]['Put']
    assert put['Item']['pk']=={'S':'owner'} and put['ConditionExpression']=='attribute_not_exists(pk)'
    client.get_item.return_value={'Item':put['Item']}; assert repo.get('owner','procedure',r.id).id==r.id
    client.query.side_effect=[{'Items':[put['Item']],'LastEvaluatedKey':{'pk':{'S':'owner'},'sk':{'S':'x'}}},{'Items':[]}]
    assert len(repo.list('owner','procedure'))==1 and client.query.call_count==2
    assert 'ExclusiveStartKey' in client.query.call_args.kwargs
    r.version=2; repo.commit([r],[1]); assert repo.client.transact_write_items.call_args.kwargs['TransactItems'][0]['Put']['ExpressionAttributeValues']=={':v':{'N':'1'}}
    client.transact_write_items.side_effect=ClientError({'Error':{'Code':'TransactionCanceledException','Message':'conflict'}},'TransactWriteItems')
    with pytest.raises(AppError) as err: repo.commit([r],[1])
    assert err.value.status==409
    repo.close()
