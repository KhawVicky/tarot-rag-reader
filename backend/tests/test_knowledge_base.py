import json
from pathlib import Path


ROOT = Path(__file__).resolve().parents[2]
KB_PATH = ROOT / "knowledge_base" / "tarot_cards.zh.json"

REQUIRED_FIELDS = {
    "card_name",
    "arcana",
    "suit",
    "number",
    "element",
    "upright_meaning",
    "reversed_meaning",
    "symbols",
    "character_description",
    "general_interpretation",
    "keywords",
    "relationships",
    "numerology",
    "story_background",
}


def load_cards():
    return json.loads(KB_PATH.read_text(encoding="utf-8"))


def test_tarot_catalog_has_78_unique_cards():
    cards = load_cards()
    names = [card["card_name"] for card in cards]

    assert len(cards) == 78
    assert len(set(names)) == 78
    assert "愚人" in names
    assert "世界" in names
    assert "权杖一" in names
    assert "星币国王" in names


def test_tarot_catalog_contains_required_rag_fields():
    for card in load_cards():
        assert REQUIRED_FIELDS.issubset(card.keys()), card["card_name"]
        assert card["upright_meaning"]
        assert card["reversed_meaning"]
        assert isinstance(card["keywords"], list)
        assert card["keywords"]


def test_card_meanings_are_specific_and_distinguish_reversals():
    cards = {card["card_name"]: card for card in load_cards()}
    assert len({card["upright_meaning"] for card in cards.values()}) == 78
    assert len({card["reversed_meaning"] for card in cards.values()}) == 78
    assert "难以下决定" in cards["宝剑二"]["upright_meaning"]
    assert "僵局可能开始松动" in cards["宝剑二"]["reversed_meaning"]
    assert "练习" in cards["星币八"]["upright_meaning"]

