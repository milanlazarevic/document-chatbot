from collections.abc import AsyncGenerator
from pathlib import Path
from uuid import uuid4

from fastapi import UploadFile
from fastapi.sse import ServerSentEvent

from langchain_core.prompts import ChatPromptTemplate
from langchain_google_genai import ChatGoogleGenerativeAI

from app.core.config import settings
from app.model.chat import ChatResponse, ChatSource
from app.repository.document_repository import DocumentRepository
from app.service.constants import PROMPT_TEMPLATE, SAVE_DIR
from app.service.document_processor import DocumentProcessor, UnsupportedFileTypeError
from functools import lru_cache
import asyncio
from langchain_classic.retrievers.document_compressors import CrossEncoderReranker
from langchain_community.cross_encoders import HuggingFaceCrossEncoder


class DocumentService:
    def __init__(
        self,
        repo: DocumentRepository,
        processor: DocumentProcessor | None = None,
    ):
        self.repo = repo
        self.processor = processor if processor is not None else DocumentProcessor()

    def _sse(self, event: str, data: dict[str, object]) -> ServerSentEvent:
        return ServerSentEvent(event=event, data=data)

    def _progress(self, name: str, stage: str, percent: int) -> ServerSentEvent:
        return self._sse(
            "progress", {"fileName": name, "stage": stage, "percent": percent}
        )

    def _error(self, name: str, message: str) -> ServerSentEvent:
        return self._sse("error", {"fileName": name, "message": message})

    @lru_cache(maxsize=1)
    def _get_reranker(self) -> CrossEncoderReranker:
        """Load the cross-encoder once per process, not per request."""
        cross_encoder = HuggingFaceCrossEncoder(model_name="BAAI/bge-reranker-v2-m3")
        return CrossEncoderReranker(model=cross_encoder, top_n=settings.K)

    async def answer_question(self, message: str) -> ChatResponse:
        fetch_limit = max(settings.K * 4, 20)
        matches = await self.repo.search(message, limit=fetch_limit)
        if not matches:
            return ChatResponse(
                answer="I couldn't find a relevant passage in the indexed documents.",
                sources=[],
            )

        candidate_docs = [doc for doc, _ in matches]
        reranked_docs = await asyncio.to_thread(
            self._get_reranker().compress_documents, candidate_docs, message
        )
        if not reranked_docs:
            reranked_docs = candidate_docs[: settings.K]

        context_text = "\n\n---\n\n".join(doc.page_content for doc in reranked_docs)

        prompt_template = ChatPromptTemplate.from_template(PROMPT_TEMPLATE)
        prompt = prompt_template.format(context=context_text, question=message)

        llm = ChatGoogleGenerativeAI(
            model=settings.GEMINI_MODEL,
            google_api_key=settings.GEMINI_API_KEY,
        )
        response = await llm.ainvoke(prompt)

        return ChatResponse(
            answer=response.text,
            sources=[
                ChatSource(
                    file=doc.metadata["filename"],
                    page=int(doc.metadata["page"]),
                    text=doc.page_content,
                )
                for doc in reranked_docs
            ],
        )

    async def clear_index(self) -> None:
        await self.repo.clear()

    async def _process_file(
        self,
        file: UploadFile,
        completed: list[dict[str, object]],
    ) -> AsyncGenerator[ServerSentEvent, None]:
        name = Path(file.filename).name

        try:
            ext = self.processor.validate_extension(name)
        except UnsupportedFileTypeError as exc:
            yield self._error(name, str(exc))
            return

        doc_id = uuid4().hex
        target = SAVE_DIR / f"{doc_id}.{ext}"

        yield self._progress(name, "uploading", 0)
        size = await self.processor.save_file(file, target)
        yield self._progress(name, "uploading", 100)

        yield self._progress(name, "parsing", 0)
        try:
            pages = await self.processor.parse(target, ext)
        except Exception as exc:
            target.unlink(missing_ok=True)
            yield self._error(name, f"Parse failed: {exc}")
            return
        yield self._progress(name, "parsing", 100)

        yield self._progress(name, "indexing", 0)
        try:
            await self.repo.add_document(doc_id, name, pages)
        except Exception as exc:
            yield self._error(name, f"Index failed: {exc}")
            return
        yield self._progress(name, "indexing", 100)

        doc = {
            "id": doc_id,
            "name": name,
            "pageCount": len(pages),
            "sizeBytes": size,
        }
        completed.append(doc)
        yield self._sse("document_ready", doc)

    async def upload_docs(
        self,
        files: list[UploadFile],
    ) -> AsyncGenerator[ServerSentEvent, None]:
        completed: list[dict[str, object]] = []

        for file in files:
            async for event in self._process_file(file, completed):
                yield event

        yield self._sse("complete", {"documents": completed})
