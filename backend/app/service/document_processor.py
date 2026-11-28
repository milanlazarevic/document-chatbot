import asyncio
from pathlib import Path

from docx import Document as DocxDocument
from fastapi import UploadFile
from pypdf import PdfReader

from app.service.constants import ALLOWED_EXTENSIONS, CHUNK_SIZE


class UnsupportedFileTypeError(Exception):
    def __init__(self, ext: str):
        self.ext = ext
        super().__init__(f"Unsupported file type: {ext}")


class DocumentProcessor:
    def validate_extension(self, filename: str) -> str:
        ext = Path(filename).suffix.lower().lstrip(".")
        if ext not in ALLOWED_EXTENSIONS:
            raise UnsupportedFileTypeError(ext)
        return ext

    async def save_file(self, file: UploadFile, target: Path) -> int:
        size = 0
        with target.open("wb") as buffer:
            while chunk := await file.read(CHUNK_SIZE):
                buffer.write(chunk)
                size += len(chunk)
        return size

    async def parse(self, target: Path, ext: str) -> list[tuple[int, str]]:
        """Extract page-level text without blocking the event loop."""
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
