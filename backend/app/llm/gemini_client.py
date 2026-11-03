import json
import logging
import re
import time

from google import genai
from google.genai.errors import APIError
from google.genai import types

from app.config import get_settings
from app.models import DrawnCard, ReadingResult, RetrievedContext


logger = logging.getLogger(__name__)
_TRANSIENT_GEMINI_CODES = {429, 500, 502, 503, 504}


def _load_system_prompt() -> str:
    settings = get_settings()
    return settings.prompt_path.read_text(encoding="utf-8")


def _parse_json_response(text: str) -> dict:
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if not match:
            raise
        return json.loads(match.group(0))


def _is_transient_api_error(error: APIError) -> bool:
    return error.code in _TRANSIENT_GEMINI_CODES or str(error.status).upper() in {
        "UNAVAILABLE",
        "RESOURCE_EXHAUSTED",
        "INTERNAL",
    }


def _generate_content(client: genai.Client, model: str, contents: str, config: types.GenerateContentConfig):
    try:
        return client.models.generate_content(model=model, contents=contents, config=config)
    except Exception as error:
        if isinstance(error, TimeoutError) or "timeout" in error.__class__.__name__.lower():
            raise RuntimeError("解读服务响应超时，请稍后再试。") from error
        raise


def _ensure_integrated_multi_card_fields(parsed: dict, cards: list[DrawnCard]) -> dict:
    """Preserve legacy single-card output and flag incomplete multi-card synthesis."""
    legacy_analysis = parsed.get("single_card_analysis")
    if not parsed.get("spread_synthesis"):
        if len(cards) == 1 and isinstance(legacy_analysis, list):
            parsed["spread_synthesis"] = "\n\n".join(str(item) for item in legacy_analysis if str(item).strip())
        else:
            parsed["spread_synthesis"] = str(parsed.get("card_interaction", ""))

    if len(cards) < 2:
        return parsed

    if _missing_card_names(parsed, cards):
        parsed["reading_notice"] = "综合解读可能未充分涵盖所有牌面，请重新解读以获取更完整的分析。"
    parsed["single_card_analysis"] = []
    return parsed


def _missing_card_names(parsed: dict, cards: list[DrawnCard]) -> list[str]:
    synthesis = str(parsed.get("spread_synthesis") or "")
    return [card.card_name for card in cards if card.card_name not in synthesis]


def generate_reading(
    question: str,
    spread_name: str,
    cards: list[DrawnCard],
    contexts: list[RetrievedContext],
) -> ReadingResult:
    settings = get_settings()
    api_key = settings.active_gemini_api_key
    if not api_key:
        raise RuntimeError("GEMINI_API_KEY is not configured. Please set it in .env before generating readings.")

    client = genai.Client(
        api_key=api_key,
        http_options=types.HttpOptions(timeout=settings.gemini_request_timeout_ms),
    )
    card_lines = [
        f"- Position: {card.position or 'unspecified'} | Card: {card.card_name} | Orientation: {'upright' if card.orientation == 'upright' else 'reversed'}"
        for card in cards
    ]
    context_lines = [
        f"[{index}] Source={context.source} | Metadata={context.metadata}\n{context.content}"
        for index, context in enumerate(contexts, start=1)
    ]
    user_prompt = "\n\n".join(
        [
            f"User question (the final answer must be in Simplified Chinese): {question}",
            f"Spread: {spread_name}",
            "Drawn cards:\n" + "\n".join(card_lines),
            "Retrieved RAG context:\n" + "\n\n".join(context_lines),
            "For a multi-card spread, connect every supplied card in spread_synthesis. Leave legacy analysis fields empty.",
            "Return exactly one JSON object and follow every system instruction.",
        ]
    )
    generation_config = types.GenerateContentConfig(
        system_instruction=_load_system_prompt(),
        response_mime_type="application/json",
        thinking_config=types.ThinkingConfig(thinking_level=types.ThinkingLevel.LOW),
    )
    started_at = time.monotonic()
    model = settings.gemini_chat_model
    try:
        response = _generate_content(client, model, user_prompt, generation_config)
    except APIError as error:
        fallback_model = settings.gemini_fallback_chat_model
        if not fallback_model or fallback_model == settings.gemini_chat_model or not _is_transient_api_error(error):
            raise
        logger.warning(
            "Gemini model %s returned %s; retrying with fallback model %s.",
            settings.gemini_chat_model,
            error.code,
            fallback_model,
        )
        model = fallback_model
        response = _generate_content(client, model, user_prompt, generation_config)
    parsed = _parse_json_response(response.text or "{}")
    missing = _missing_card_names(parsed, cards) if len(cards) > 1 else []
    repair_budget_ms = min(15_000, 78_000 - int((time.monotonic() - started_at) * 1000))
    if missing and repair_budget_ms >= 3_000:
        repair_prompt = (
            user_prompt
            + "\n\nThe previous response omitted these cards from spread_synthesis: "
            + ", ".join(missing)
            + ". Return a complete replacement JSON object. Integrate every selected card into the interpretation; do not merely append a list."
        )
        try:
            repair_client = genai.Client(
                api_key=api_key,
                http_options=types.HttpOptions(timeout=repair_budget_ms),
            )
            repaired_response = _generate_content(repair_client, model, repair_prompt, generation_config)
            repaired = _parse_json_response(repaired_response.text or "{}")
            if not _missing_card_names(repaired, cards):
                ReadingResult.model_validate(repaired)
                parsed = repaired
        except Exception as error:
            logger.warning("Could not repair incomplete multi-card reading: %s", type(error).__name__)
    parsed = _ensure_integrated_multi_card_fields(parsed, cards)
    return ReadingResult.model_validate(parsed)

