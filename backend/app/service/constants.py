from pathlib import Path
from app.core.config import settings

SAVE_DIR = Path(settings.UPLOAD_DIR)
ALLOWED_EXTENSIONS = frozenset({"pdf", "docx"})
CHUNK_SIZE = 1024 * 1024

PROMPT_TEMPLATE = """Answer the question based only on the following context:

{context}

---

Answer the question based on the above context: {question}
"""
