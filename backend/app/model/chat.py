from pydantic import BaseModel, Field, field_validator


class ChatRequest(BaseModel):
    message: str = Field(min_length=1)

    @field_validator("message")
    @classmethod
    def strip_message(cls, message: str) -> str:
        normalized = message.strip()
        if not normalized:
            raise ValueError("Message cannot be empty.")
        return normalized


class ChatSource(BaseModel):
    file: str
    page: int
    text: str


class ChatResponse(BaseModel):
    answer: str
    sources: list[ChatSource]
