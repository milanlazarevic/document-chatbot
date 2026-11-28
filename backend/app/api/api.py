from fastapi import APIRouter, Depends, File, UploadFile
from fastapi.sse import EventSourceResponse

from app.dependency.services import get_document_service
from app.core.config import settings
from app.model.chat import ChatRequest, ChatResponse
from app.service.document_service import DocumentService

api_router = APIRouter()


@api_router.get("/info")
async def info():
    return {
        "project_name": settings.PROJECT_NAME,
        "frontend": settings.CORS_ORIGIN,
    }


@api_router.post("/documents", response_class=EventSourceResponse)
async def upload_documents(
    files: list[UploadFile] = File,
    service: DocumentService = Depends(get_document_service),
):
    async for event in service.upload_docs(files):
        yield event


@api_router.post("/chat", response_model=ChatResponse)
async def chat(
    request: ChatRequest,
    service: DocumentService = Depends(get_document_service),
):
    return await service.answer_question(request.message)


@api_router.delete("/documents/index", status_code=204)
async def clear_document_index(
    service: DocumentService = Depends(get_document_service),
) -> None:
    await service.clear_index()
