from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    PROJECT_NAME: str = "Document Chatbot"

    CORS_ORIGIN: str

    class Config:
        env_file = ".env"


settings = Settings()
