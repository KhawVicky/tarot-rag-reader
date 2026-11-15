import json
from types import SimpleNamespace

import pytest
from fastapi import HTTPException
from google.genai.errors import APIError

from app import main
from app.llm import gemini_client
from app.models import DrawnCard, ReadingRequest


CARDS = [
    DrawnCard(card_name="星币二", orientation="upright", position="过去"),
    DrawnCard(card_name="宝剑皇后", orientation="reversed", position="现在"),
    DrawnCard(card_name="月亮", orientation="upright", position="未来"),
]


def _reading(synthesis):
    return {"spread_synthesis": synthesis, "direct_answer": "目前可能需要更多沟通。", "advice": "先确认彼此的想法。"}


def _prepare_generation(monkeypatch, responses):
    settings = SimpleNamespace(
        active_gemini_api_key="test-key",
        gemini_chat_model="test-model",
        gemini_fallback_chat_model="",
        gemini_request_timeout_ms=45_000,
    )
    monkeypatch.setattr(gemini_client, "get_settings", lambda: settings)
    monkeypatch.setattr(gemini_client, "_load_system_prompt", lambda: "test prompt")
    monkeypatch.setattr(gemini_client.genai, "Client", lambda **kwargs: object())
    calls = []

    def fake_generate(client, model, contents, config):
        calls.append(contents)
        response = responses.pop(0)
        if isinstance(response, Exception):
            raise response
        return SimpleNamespace(text=json.dumps(response, ensure_ascii=False))

    monkeypatch.setattr(gemini_client, "_generate_content", fake_generate)
    return calls


def test_complete_multi_card_reading_needs_no_retry(monkeypatch):
    calls = _prepare_generation(monkeypatch, [_reading("星币二与宝剑皇后形成对照，月亮提示不确定性。")])
    result = gemini_client.generate_reading("这段关系如何？", "三张牌", CARDS, [])
    assert len(calls) == 1
    assert result.reading_notice == ""
    assert "本次综合牌面" not in result.spread_synthesis


def test_reading_without_separate_advice_remains_valid(monkeypatch):
    response = {"spread_synthesis": "星币二与宝剑皇后相互对照，月亮提示不确定性。", "direct_answer": "目前结果仍不明朗。"}
    calls = _prepare_generation(monkeypatch, [response])
    result = gemini_client.generate_reading("这次面试会成功吗？", "过去 / 现在 / 未来", CARDS, [])
    assert result.direct_answer == "目前结果仍不明朗。"
    assert result.advice == ""
    assert "这次面试会成功吗？" in calls[0]
    assert "Spread: 过去 / 现在 / 未来" in calls[0]
    assert all(card.position in calls[0] for card in CARDS)


def test_unrequested_advice_is_removed_from_outcome_answer(monkeypatch):
    response = _reading("星币二与宝剑皇后相互对照，月亮提示不确定性。")
    _prepare_generation(monkeypatch, [response])
    result = gemini_client.generate_reading("这次面试会成功吗？", "过去 / 现在 / 未来", CARDS, [])
    assert result.advice == ""
    assert result.direct_answer == response["direct_answer"]


@pytest.mark.parametrize("question", ["我如何改善工作中的沟通？", "我接下来该怎么做？", "请给我一些建议。", "有什么办法改善关系？"])
def test_explicit_action_questions_keep_relevant_advice(monkeypatch, question):
    response = _reading("星币二与宝剑皇后相互对照，月亮提示不确定性。")
    _prepare_generation(monkeypatch, [response])
    result = gemini_client.generate_reading(question, "三张牌", CARDS, [])
    assert result.advice == response["advice"]


def test_advice_position_is_preserved_without_requiring_a_separate_panel(monkeypatch):
    cards = [card.model_copy(update={"position": position}) for card, position in zip(CARDS, ["现状", "挑战", "建议"])]
    response = {"spread_synthesis": "星币二说明现状，宝剑皇后显示挑战，月亮在建议位置提示谨慎辨认信息。", "direct_answer": "需要先弄清信息。", "advice": ""}
    calls = _prepare_generation(monkeypatch, [response])
    result = gemini_client.generate_reading("目前的情况如何？", "现状 / 挑战 / 建议", cards, [])
    assert result.advice == ""
    assert "月亮在建议位置" in result.spread_synthesis
    assert "Position: 建议 | Card: 月亮" in calls[0]


def test_advice_position_can_keep_distinct_advice(monkeypatch):
    cards = [card.model_copy(update={"position": position}) for card, position in zip(CARDS, ["现状", "挑战", "建议"])]
    response = _reading("星币二说明现状，宝剑皇后显示挑战，月亮在建议位置提示谨慎辨认信息。")
    _prepare_generation(monkeypatch, [response])
    result = gemini_client.generate_reading("目前的情况如何？", "现状 / 挑战 / 建议", cards, [])
    assert result.advice == response["advice"]


def test_incomplete_multi_card_reading_is_repaired(monkeypatch):
    calls = _prepare_generation(monkeypatch, [
        _reading("星币二暗示需要平衡。"),
        _reading("星币二与宝剑皇后相互对照，月亮提示不确定性。"),
    ])
    result = gemini_client.generate_reading("这段关系如何？", "三张牌", CARDS, [])
    assert len(calls) == 2
    assert all(card.card_name in result.spread_synthesis for card in CARDS)
    assert result.reading_notice == ""


def test_failed_repair_keeps_original_and_warns(monkeypatch):
    calls = _prepare_generation(monkeypatch, [_reading("星币二暗示需要平衡。"), RuntimeError("timeout")])
    result = gemini_client.generate_reading("这段关系如何？", "三张牌", CARDS, [])
    assert len(calls) == 2
    assert result.spread_synthesis == "星币二暗示需要平衡。"
    assert result.reading_notice
    assert "本次综合牌面" not in result.spread_synthesis


def test_single_card_legacy_analysis_still_displays():
    parsed = {"single_card_analysis": ["太阳正位提示积极进展。"]}
    result = gemini_client._ensure_integrated_multi_card_fields(parsed, [DrawnCard(card_name="太阳", orientation="upright")])
    assert result["spread_synthesis"] == "太阳正位提示积极进展。"


def test_transient_model_error_returns_readable_service_error(monkeypatch):
    monkeypatch.setattr(main.settings, "gemini_api_key", "test-key")
    monkeypatch.setattr(main, "retrieve_contexts", lambda *args: [])

    def fail_generation(*args):
        raise APIError(503, {"error": {"code": 503, "status": "UNAVAILABLE", "message": "high demand"}})

    monkeypatch.setattr(main, "generate_reading", fail_generation)
    request = ReadingRequest(question="工作如何", spread_type="single", cards=[DrawnCard(card_name="太阳", orientation="upright")])
    with pytest.raises(HTTPException) as error:
        main.create_reading(request)
    assert error.value.status_code == 503
    assert "繁忙" in error.value.detail
