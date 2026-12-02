# Tarot RAG Reader

Tarot RAG Reader is a Chinese-language web application for interactive tarot readings. It combines a 78-card deck with AI-generated interpretations grounded in a card knowledge base and optional reference material.

Users can draw cards from an animated deck or enter their own cards, choose a spread, and ask a question. The reading brings the cards together in the context of the question and their positions.

## Features

- **Interactive deck:** Shuffle and draw from 78 cards, each with a randomly selected upright or reversed orientation.
- **Four spreads:** Single card, three cards, past / present / future, and situation / challenge / advice.
- **Manual card entry:** Choose cards and orientations directly, with Rider–Waite–Smith card images.
- **AI-assisted readings:** Receive a direct response and a combined interpretation based on the selected cards and question.
- **Reference-based context:** Use card meanings, orientations, relevant source passages, and useful connections between suits and numbers.
- **Anonymous reading history:** Save and revisit readings per browser when PostgreSQL is configured. Records are paginated, and entries older than 90 days are removed when history is read or a new reading is saved.
- **Responsive interaction:** Use the card fan on desktop or touch screens, with animated shuffling and reduced-motion fallbacks.

## Tech Stack

| Area | Technologies |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, Tailwind CSS |
| Animation | Three.js, React Three Fiber, GSAP |
| Backend | Python, FastAPI, Pydantic, Uvicorn |
| AI | Google Gemini API |
| Storage | PostgreSQL, psycopg |
| RAG tooling | ChromaDB, local hash embeddings or Gemini embeddings |

## How Retrieval Works

The backend starts with a structured catalog containing meanings for all 78 cards. If a text or PDF reference is configured, it selects relevant passages alongside the chosen cards, positions, and orientations. The retrieved context is included in the prompt used to generate the reading.

The current reading path uses structured matching and keyword scoring. ChromaDB and embeddings are available for indexing and developer visualization; the reading request itself does not currently perform vector similarity search.

## Getting Started

### Requirements

- Python 3.10 or newer
- Node.js 20 or newer
- A Gemini API key
- PostgreSQL is optional and is needed only for saved reading history

### 1. Configure the environment

Copy `.env.example` to `.env` in the project root and set `GEMINI_API_KEY`.

```powershell
# Windows PowerShell
Copy-Item .env.example .env
```

```bash
# macOS / Linux
cp .env.example .env
```

Optional settings include `DATABASE_URL` for reading history and `TAROT_SOURCE_TEXT` or `TAROT_SOURCE_PDF` for your own reference material. Use an absolute path for a reference file. The reference material is not included in this repository.

### 2. Install dependencies

From the project root, create and activate a Python virtual environment, then install the backend and frontend dependencies.

```powershell
# Windows PowerShell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r backend/requirements.txt
npm --prefix frontend ci
```

```bash
# macOS / Linux
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
npm --prefix frontend ci
```

### 3. Run locally

Start the API from the `backend` directory:

```bash
cd backend
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

In a second terminal, start the frontend from the project root:

```bash
npm --prefix frontend run dev -- --host 127.0.0.1 --port 5174
```

Open `http://127.0.0.1:5174`. The API is available at `http://127.0.0.1:8000`.

## Project Structure

```text
frontend/          React interface and card interactions
backend/app/       API, reading generation, retrieval, and storage
knowledge_base/    Structured tarot card catalog
prompts/           System prompt for reading generation
scripts/           Local development and visualization utilities
```

## Tests

```bash
cd backend
python -m pytest
```

Card images are sourced from [sixseeds/tarot-api](https://github.com/sixseeds/tarot-api), with a local visual fallback when an image is unavailable.
