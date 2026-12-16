"""Configuration. Every value comes from the environment; nothing is hardcoded."""

from functools import lru_cache

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Service configuration.

    The service is internal-only: it trusts the Rust API, which has already verified the user's
    bearer token and resolved the account id. `service_token` authenticates that hop.
    """

    model_config = SettingsConfigDict(env_prefix="KINETIQ_AGENT_", env_file=".env", extra="ignore")

    model: str = Field(default="anthropic:claude-opus-5-5", description="Pydantic AI model string")
    rust_api_url: str = Field(default="http://127.0.0.1:8080", description="Rust API base URL")
    service_token: SecretStr = Field(default=SecretStr(""), description="Shared secret for the Rust API")
    contract_version: int = Field(default=1, description="Internal contract version this service speaks")
    request_timeout_seconds: float = Field(default=30.0, description="Timeout for Rust tool calls")
    max_history_messages: int = Field(default=40, description="Trim conversation history beyond this")


@lru_cache
def get_settings() -> Settings:
    return Settings()
