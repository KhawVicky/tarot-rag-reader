import logging
from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from google.genai.errors import APIError
from threading import BoundedSemaphore

from app.config import get_settings
from app.deck import create_shuffled_deck
from app.knowledge import get_card_by_name, load_card_catalog
from app.llm.gemini_client import _is_transient_api_error, generate_reading
from app.models import DrawnCard, ReadingRequest, ReadingResponse
from app.rag.vector_store import retrieve_contexts
from app.spreads import SPREADS, get_spread
from app.storage import hash_anonymous_owner, list_readings, save_reading


settings = get_settings()
app = FastAPI(title="Tarot RAG Reader API")
logger = logging.getLogger(__name__)
_reading_slots = BoundedSemaphore(max(settings.reading_max_concurrent, 1))


def _configured_frontend_origins() -> list[str]:
    origins: list[str] = []
    for raw_origin in settings.frontend_origin.split(","):
        origin = raw_origin.strip().rstrip("/")
        if not origin:
            continue
        if not origin.startswith(("http://", "https://")):
            origin = f"https://{origin}"
        origins.append(origin)
    return origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        *_configured_frontend_origins(),
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:5174",
        "http://127.0.0.1:5174",
    ],
    allow_origin_regex=r"https://[a-z0-9-]+\.onrender\.com",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok"}


@app.get("/api/cards")
def cards():
    return load_card_catalog()


@app.get("/api/deck", response_model=list[DrawnCard])
def deck() -> list[DrawnCard]:
    return create_shuffled_deck(load_card_catalog())


@app.get("/api/spreads")
def spreads():
    return SPREADS


@app.get("/api/records")
def records(
    anonymous_key: str | None = Header(default=None, alias="X-Anonymous-User"),
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
) -> dict:
    if not settings.database_url:
        raise HTTPException(status_code=503, detail="记录服务暂时不可用。")
    try:
        owner_hash = hash_anonymous_owner(anonymous_key)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail="无法识别此浏览器的匿名记录。") from exc

    try:
        return list_readings(owner_hash, offset=offset, limit=limit)
    except Exception as exc:
        logger.exception("Unable to load anonymous reading history from Neon.")
        raise HTTPException(status_code=503, detail="记录暂时无法载入，请稍后再试。") from exc


@app.post("/api/readings", response_model=ReadingResponse)
def create_reading(
    payload: ReadingRequest,
    anonymous_key: str | None = Header(default=None, alias="X-Anonymous-User"),
) -> ReadingResponse:
    if not settings.active_gemini_api_key:
        raise HTTPException(status_code=503, detail="GEMINI_API_KEY is not configured. Please set it in .env.")

    owner_hash = None
    if settings.database_url:
        try:
            owner_hash = hash_anonymous_owner(anonymous_key)
        except ValueError as exc:
            raise HTTPException(status_code=400, detail="无法识别此浏览器的匿名记录。") from exc

    spread = get_spread(payload.spread_type)
    normalized_cards = []
    for index, card in enumerate(payload.cards):
        try:
            get_card_by_name(card.card_name)
        except KeyError as exc:
            raise HTTPException(status_code=422, detail=f"Unknown tarot card: {card.card_name}") from exc
        if not card.position:
            card.position = spread.positions[index]
        normalized_cards.append(card)

    if not _reading_slots.acquire(blocking=False):
        raise HTTPException(
            status_code=429,
            detail="当前解读请求较多，请稍等片刻再试。",
            headers={"Retry-After": "15"},
        )

    try:
        contexts = retrieve_contexts(payload.question, spread.name, normalized_cards)
        result = generate_reading(payload.question, spread.name, normalized_cards, contexts)
    except APIError as exc:
        if _is_transient_api_error(exc):
            raise HTTPException(status_code=503, detail="解读服务暂时繁忙，请稍后再试。") from exc
        raise HTTPException(status_code=502, detail="解读服务暂时不可用，请稍后再试。") from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Reading generation failed: {exc}") from exc
    finally:
        _reading_slots.release()

    response = ReadingResponse(
        question=payload.question,
        spread_type=payload.spread_type,
        reading_source=payload.reading_source,
        cards=normalized_cards,
        retrieved_contexts=contexts,
        result=result,
    )

    if owner_hash:
        try:
            record_id = save_reading(owner_hash, payload, response)
            response = response.model_copy(update={"record_id": record_id})
        except Exception:
            logger.exception("Unable to save the completed reading to Neon.")

    return response
