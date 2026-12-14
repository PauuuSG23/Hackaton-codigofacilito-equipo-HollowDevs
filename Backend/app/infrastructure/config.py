from typing import Literal
from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file='.env', extra='ignore')
    app_env: Literal['development','test','production'] = 'development'
    ai_provider: str = 'ollama'
    ai_text_provider: str = ''
    ai_vision_provider: str = ''
    ai_structured_provider: str = ''
    ollama_base_url: str = 'http://localhost:11434'
    ollama_model: str = 'qwen2.5vl:3b'
    ollama_text_model: str = ''
    ollama_vision_model: str = ''
    ollama_structured_model: str = ''
    aws_region: str = 'us-east-1'
    bedrock_model_id: str = 'us.amazon.nova-2-lite-v1:0'
    bedrock_text_model_id: str = ''
    bedrock_vision_model_id: str = ''
    bedrock_structured_model_id: str = ''
    ai_temperature: float = Field(.3, ge=0, le=1)
    ai_max_output_tokens: int = Field(2048, ge=1, le=8192)
    ai_text_max_output_tokens: int = Field(1024, ge=128, le=4096)
    ai_vision_max_output_tokens: int = Field(2048, ge=128, le=4096)
    ai_structured_max_output_tokens: int = Field(1024, ge=128, le=4096)
    ai_repeat_penalty: float = Field(1.1, ge=1.0, le=2.0)
    ai_top_p: float = Field(0.9, ge=0.1, le=1.0)
    ai_top_k: int = Field(40, ge=1, le=100)
    ai_timeout_seconds: float = Field(120, gt=0, le=300)
    ai_max_retries: int = Field(2, ge=0, le=3)
    ai_max_concurrent_requests: int = Field(2, ge=1, le=32)
    ai_context_max_messages: int = Field(20, ge=2, le=40)
    database_provider: str = 'sqlite'
    database_url: str = 'sqlite:///./data/incluia.db'
    dynamodb_region: str = 'us-east-1'
    dynamodb_table_name: str = 'incluia'
    dynamodb_endpoint_url: str = ''
    cors_allowed_origins: list[str] = ['http://localhost:5173']
    session_secret: str = ''
    session_ttl_seconds: int = Field(86400, ge=60)
    max_image_size_mb: int = Field(5, ge=1, le=10)
    max_image_dimension: int = Field(4096, ge=64, le=8192)
    max_text_length: int = Field(10000, ge=100, le=20000)
    rate_limit_requests: int = Field(30, ge=1)
    rate_limit_window_seconds: int = Field(60, ge=1)
    enable_swagger: bool = True

    @model_validator(mode='after')
    def validate_settings(self):
        providers = {self.ai_provider, self.ai_text_provider or self.ai_provider,
                     self.ai_vision_provider or self.ai_provider, self.ai_structured_provider or self.ai_provider}
        if not providers <= {'ollama','bedrock','fake'} or self.database_provider not in {'sqlite','dynamodb','memory'}:
            raise ValueError('Proveedor no registrado')
        if self.app_env == 'production':
            if 'fake' in providers or self.database_provider == 'memory' or len(self.session_secret) < 32:
                raise ValueError('Configuración de producción insegura')
            if '*' in self.cors_allowed_origins or any(not s.startswith('https://') for s in self.cors_allowed_origins):
                raise ValueError('CORS requiere orígenes HTTPS explícitos')
        return self
