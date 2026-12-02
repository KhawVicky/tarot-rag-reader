# Tarot RAG Reader

Tarot RAG Reader is a Chinese-language web application for interactive tarot readings. It combines a 78-card deck with AI-generated interpretations grounded in a card knowledge base and optional reference material.

Users can draw cards from an animated deck or enter their own cards, choose a spread, and ask a question. The reading brings the cards together in the context of the question and their positions.

## Screenshots

**Draw a spread**

![The tarot draw table with three selected cards](docs/images/draw-page.jpg)

**Explore a reading**

![An example tarot reading and interpretation](docs/images/reading-example.jpg)

The reading shown above uses demonstration data.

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

## How It Works

```mermaid
flowchart LR
    UI["React interface"] --> API["FastAPI backend"]
    API --> RAG["Card and reference retrieval"]
    RAG --> LLM["Gemini"]
    LLM --> Result["Combined reading"]
    API -. "Optional history" .-> DB[("PostgreSQL")]
```

The backend starts with a structured catalog containing meanings for all 78 cards. If a text or PDF reference is configured, it selects relevant passages alongside the chosen cards, positions, and orientations. The retrieved context is included in the prompt used to generate the reading.

The current reading path uses structured matching and keyword scoring. ChromaDB and embeddings are available for indexing and developer visualization; the reading request itself does not currently perform vector similarity search.

## Getting Started

**Requirements:** Python 3.10+, Node.js 20+, and a Gemini API key. PostgreSQL is optional and is needed only for saved reading history.

**1. Configure:** Copy `.env.example` to `.env` in the project root and set `GEMINI_API_KEY`.

**2. Install dependencies:**

```bash
python -m venv .venv
# Windows: .\.venv\Scripts\Activate.ps1
# macOS / Linux: source .venv/bin/activate
python -m pip install -r backend/requirements.txt
npm --prefix frontend ci
```

**3. Start the backend:**

```bash
cd backend
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

**4. Start the frontend** in a second terminal from the project root:

```bash
npm --prefix frontend run dev -- --host 127.0.0.1 --port 5174
```

Open `http://127.0.0.1:5174`. The API is available at `http://127.0.0.1:8000`.

For optional history, set `DATABASE_URL`. To use your own reference material, set `TAROT_SOURCE_TEXT` or `TAROT_SOURCE_PDF` to an absolute path. Reference files are not included in this repository.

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
