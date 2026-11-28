from __future__ import annotations

import asyncio
import logging
from typing import Iterable

import chromadb
from chromadb.config import Settings as ChromaSettings
from langchain_chroma import Chroma
from langchain_core.documents import Document as LangchainDocument
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter

logger = logging.getLogger(__name__)


class DocumentIndexError(Exception):
    """Raised when indexing chunks into the vector store fails."""


class DocumentRepository:
    def __init__(
        self,
        *,
        persist_dir: str,
        collection: str,
        embedding_model: str,
        chunk_size: int,
        chunk_overlap: int,
    ) -> None:
        self._embeddings = HuggingFaceEmbeddings(model_name=embedding_model)
        self._splitter = RecursiveCharacterTextSplitter(
            chunk_size=chunk_size,
            chunk_overlap=chunk_overlap,
            length_function=len,
            add_start_index=True,
        )
        client = chromadb.PersistentClient(
            path=persist_dir,
            settings=ChromaSettings(anonymized_telemetry=False),
        )
        self._db = Chroma(
            client=client,
            collection_name=collection,
            embedding_function=self._embeddings,
        )
        logger.info(
            "Chroma ready (dir=%s, collection=%s, model=%s)",
            persist_dir,
            collection,
            embedding_model,
        )

    async def add_document(
        self,
        doc_id: str,
        name: str,
        pages: Iterable[tuple[int, str]],
    ) -> int:
        """Chunk, embed and store every page. Returns number of chunks stored."""
        chunks = self._chunk(doc_id, name, pages)
        if not chunks:
            return 0

        ids = [c.metadata["chunk_id"] for c in chunks]
        try:
            await asyncio.to_thread(self._db.add_documents, chunks, ids=ids)
        except Exception as exc:
            raise DocumentIndexError(f"Failed to index '{name}': {exc}") from exc

        logger.info("Indexed %d chunks for %s (%s)", len(chunks), name, doc_id)
        return len(chunks)

    async def delete_document(self, doc_id: str) -> None:
        """Remove every chunk belonging to a document. Best-effort."""

        def _run() -> None:
            stored = self._db.get(where={"doc_id": doc_id})
            if stored["ids"]:
                self._db.delete(ids=stored["ids"])

        try:
            await asyncio.to_thread(_run)
            logger.info("Deleted chunks for %s", doc_id)
        except Exception as exc:
            logger.warning("Failed to delete chunks for %s: %s", doc_id, exc)

    async def clear(self) -> None:
        """Remove all indexed document chunks."""

        def _run() -> int:
            ids = self._db.get()["ids"]
            if ids:
                self._db.delete(ids=ids)
            return len(ids)

        deleted_count = await asyncio.to_thread(_run)
        logger.info("Cleared %d indexed chunks", deleted_count)

    async def search(
        self, query: str, *, limit: int = 4
    ) -> list[tuple[LangchainDocument, float]]:
        """Return the closest indexed chunks for a query."""
        return await asyncio.to_thread(
            self._db.similarity_search_with_relevance_scores,
            query,
            k=limit,
        )

    def _chunk(
        self,
        doc_id: str,
        name: str,
        pages: Iterable[tuple[int, str]],
    ) -> list[LangchainDocument]:
        docs: list[LangchainDocument] = []
        for page_num, text in pages:
            if not text or not text.strip():
                continue
            for idx, chunk in enumerate(self._splitter.split_text(text)):
                docs.append(
                    LangchainDocument(
                        page_content=chunk,
                        metadata={
                            "doc_id": doc_id,
                            "filename": name,
                            "page": page_num,
                            "chunk_id": f"{doc_id}:{page_num}:{idx}",
                        },
                    )
                )
        return docs
