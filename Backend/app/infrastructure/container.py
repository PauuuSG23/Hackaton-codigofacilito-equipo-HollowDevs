from app.adapters.outbound.ai import Ollama, Bedrock, FakeAI
from app.adapters.outbound.persistence import MemoryRepository, SQLiteRepository, DynamoRepository
from app.application.services import Services

AI_FACTORIES={'ollama':Ollama,'bedrock':Bedrock,'fake':FakeAI}
DB_FACTORIES={'memory':lambda s:MemoryRepository(),'sqlite':lambda s:SQLiteRepository(s.database_url),'dynamodb':DynamoRepository}


class Container:
    def __init__(self,s):
        names=[s.ai_text_provider or s.ai_provider,s.ai_vision_provider or s.ai_provider,s.ai_structured_provider or s.ai_provider]
        self.providers={n:AI_FACTORIES[n](s) for n in set(names)}
        self.repo=DB_FACTORIES[s.database_provider](s)
        self.services=Services(self.repo,*(self.providers[n] for n in names),s.ai_context_max_messages)

    def close(self):
        for p in self.providers.values(): p.close()
        self.repo.close()
