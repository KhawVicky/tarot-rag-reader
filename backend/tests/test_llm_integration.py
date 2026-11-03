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
