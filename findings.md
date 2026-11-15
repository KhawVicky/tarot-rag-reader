# Findings

## 原文检索加强（2026-11-11）

- 用户原始文本约 392 KB，未纳入 Git；Render Secret Files 限额每服务合计 1 MB，可在 `/etc/secrets/` 提供给服务，避免提交整本原文。来源：https://render.com/docs/configure-environment-variables
- 书中包括牌面正逆位、花色元素、数字牌以及解牌方法；当前 12 段限制可能导致三张牌中后一张的象征资料被挤掉。
- 已有历史分页改动尚未提交，需要保留。
- Render `tarot-api` 已保存原文私有文件和路径；`ad2c533` 构建得到 412 个知识片段。线上模拟解读实际返回原文牌义、解牌方法和元素数字资料。
- 原文文件不进入 Git，但检索到的片段会发给 Gemini，并保存在 Neon 及出现在解读和记录 API 响应中。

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

## Mobile reading and shuffle findings (2026-11-02)

- The draw page already refreshes the deck through `fetchDeck()` and has a `重新洗牌` button, but the loading state is only a text status; a dedicated animated deck stage is needed to make the shuffle action visible.
- `deck-card:hover` raises the card on pointer devices, but mobile needs touch/keyboard states and a longer easing curve so the interaction remains understandable without hover.
- `frontend/src/api.ts` waits indefinitely for `fetch()`; a lost mobile connection can leave the submit button in `生成中` for an unbounded period.
- `backend/app/llm/gemini_client.py` creates `genai.Client` without `HttpOptions.timeout` and uses the model's default thinking level, which can make a mobile request feel stalled.
- `backend/app/main.py` has no application-level cap on simultaneous reading calls; a small semaphore with a clear 429 response can protect the single Render Free instance and shared Gemini quota.
- Official Gemini guidance documents client timeouts through `HttpOptions` and allows `thinking_level="low"` for Gemini 3.8 Flash; the exact quota remains project-specific in AI Studio.

## Entry, header, and responsive spread findings (2026-11-02)

- The root route still renders the old marketing-style `HomePage`; routing `/` directly to `DrawPage` removes the extra step without removing the `/reading` manual-entry route.
- `AppShell` is the correct shared location for a logo and menu because it wraps every route, including `/draw`, `/reading`, and `/result`.
- A count-specific CSS grid is safer than flex wrapping for drawn cards: one-card spreads can stay centered, while three-card spreads can use `repeat(3, minmax(0, 1fr))` even on narrow screens.
- The current card fan already has responsive touch handling; the desktop hover can be made more expressive independently while the `@media (hover: none)` rule keeps mobile from applying a sticky hover state.
- The root route now renders `DrawPage` directly, while `/reading` remains the manual-entry route; the old `HomePage` component is no longer an entry point.
- `AppShell` now provides the shared Tarot RAG logo/header and a responsive menu, so the brand/navigation stays consistent across draw, manual-entry, and result pages.
- Drawn-card layout uses count-specific CSS Grid: three-card spreads remain three columns on narrow screens, with reduced gaps and label sizes instead of wrapping into a vertical stack.
- Production verification after refresh confirmed the new header and draw-table entry; the three-card grid computed as `display: grid` with three equal columns. Build passed and commit `58f552e` is pushed.

## Drawn card visibility and shuffle overlay findings (2026-11-02)

- Production reproduction after clicking the first deck card showed `.classic-card` and the card name in the DOM, but `.drawn-card-grid` computed `grid-template-columns: 1.66957px`; the face was only about `1.67px × 2.50px`.
- The direct cause is the dynamic JSX class `drawn-card-grid-${cards.length}`. The production Tailwind build did not retain the custom `.drawn-card-grid-1` rule, so the one-card grid fell back to an auto-sized implicit column.
- The fix should use literal, statically discoverable classes for the one-card and three-card variants, then verify the compiled CSS contains both grid-template rules.
- The existing shuffle stage is inside the table and ends as soon as the deck request resolves. A fixed, translucent overlay with a minimum 2.4-second animation gives the user a visible central shuffle moment for both initial load and re-shuffle.
- After pushing commit `95aa4de`, the Render static site still served the previous asset hash during the first ~25 seconds of polling; deployment completion remains pending before final production verification.
- Render later completed commit `95aa4de` as Live. The updated production CSS restored the one-card grid to `231.99px × 347.99px`, and the central overlay was present during initial load and re-shuffle.
- Re-shuffle verification showed the overlay still present at 1.4 seconds and gone after roughly 2.7 seconds, with all 78 deck cards restored.

