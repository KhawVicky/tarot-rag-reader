import json
import logging
import re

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
    """Keep the result useful if a model returns a legacy or incomplete multi-card shape."""
    legacy_analysis = parsed.get("single_card_analysis")
    if not parsed.get("spread_synthesis"):
        if isinstance(legacy_analysis, list):
            parsed["spread_synthesis"] = "\n\n".join(str(item) for item in legacy_analysis if str(item).strip())
        else:
            parsed["spread_synthesis"] = str(parsed.get("card_interaction", ""))

    if len(cards) < 2:
        return parsed

    card_manifest = "；".join(
        f"{card.position or '未指定位置'}：{card.card_name}（{'正位' if card.orientation == 'upright' else '逆位'}）"
        for card in cards
    )
    required_tokens = [
        token
        for card in cards
        for token in (
            card.position or "",
            card.card_name,
            "正位" if card.orientation == "upright" else "逆位",
        )
        if token
    ]
    synthesis = str(parsed.get("spread_synthesis", "")).strip()
    if not all(token in synthesis for token in required_tokens):
        parsed["spread_synthesis"] = f"{synthesis}\n\n本次综合牌面：{card_manifest}".strip()

    interaction = str(parsed.get("card_interaction", "")).strip()
    if not all(card.card_name in interaction for card in cards):
        parsed["card_interaction"] = f"{interaction}\n综合观察：{card_manifest}".strip()

    parsed["single_card_analysis"] = []
    return parsed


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
            "Mandatory multi-card checklist: if more than one card is supplied, name every supplied card, position, and orientation in spread_synthesis, and connect every card in card_interaction.",
            "Return exactly one JSON object and follow every system instruction.",
        ]
    )
    generation_config = types.GenerateContentConfig(
        system_instruction=_load_system_prompt(),
        response_mime_type="application/json",
        thinking_config=types.ThinkingConfig(thinking_level=types.ThinkingLevel.LOW),
    )
    try:
        response = _generate_content(client, settings.gemini_chat_model, user_prompt, generation_config)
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
        response = _generate_content(client, fallback_model, user_prompt, generation_config)
    parsed = _parse_json_response(response.text or "{}")
    parsed = _ensure_integrated_multi_card_fields(parsed, cards)
    return ReadingResult.model_validate(parsed)

