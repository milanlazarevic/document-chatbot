# Document Chatbot

A full-stack demo application for uploading documents and asking questions about their contents. The backend extracts text from PDF and DOCX files, stores searchable chunks in a local Chroma vector database, and uses the Gemini API to generate answers with source references.

## Requirements

- Python 3.12 or later
- Node.js and npm
- A Google Gemini API key

## Run locally

Run the backend and frontend in separate terminals.

### Backend

From the repository root, create and activate a virtual environment, install the Python dependencies, and create the local environment file:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

Open `backend/.env` and set `GEMINI_API_KEY` to your Google Gemini API key. The example file also contains the default CORS origin and local storage settings; keep `CORS_ORIGIN` set to `http://localhost:5173` when using the frontend's default development server.

Start the API from the `backend` directory:

```powershell
uvicorn app.main:app --reload
```

The API is available at `http://localhost:8000`. Interactive API documentation is available at `http://localhost:8000/docs`.

### Frontend

In another terminal, from the repository root:

```powershell
cd frontend
Copy-Item .env.example .env
```

Edit `frontend/.env` and set the backend URL:

```env
VITE_APP_BACKEND_URL=http://localhost:8000
```

Install the JavaScript dependencies and start the Vite development server:

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`.

## Using the application

1. Upload PDF or DOCX files from the home page.
2. Wait for the backend to extract, split, and index the document text.
3. Open the chat page and ask questions about the indexed content.
4. Answers include source filenames and page numbers when available.

The first backend startup may take longer while the Hugging Face embedding model is downloaded. Uploaded files and the Chroma index are stored under `backend/data/` by default.

## Project structure

```text
backend/
  app/
    api/          FastAPI routes for info, document upload, chat, and index clearing
    core/         Environment-based application settings
    dependency/   FastAPI dependency providers
    model/        Pydantic request and response models
    repository/   Chroma vector-store access, embeddings, chunking, and search
    service/      Document parsing, indexing, and Gemini-backed answers
  data/           Local uploads and persistent Chroma data (created at runtime)
  .env.example    Backend environment variable template
  requirements.txt
  pyproject.toml
  uv.lock

frontend/
  src/
    api/          HTTP requests, API paths, and Server-Sent Events parsing
    components/   Reusable upload, progress, layout, and chat UI components
    hooks/        Chat mutations and document upload state
    lib/          File validation and size formatting helpers
    models/       TypeScript data and event types
    pages/        Home/upload and chat screens
    App.tsx       Routes and shared application providers
    main.tsx      React application entry point
  .env.example    Frontend backend URL template
  package.json    Scripts and JavaScript dependencies
```

## Backend API

- `GET /api/info` returns basic application information.
- `POST /api/documents` uploads documents and streams processing progress.
- `POST /api/chat` answers a question using the indexed documents.
- `DELETE /api/documents/index` clears the current document index.

## Useful frontend commands

Run these from `frontend/`:

```powershell
npm run build
npm run lint
```
