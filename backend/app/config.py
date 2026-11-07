from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict


ROOT_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    database_url: str = ""
    gemini_api_key: str = ""
    google_api_key: str = ""
    gemini_chat_model: str = "gemini-3.8-flash"
    gemini_fallback_chat_model: str = "gemini-3.1-flash-lite"
    gemini_request_timeout_ms: int = 45000
    reading_max_concurrent: int = 2
    gemini_embedding_model: str = "gemini-embedding-001"
    embedding_provider: str = "local"
    chroma_collection: str = "tarot_rag_reader"
    tarot_source_pdf: str = ""
    tarot_source_text: str = ""
    frontend_origin: str = "http://localhost:5173"

    model_config = SettingsConfigDict(
        env_file=ROOT_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def knowledge_base_path(self) -> Path:
        return ROOT_DIR / "knowledge_base" / "tarot_cards.zh.json"

    @property
    def vector_store_path(self) -> Path:
        return ROOT_DIR / "vector_store" / "chroma"

    @property
    def prompt_path(self) -> Path:
        return ROOT_DIR / "prompts" / "tarot_reader_system.zh.md"

    @property
    def active_gemini_api_key(self) -> str:
        return self.gemini_api_key or self.google_api_key


@lru_cache
def get_settings() -> Settings:
    return Settings()
