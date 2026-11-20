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
_EXPLICIT_ADVICE = re.compile(
    r"建议|建議|忠告|对策|對策|下一步|行动方案|行動方案|"
    r"(?:有什么|有什麼|有何)(?:办法|辦法|方法|策略)|"
    r"(?:怎么办|怎麼辦|该做什么|該做什麼|应该做什么|應該做什麼|能做什么|能做什麼)"
)
_ACTION_QUESTION = re.compile(
    r"(?:如何|怎么|怎麼|怎样|怎樣).{0,8}"
    r"(?:做|办|辦|处理|處理|应对|應對|改善|提升|解决|解決|争取|爭取|沟通|溝通|"
    r"修复|修復|改变|改變|选择|選擇|规划|規劃|行动|行動|避免|面对|面對|"
    r"准备|準備|经营|經營|调整|調整|开始|開始|推进|推進)"
)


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
    """Consolidate newly generated readings and flag incomplete multi-card synthesis."""
    legacy_analysis = parsed.get("single_card_analysis")
    if not parsed.get("spread_synthesis"):
        if len(cards) == 1 and isinstance(legacy_analysis, list):
            parsed["spread_synthesis"] = "\n\n".join(str(item) for item in legacy_analysis if str(item).strip())
        else:
            parsed["spread_synthesis"] = str(parsed.get("card_interaction", ""))

    if len(cards) > 1 and _missing_card_names(parsed, cards):
        parsed["reading_notice"] = "综合解读可能未充分涵盖所有牌面，请重新解读以获取更完整的分析。"
    parsed["single_card_analysis"] = []
    for field in ("card_interaction", "element_analysis", "numerology_analysis", "overall_message"):
        parsed[field] = ""
    return parsed


def _missing_card_names(parsed: dict, cards: list[DrawnCard]) -> list[str]:
    synthesis = str(parsed.get("spread_synthesis") or "")
    return [card.card_name for card in cards if card.card_name not in synthesis]


def _allows_separate_advice(question: str, cards: list[DrawnCard]) -> bool:
    return bool(
        _EXPLICIT_ADVICE.search(question)
        or _ACTION_QUESTION.search(question)
        or any(card.position in {"建议", "建議"} for card in cards)
    )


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
    pattern_lines = []
    for context in contexts:
        if context.metadata.get("section") != "element_number_principles":
            continue
        for number, names in context.metadata.get("repeated_numbers", {}).items():
            line = f"Repeated number {number}: {', '.join(names)}"
            principle = re.search(rf"(?m)^数字{re.escape(str(number))}：([^\r\n]+)", context.content)
            if principle:
                line += f" | Source principle: {principle.group(1)}"
            pattern_lines.append(line)
        for suit, names in context.metadata.get("repeated_suits", {}).items():
            pattern_lines.append(f"Repeated suit {suit}: {', '.join(names)}")
    pattern_prompt = (
        "Repeated patterns in the drawn cards (connect relevant patterns to the question using the supplied principles):\n"
        + "\n".join(pattern_lines)
    ) if pattern_lines else ""
    user_prompt = "\n\n".join(
        part for part in [
            f"User question (the final answer must be in Simplified Chinese): {question}",
            f"Spread: {spread_name}",
            "Drawn cards:\n" + "\n".join(card_lines),
            pattern_prompt,
            "Retrieved RAG context:\n" + "\n\n".join(context_lines),
            "For a multi-card spread, connect every supplied card in spread_synthesis. Return only the requested fields.",
            "Final check: answer every part of the question. If it asks for a plan during a stated period, "
            "give at least two practical stages within that period. Present unmentioned feelings or actions "
            "as interpretations suggested by the cards, not established facts about the person.",
            "Return exactly one JSON object and follow every system instruction.",
        ] if part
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
    if not _allows_separate_advice(question, cards):
        parsed["advice"] = ""
    return ReadingResult.model_validate(parsed)

