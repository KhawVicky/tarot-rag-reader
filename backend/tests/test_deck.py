import random

from fastapi.testclient import TestClient

from app.deck import create_shuffled_deck
from app.knowledge import load_card_catalog
from app.main import app


def test_create_shuffled_deck_contains_each_catalog_card_once():
    catalog = load_card_catalog()

    deck = create_shuffled_deck(catalog, rng=random.Random(7))

    assert len(deck) == 78
    assert {card.card_name for card in deck} == {card.card_name for card in catalog}
    assert {card.orientation for card in deck} <= {"upright", "reversed"}
    assert all(card.position is None for card in deck)


def test_deck_endpoint_returns_shuffled_draw_cards():
    response = TestClient(app).get("/api/deck")

    assert response.status_code == 200
    payload = response.json()
    assert len(payload) == 78
    assert len({card["card_name"] for card in payload}) == 78
    assert {card["orientation"] for card in payload} <= {"upright", "reversed"}


def test_cors_allows_the_root_dev_frontend_port():
    response = TestClient(app).options(
        "/api/cards",
        headers={
            "Origin": "http://127.0.0.1:5174",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "content-type",
        },
    )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://127.0.0.1:5174"