## Touch fan interaction findings (2026-11-02)

- Touch devices currently reset `.deck-card:hover` inside `@media (hover: none)`, and the deck has no pointer move tracking, so sliding a finger across the fan cannot raise/highlight the card under the touch point.
- A container-level pointer gesture is the smallest fix: track a touch pointer while it is down, use `elementFromPoint` to resolve the current `[data-deck-index]`, and apply a single active-touch class to that card.
- The production static site now serves the touch build (`index-BwO1NlMN.css` / `index-DoUvWFNM.js`); the live deck includes `data-deck-index` buttons and the generated CSS contains `.deck-card-touch-active` plus `touch-action: pan-y`.

## Touch fan second-pass findings (2026-11-02)

- User feedback confirms the pointer-only implementation still has no visible effect on a real touch device.
- With 78 cards compressed into a mobile fan, resolving the active card only through `elementFromPoint` is too dependent on tiny button hitboxes and browser touch hit testing.
- The robust path is to map the touch `clientX` to the fan's padded content range, use native touch handlers as the primary path, and set `touch-action: none` for the interactive fan.
- Second pass is live: production loads `index-CggGJw6k.css` / `index-BXZNsTwO.js`, computes `touch-action: none` on `.deck-fan`, and renders 78 indexed deck buttons. The code now maps touch coordinates directly across the fan and also listens to native touch lifecycle events.
- The browser automation surface can inspect the live touch configuration but cannot synthesize a physical finger gesture; final tactile confirmation must be made on the user's phone after refreshing the page.

## Result page card display and source spread findings (2026-11-02)

- `frontend/src/pages/ResultPage.tsx` currently renders the selected cards only as `position：card（orientation）` text. It does not load the card catalog and therefore cannot provide the existing Rider–Waite image component with card metadata.
- `TarotCardFace` already supports the same classic card image/fallback used by the draw and manual-entry pages, so the focused fix is to fetch `/api/cards` on the result page and map `card_name` to catalog details.
- The three structural analyses are separate long panels. A compact summary plus a collapsed full-detail area will preserve the information while making the result readable.
- The checked source text is present at `knowledge_base/source_text/tarot_epub_extracted.txt`. Its “牌阵百宝箱” section includes 是非题、人际关系、直指核心 and its later “解牌秘笈” section explicitly recommends combining all cards into one coherent story. The app's selectable spreads remain the four simplified definitions in `backend/app/spreads.py`; they are not a one-to-one implementation of those advanced source spreads.

## LLM prompt and production result mismatch findings (2026-11-03)

- The local deploy Git HEAD is still `2675915`, while the result-page card UI changes are only unstaged modifications in the deploy work tree; this explains why the user's online result page did not change.
- `prompts/tarot_reader_system.zh.md` is still written in Chinese, and `backend/app/llm/gemini_client.py` also labels the user prompt in Chinese. The system instructions and request scaffolding should be English, while the generated user-facing JSON values should remain Simplified Chinese.
- The existing multi-card instruction is directionally correct but does not enforce a checklist for every selected card, position and orientation inside `spread_synthesis`; the updated prompt will make that requirement explicit and keep the three structural analyses concise/non-repetitive.
- Fixed in commit `105fbd9`: the system prompt and request scaffolding are English, while all user-facing JSON values remain Simplified Chinese. The backend now requires and backfills an integrated multi-card synthesis, and production renders all selected Rider–Waite cards with compact combined structure data. Render verification found 3 card images, 3 structure items, and a synthesis containing all selected cards.

