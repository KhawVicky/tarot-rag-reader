# Findings

## Existing architecture

- Frontend: React 19 + TypeScript + Vite + Tailwind; routes are declared in `frontend/src/main.tsx`.
- Backend: FastAPI in `backend/app/main.py`; RAG uses ChromaDB in `backend/app/rag/vector_store.py`.
- Chunking: catalog creates 3 chunks per tarot card (`general`, `orientation`, `symbolic_links`); text/PDF uses `split_text` with 900-character max and 120-character overlap.
- Embedding: `.env` currently sets `EMBEDDING_PROVIDER=local`; `LocalHashEmbeddingFunction` creates 768-dimensional normalized vectors. Gemini embedding is optional.
- Existing Chroma data is present under `vector_store/chroma`.

## Developer visualization direction

- Keep the midnight / pale gold / oracle purple visual system in the standalone artifact.
- The product frontend should not expose a RAG debug page or navigation entry.
- The selected point/chunk reveals full text and metadata; the embedding panel shows the vector preview, statistics and deterministic 2D projection.
- Regenerate with `python scripts\\generate_rag_visualization.py`; the template is `scripts\\rag_visualization.html.tmpl`.

## Render deployment findings (2026-10-31)

- The app is a Vite React frontend plus a FastAPI backend; `frontend/src/api.ts` currently defaults to `http://localhost:8000` and needs a production API base.
- Backend settings resolve paths from the repository root, while `vector_store/` is ignored by `.gitignore`; a clean deployment cannot rely on the local Chroma files being present.
- The app does not currently persist user readings server-side; the local vector index can be rebuilt from the tracked card catalog during deployment. Optional extracted source text is ignored and must be handled separately if full source-text RAG is required.
- Render Free supports a free static site and free Python web service, but the web service sleeps after 15 minutes idle and loses local filesystem changes on restart/redeploy. This is acceptable for a low-traffic trial if index creation is deterministic.
- The current workspace has no `.git` directory, so a hosted Git deployment cannot start until the project is available in a Git provider or another supported source path.
