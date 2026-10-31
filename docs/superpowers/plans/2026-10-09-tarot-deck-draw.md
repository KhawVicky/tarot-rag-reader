# Tarot Deck Draw Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a complete 78-card random tarot deck flow on an independent draw page while keeping manual card selection available in the existing reading form.

**Architecture:** The backend owns secure randomization and returns a shuffled `DrawnCard[]` from a new `/api/deck` endpoint. The frontend presents those cards as face-down cards on `/draw`, removes the clicked card from the remaining deck, and submits the completed spread plus a question directly from the same page to the existing reading endpoint. No reading or result schema changes are needed.

**Tech Stack:** FastAPI/Pydantic/Python `SystemRandom`; React 19 + TypeScript + Tailwind; existing pytest and Vite build.

---

### Task 1: Add tested random deck generation

**Files:**
- Create: `backend/app/deck.py`
- Modify: `backend/app/main.py`
- Test: `backend/tests/test_deck.py`

- [ ] **Step 1: Write the failing tests**

  Add tests for a generated deck containing 78 unique catalog names, only `upright`/`reversed` orientations, and a successful `/api/deck` response with the same shape.

- [ ] **Step 2: Run the focused test and verify it fails**

  Run `python -m pytest tests/test_deck.py -q` from `C:\Tarot\backend`. Expected: import or endpoint failure because the deck module and route do not exist yet.

- [ ] **Step 3: Implement the minimal backend behavior**

  Create a `create_shuffled_deck(cards, rng=None)` function that copies the 78 cards, assigns each card a random `DrawnCard.orientation`, and shuffles the list with `random.SystemRandom` by default. Add `@app.get("/api/deck", response_model=list[DrawnCard])` to return a generated deck from `load_card_catalog()`.

- [ ] **Step 4: Run the focused tests and the existing backend suite**

  Run `python -m pytest tests/test_deck.py -q`, then `python -m pytest -q`. Expected: the new tests and all existing tests pass.

### Task 2: Connect the frontend to the deck endpoint

**Files:**
- Modify: `frontend/src/api.ts`
- Create: `frontend/src/pages/DrawPage.tsx`
- Modify: `frontend/src/pages/ReadingPage.tsx`

- [ ] **Step 1: Add the API type call**

  Add `fetchDeck()` in `frontend/src/api.ts` returning `DrawnCard[]` from `GET /api/deck`.

- [ ] **Step 2: Add the independent draw-page state and behavior**

  Add `DrawPage` with `deck` state, deck loading state, and deck error state. Keep the selected draw array as the source of truth for the spread. Entering `/draw` loads a fresh deck; reshuffling clears the current cards and loads a fresh deck; clicking a face-down deck card removes it from `deck` and fills the next position.

- [ ] **Step 3: Render the recommended table layout**

  Add a left-to-right spread selector, a left-to-right revealed-card row using Rider–Waite–Smith images with a local CSS fallback, a fully visible fan of face-down cards with non-overlapping hit areas, shuffle/restart control, and an inline question form that submits directly to the existing reading endpoint. Keep manual form controls on `/reading` and preserve current submit validation.

- [ ] **Step 4: Run the frontend build**

  Run `npm run build` from `C:\Tarot`. Expected: TypeScript and Vite both complete successfully.

### Task 3: Align local development CORS and document the user flow

**Files:**
- Modify: `backend/app/main.py`
- Modify: `README.md`

- [ ] **Step 1: Add both configured development origins**

  Include `http://localhost:5174` and `http://127.0.0.1:5174` in the existing development allowlist so the root `npm run dev` script can call the API.

- [ ] **Step 2: Update Quick Start notes**

  Document that `/draw` hosts table draw mode and inline question submission, `/reading` hosts manual selection and question submission, and reshuffle restarts the current draw.

- [ ] **Step 3: Verify CORS and all checks**

  Use FastAPI `TestClient` to verify the 5174 preflight returns 200, then run `python -m pytest -q` and `npm run build`.

### Task 4: Final review

**Files:**
- Review: `backend/app/deck.py`, `backend/app/main.py`, `backend/tests/test_deck.py`, `frontend/src/api.ts`, `frontend/src/pages/ReadingPage.tsx`, `README.md`

- [ ] **Step 1: Review the diff for scope**

  Confirm only deck flow, CORS, documentation, and focused tests changed; do not commit generated `dist`, cache, or vector-store files.

- [ ] **Step 2: Report verification and remaining limits**

  Report backend test count, frontend build status, CORS result, and whether a live Gemini reading was exercised.