## Unslop visual audit (2026-11-03)

- Applied the audit method from [heydamir/unslop](https://github.com/heydamir/unslop) (CC BY 4.0) to the current draw, manual-entry and result surfaces.
- Existing slop signs: page-level purple/gold radial washes and a decorative grid in `AppShell`, glow shadows on the logo/deck hover, pill-shaped navigation and status controls, and wide uppercase English kicker labels.
- Direction chosen: a quiet ink ramp for chrome, muted gold as the only accent, Rider–Waite cards and the active deck card as the rich moments, and a flat stacked-card mark as the signature.
- Implemented in the frontend only. The actual card material gradients remain inside card faces because they represent the product content, while page backgrounds and chrome no longer carry hue gradients or colored glow.
- `npm run build` passed after the pass; local Chrome could not load the isolated local dev server from the browser automation network, so visual browser verification of the unpushed local build is limited to the production audit plus compiled CSS/build checks.

## Anonymous reading history with Neon (2026-11-07)

- Current `POST /api/readings` generates a response but persists nothing. The result page receives it through `sessionStorage`; there is no history route or database driver.
- The backend is synchronous FastAPI and dependencies are pinned in `backend/requirements.txt`. Psycopg 3 is the current PostgreSQL adapter; PyPI reports 3.3.8 released Nov 4, 2026. Source: https://pypi.org/project/psycopg/
- Render Free web services have ephemeral local filesystems, so a local workbook/SQLite file is unsuitable for durable hosted reading history. Source: https://render.com/docs/free
- Microsoft Graph supports appending rows to an OneDrive workbook, but its own Excel API guidance warns concurrent writes to a workbook can queue, time out, throttle or conflict. This supports using Postgres as primary storage and Excel only as an export. Sources: https://learn.microsoft.com/en-us/graph/excel-write-to-workbook and https://learn.microsoft.com/en-us/graph/workbook-best-practice
- No login means ownership must be browser-scoped. Generate a cryptographically random 256-bit token in `localStorage`, send it in a request header, hash it server-side, and store only the hash with each reading. The same browser profile can retrieve its history; clearing browser storage or switching devices creates a new identity and cannot recover prior records.
- Store spread name/type, question, selected cards with orientation/position and the full catalog meanings, the complete LLM `result`, and the exact retrieved-context chunks/metadata in JSONB. Return records only where the stored owner hash matches the requesting browser token.
- The Neon connection string must be set as backend `DATABASE_URL` (with TLS enabled as specified by Neon); never expose it in Vite/frontend environment variables. No `DATABASE_URL` is currently configured in the local `.env`.
- Product flow: automatically persist after successful generation; add a `/records` route and header link; provide no consent/save prompt. Neon Console remains the owner/admin view across all users, while the customer history endpoint only returns the current browser identity's rows.

## 90-day retention and reading overlay (2026-11-08)

- The Neon table stores `created_at` as `TIMESTAMPTZ`; the history endpoint selects all rows for an owner without an age filter, and saves run through `save_reading`.
- Add a fixed 90-day retention boundary and purge old rows whenever history is read or a reading is saved. This keeps the feature within the existing Neon + Render architecture; a Neon `pg_cron` schedule would not be reliable with scale-to-zero, while Neon scheduled Function Triggers require deploying a separate Neon Function.
- Both reading entry points share `QuestionForm`, so its idle label can change once. Currently there is no blocking overlay during answer generation; only a small spinner and progress text appear in the form.
- The shuffle overlay uses `position: fixed; inset: 0` but renders inside the page tree. Rendering overlays into `document.body` avoids transformed/contained ancestor clipping and gives a reliable viewport coordinate space.
- Neon docs note `pg_cron` only runs while compute is active; scheduled Function Triggers fire at scale-to-zero but require a deployed function. Sources: https://neon.com/docs/extensions/pg_cron and https://neon.com/docs/compute/functions/triggers/schedule.
