from collections.abc import AsyncGenerator
import asyncio
from uuid import uuid4

from docx import Document as DocxDocument
from fastapi import UploadFile
from fastapi.sse import ServerSentEvent
from pypdf import PdfReader
from pathlib import Path
from .constants import ALLOWED_EXTENSIONS, CHUNK_SIZE, SAVE_DIR, PROMPT_TEMPLATE
from app.core.config import settings
from langchain_google_genai import ChatGoogleGenerativeAI

from app.model.chat import ChatResponse, ChatSource
from app.repository.document_repository import DocumentRepository
from langchain_core.prompts import ChatPromptTemplate


class UnsupportedFileTypeError(Exception):
    def __init__(self, ext: str):
        self.ext = ext
        super().__init__(f"Unsupported file type: {ext}")


class DocumentService:
    def __init__(self, repo: DocumentRepository):
        self.repo = repo

    def _validate_extension(self, filename: str) -> str:
        ext = Path(filename).suffix.lower().lstrip(".")
        if ext not in ALLOWED_EXTENSIONS:
            raise UnsupportedFileTypeError(ext)
        return ext

    def _sse(self, event: str, data: dict[str, object]) -> ServerSentEvent:
        return ServerSentEvent(event=event, data=data)

    def _progress(self, name: str, stage: str, percent: int) -> ServerSentEvent:
        return self._sse(
            "progress", {"fileName": name, "stage": stage, "percent": percent}
        )

    def _error(self, name: str, message: str) -> ServerSentEvent:
        return self._sse("error", {"fileName": name, "message": message})

    async def answer_question(self, message: str) -> ChatResponse:
        matches = await self.repo.search(message)
        if not matches:
            return ChatResponse(
                answer="I couldn't find a relevant passage in the indexed documents.",
                sources=[],
            )
        context_text = "\n\n---\n\n".join([doc.page_content for doc, _score in matches])
        prompt_template = ChatPromptTemplate.from_template(PROMPT_TEMPLATE)
        prompt = prompt_template.format(context=context_text, question=message)

        llm = ChatGoogleGenerativeAI(
            model=settings.GEMINI_MODEL,
            temperature=0.3,
            google_api_key=settings.GEMINI_API_KEY,
        )
        response = llm.invoke(prompt)

        return ChatResponse(
            answer=response.text,
            sources=[
                ChatSource(
                    file=match.metadata["filename"],
                    page=int(match.metadata["page"]),
                )
                for match, _ in matches
            ],
        )

    async def clear_index(self) -> None:
        await self.repo.clear()

    async def _save_file(self, file: UploadFile, target: Path) -> int:
        size = 0
        with target.open("wb") as buf:
            while chunk := await file.read(CHUNK_SIZE):
                buf.write(chunk)
                size += len(chunk)
        return size

    async def _parse(self, target: Path, ext: str) -> list[tuple[int, str]]:
        """Extract page-level text. Runs the blocking parsers off the event loop."""
        return await asyncio.to_thread(self._parse_sync, target, ext)

    def _parse_sync(self, target: Path, ext: str) -> list[tuple[int, str]]:
        if ext == "pdf":
            return self._parse_pdf(target)
        if ext == "docx":
            return self._parse_docx(target)
        raise UnsupportedFileTypeError(ext)

    def _parse_pdf(self, target: Path) -> list[tuple[int, str]]:
        reader = PdfReader(str(target))
        pages: list[tuple[int, str]] = []
        for page_num, page in enumerate(reader.pages, start=1):
            try:
                text = page.extract_text() or ""
            except Exception:
                text = ""
            pages.append((page_num, text))
        return pages

    def _parse_docx(self, target: Path) -> list[tuple[int, str]]:
        doc = DocxDocument(str(target))
        text = "\n".join(p.text for p in doc.paragraphs if p.text.strip())
        return [(1, text)] if text else []

    async def _index(
        self, pages: list[tuple[int, str]], name: str, doc_id: str
    ) -> None:
        await self.repo.add_document(doc_id, name, pages)

    async def _process_file(
        self,
        file: UploadFile,
        completed: list[dict[str, object]],
    ) -> AsyncGenerator[ServerSentEvent, None]:
        name = Path(file.filename).name

        try:
            ext = self._validate_extension(name)
        except UnsupportedFileTypeError as exc:
            yield self._error(name, str(exc))
            return

        doc_id = uuid4().hex
        target = SAVE_DIR / f"{doc_id}.{ext}"

        yield self._progress(name, "uploading", 0)
        size = await self._save_file(file, target)
        yield self._progress(name, "uploading", 100)

        yield self._progress(name, "parsing", 0)
        try:
            pages = await self._parse(target, ext)
        except Exception as exc:
            target.unlink(missing_ok=True)
            yield self._error(name, f"Parse failed: {exc}")
            return
        yield self._progress(name, "parsing", 100)

        yield self._progress(name, "indexing", 0)
        try:
            await self._index(pages, name, doc_id)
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
