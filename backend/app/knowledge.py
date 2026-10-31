import json
from pathlib import Path

from app.config import get_settings
from app.models import CardCatalogItem


REQUIRED_CARD_FIELDS = {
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


def load_tarot_cards(path: Path | None = None) -> list[dict]:
    source = path or get_settings().knowledge_base_path
    if not source.exists():
        raise FileNotFoundError(f"Tarot knowledge base not found: {source}")
    cards = json.loads(source.read_text(encoding="utf-8"))
    if not isinstance(cards, list):
        raise ValueError("Tarot knowledge base must be a JSON array.")
    return cards


def validate_tarot_cards(cards: list[dict]) -> None:
    if len(cards) != 78:
        raise ValueError(f"Expected 78 tarot cards, got {len(cards)}.")
    names = set()
    for card in cards:
        missing = REQUIRED_CARD_FIELDS - set(card.keys())
        if missing:
            raise ValueError(f"{card.get('card_name', '<unknown>')} missing fields: {sorted(missing)}")
        if card["card_name"] in names:
            raise ValueError(f"Duplicate card name: {card['card_name']}")
        names.add(card["card_name"])


def load_card_catalog() -> list[CardCatalogItem]:
    cards = load_tarot_cards()
    validate_tarot_cards(cards)
    return [
        CardCatalogItem(
            card_name=card["card_name"],
            arcana=card["arcana"],
            suit=card["suit"],
            number=card["number"],
            element=card["element"],
            keywords=card["keywords"],
        )
        for card in cards
    ]


def get_card_by_name(card_name: str) -> dict:
    for card in load_tarot_cards():
        if card["card_name"] == card_name:
            return card
    raise KeyError(card_name)

