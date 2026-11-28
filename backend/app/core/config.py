from pydantic_settings import BaseSettings
from pydantic_settings import SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env")

    PROJECT_NAME: str = "Document Chatbot"

    CORS_ORIGIN: str
    UPLOAD_DIR: str

    CHROMA_PERSIST_DIR: str = "./data/chroma"
    CHROMA_COLLECTION: str = "documents"
    EMBEDDING_MODEL: str = "all-mpnet-base-v2"
    CHUNK_SIZE: int = 300
    CHUNK_OVERLAP: int = 100
    GEMINI_API_KEY: str
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    K: int = 8


settings = Settings()
