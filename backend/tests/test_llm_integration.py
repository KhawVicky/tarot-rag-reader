from app.llm.gemini_client import _ensure_integrated_multi_card_fields
from app.models import DrawnCard


def test_multi_card_legacy_output_is_promoted_to_integrated_result():
    cards = [
        DrawnCard(card_name="星币二", orientation="upright", position="过去"),
        DrawnCard(card_name="宝剑皇后", orientation="reversed", position="现在"),
        DrawnCard(card_name="月亮", orientation="upright", position="未来"),
    ]
    parsed = {
        "spread_synthesis": "过去的牌显示出需要平衡。",
        "single_card_analysis": ["只分析了第一张牌。"],
        "card_interaction": "星币二与宝剑皇后形成对照。",
    }

    result = _ensure_integrated_multi_card_fields(parsed, cards)

    assert result["single_card_analysis"] == []
    assert all(card.card_name in result["spread_synthesis"] for card in cards)
    assert all(card.position in result["spread_synthesis"] for card in cards)
    assert "逆位" in result["spread_synthesis"]
    assert all(card.card_name in result["card_interaction"] for card in cards)
