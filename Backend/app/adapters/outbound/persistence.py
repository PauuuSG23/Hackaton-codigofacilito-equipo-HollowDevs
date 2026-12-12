from copy import deepcopy
from dataclasses import asdict
import json
from pathlib import Path
from threading import RLock
from sqlalchemy import create_engine, MetaData, Table, Column, String, Integer, Text, select, insert, update, delete, event
from sqlalchemy.exc import IntegrityError
from sqlalchemy.pool import StaticPool
from app.domain.model import Record, AppError


def conflict():
    return AppError('CONFLICT', 'El recurso cambió. Actualiza e intenta nuevamente.', 409)


class MemoryRepository:
    def __init__(self):
        self.records = {}
        self.lock = RLock()

    def get(self, owner, kind, id):
        with self.lock:
            return deepcopy(self.records.get((owner, kind, id)))

    def list(self, owner, kind):
        with self.lock:
            return deepcopy([r for (o,k,_),r in self.records.items() if o == owner and k == kind])

    def commit(self, records, expected, deletes=None):
        with self.lock:
            for r, v in zip(records, expected, strict=True):
                old = self.records.get((r.owner,r.kind,r.id))
                if (old.version if old else None) != v:
                    raise conflict()
            for r in deletes or []:
                old = self.records.get((r.owner,r.kind,r.id))
                if not old or old.version != r.version:
                    raise conflict()
            for r in records:
                self.records[(r.owner,r.kind,r.id)] = deepcopy(r)
            for r in deletes or []:
                del self.records[(r.owner,r.kind,r.id)]

    def ready(self): return True
    def close(self): pass


metadata = MetaData()
resources = Table('resources', metadata, Column('owner', String(64), primary_key=True),
                  Column('kind', String(64), primary_key=True), Column('id', String(64), primary_key=True),
                  Column('version', Integer, nullable=False), Column('payload', Text, nullable=False))


class SQLiteRepository:
    def __init__(self, url):
        if url.startswith('sqlite:///') and ':memory:' not in url:
            Path(url.removeprefix('sqlite:///')).parent.mkdir(parents=True, exist_ok=True)
        kwargs = {'connect_args': {'check_same_thread': False, 'timeout': 10}}
        if ':memory:' in url: kwargs['poolclass'] = StaticPool
        self.engine = create_engine(url, **kwargs)
        @event.listens_for(self.engine, 'connect')
        def pragmas(connection, _):
            cursor = connection.cursor()
            cursor.execute('PRAGMA foreign_keys=ON')
            cursor.execute('PRAGMA journal_mode=WAL')
            cursor.close()
        metadata.create_all(self.engine)

    def get(self, owner, kind, id):
        with self.engine.connect() as c:
            row = c.execute(select(resources.c.payload).where(resources.c.owner==owner, resources.c.kind==kind, resources.c.id==id)).scalar_one_or_none()
            return Record(**json.loads(row)) if row else None

    def list(self, owner, kind):
        with self.engine.connect() as c:
            rows = c.execute(select(resources.c.payload).where(resources.c.owner==owner, resources.c.kind==kind)).scalars()
            return [Record(**json.loads(row)) for row in rows]

    def commit(self, records, expected, deletes=None):
        try:
            with self.engine.begin() as c:
                for r,v in zip(records,expected,strict=True):
                    values = dict(owner=r.owner,kind=r.kind,id=r.id,version=r.version,payload=json.dumps(asdict(r),ensure_ascii=False))
                    if v is None: c.execute(insert(resources).values(**values))
                    elif c.execute(update(resources).where(resources.c.owner==r.owner,resources.c.kind==r.kind,resources.c.id==r.id,resources.c.version==v).values(**values)).rowcount != 1: raise conflict()
                for r in deletes or []:
                    if c.execute(delete(resources).where(resources.c.owner==r.owner,resources.c.kind==r.kind,resources.c.id==r.id,resources.c.version==r.version)).rowcount != 1: raise conflict()
        except IntegrityError as e: raise conflict() from e

    def ready(self):
        with self.engine.connect() as c: c.execute(select(resources.c.id).limit(1))
        return True

    def close(self): self.engine.dispose()


class DynamoRepository:
    def __init__(self, settings):
        import boto3
        from botocore.config import Config
        args = dict(region_name=settings.dynamodb_region, config=Config(connect_timeout=5,read_timeout=15,retries={'total_max_attempts':3}))
        if settings.dynamodb_endpoint_url:
            args.update(endpoint_url=settings.dynamodb_endpoint_url, aws_access_key_id='local',aws_secret_access_key='local')
        self.client = boto3.client('dynamodb', **args)
        self.table = settings.dynamodb_table_name

    def key(self, owner, kind, id): return {'pk': {'S': owner}, 'sk': {'S': f'{kind}#{id}'}}
    def get(self, owner, kind, id):
        item = self.client.get_item(TableName=self.table,Key=self.key(owner,kind,id),ConsistentRead=True).get('Item')
        return Record(**json.loads(item['payload']['S'])) if item else None

    def list(self, owner, kind):
        args = dict(TableName=self.table,KeyConditionExpression='pk = :p AND begins_with(sk, :s)',ExpressionAttributeValues={':p':{'S':owner},':s':{'S':kind+'#'}},ConsistentRead=True)
        result = []
        while True:
            page = self.client.query(**args)
            result.extend(Record(**json.loads(item['payload']['S'])) for item in page['Items'])
            if not page.get('LastEvaluatedKey'): return result
            args['ExclusiveStartKey'] = page['LastEvaluatedKey']

    def commit(self, records, expected, deletes=None):
        from botocore.exceptions import ClientError
        items = []
        for r,v in zip(records,expected,strict=True):
            payload=json.dumps(asdict(r),ensure_ascii=False)
            if len(payload.encode()) > 350000: raise AppError('RESOURCE_TOO_LARGE','El recurso supera el límite permitido.',413)
            put = dict(TableName=self.table,Item={**self.key(r.owner,r.kind,r.id),'version':{'N':str(r.version)},'payload':{'S':payload}})
            if v is None: put['ConditionExpression']='attribute_not_exists(pk)'
            else: put.update(ConditionExpression='#v = :v',ExpressionAttributeNames={'#v':'version'},ExpressionAttributeValues={':v':{'N':str(v)}})
            items.append({'Put':put})
        for r in deletes or []:
            items.append({'Delete':dict(TableName=self.table,Key=self.key(r.owner,r.kind,r.id),ConditionExpression='#v = :v',ExpressionAttributeNames={'#v':'version'},ExpressionAttributeValues={':v':{'N':str(r.version)}})})
        if not items: return
        if len(items)>100: raise AppError('TRANSACTION_LIMIT','Demasiados registros para una operación.',409)
        try: self.client.transact_write_items(TransactItems=items)
        except ClientError as e:
            if e.response['Error']['Code'] in {'TransactionCanceledException','ConditionalCheckFailedException'}: raise conflict() from e
            raise

    def ready(self): return self.client.describe_table(TableName=self.table)['Table']['TableStatus']=='ACTIVE'
    def close(self): self.client.close()
