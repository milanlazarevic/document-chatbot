from typing import Annotated
from fastapi import Depends, Request

from app.repository.document_repository import DocumentRepository
from app.service.document_service import DocumentService


def get_document_repository(request: Request) -> DocumentRepository:
    return request.app.state.document_repo


DocumentRepositoryDep = Annotated[DocumentRepository, Depends(get_document_repository)]


def get_document_service(repo: DocumentRepositoryDep) -> DocumentService:
    return DocumentService(repo)
