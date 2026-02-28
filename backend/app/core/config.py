from enum import Enum
from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class DeploymentMode(str, Enum):
    SAAS = "saas"
    ONPREM = "onprem"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Deployment
    deployment_mode: DeploymentMode = DeploymentMode.ONPREM
    debug: bool = False

    # Backend
    backend_host: str = "0.0.0.0"
    backend_port: int = 8000
    secret_key: str = "change-me-in-production"
    allowed_origins: str = "http://localhost:3000,http://localhost:5173"

    # Database
    database_url: str = "postgresql+asyncpg://docai:docai@localhost:5432/docai"

    # Redis
    redis_url: str = "redis://localhost:6379/0"

    # S3 / MinIO
    s3_endpoint_url: str = "http://localhost:9000"
    s3_access_key: str = "minioadmin"
    s3_secret_key: str = "minioadmin"
    s3_bucket_name: str = "docai-documents"
    s3_region: str = "us-east-1"

    # Elasticsearch
    elasticsearch_url: str = "http://localhost:9200"

    # LLM
    llm_provider: str = "anthropic"
    llm_model: str = "claude-sonnet-4-20250514"
    llm_api_key: str = ""
    llm_api_base: str = ""
    llm_temperature: float = 0.1
    llm_max_tokens: int = 4096

    # JWT
    jwt_access_token_expire_minutes: int = 15
    jwt_refresh_token_expire_days: int = 30
    jwt_algorithm: str = "HS256"

    @property
    def cors_origins(self) -> list[str]:
        return [o.strip() for o in self.allowed_origins.split(",")]

    @property
    def is_saas(self) -> bool:
        return self.deployment_mode == DeploymentMode.SAAS


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings: Settings = Field(default_factory=get_settings)  # type: ignore[assignment]


def _init_settings() -> Settings:
    return get_settings()


settings = _init_settings()
