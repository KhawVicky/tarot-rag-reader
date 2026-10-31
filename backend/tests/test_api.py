from fastapi.testclient import TestClient

from app.main import app, settings


def test_cards_endpoint_returns_catalog():
    client = TestClient(app)
    response = client.get("/api/cards")

    assert response.status_code == 200
    assert len(response.json()) == 78


def test_reading_endpoint_requires_gemini_key_when_missing():
    original_gemini_key = settings.gemini_api_key
    original_google_key = settings.google_api_key
    settings.gemini_api_key = ""
    settings.google_api_key = ""
    client = TestClient(app)
    try:
        response = client.post(
            "/api/readings",
            json={
                "question": "这次考试会顺利吗？",
                "spread_type": "single",
                "cards": [{"card_name": "太阳", "orientation": "upright"}],
            },
        )
    finally:
        settings.gemini_api_key = original_gemini_key
        settings.google_api_key = original_google_key

    assert response.status_code == 503
    assert "GEMINI_API_KEY" in response.json()["detail"]
