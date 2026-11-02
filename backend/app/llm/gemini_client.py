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
        f"- {card.position or '未指定位置'}：{card.card_name}（{'正位' if card.orientation == 'upright' else '逆位'}）"
        for card in cards
    ]
    context_lines = [
        f"[{index}] 来源={context.source} 元数据={context.metadata}\n{context.content}"
        for index, context in enumerate(contexts, start=1)
    ]
    user_prompt = "\n\n".join(
        [
            f"用户问题：{question}",
            f"牌阵：{spread_name}",
            "抽到的牌：\n" + "\n".join(card_lines),
            "RAG 检索内容：\n" + "\n\n".join(context_lines),
            "请严格按系统要求输出 JSON。",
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
    if not parsed.get("spread_synthesis"):
        legacy_analysis = parsed.get("single_card_analysis")
        if isinstance(legacy_analysis, list):
            parsed["spread_synthesis"] = "\n\n".join(str(item) for item in legacy_analysis)
        else:
            parsed["spread_synthesis"] = str(parsed.get("card_interaction", ""))
    return ReadingResult.model_validate(parsed)

