import pytest

from app.models import ReadingRequest


def test_single_spread_accepts_one_card():
    payload = ReadingRequest(
        question="这次考试会顺利吗？",
        spread_type="single",
        cards=[{"card_name": "太阳", "orientation": "upright"}],
    )

    assert payload.spread_type == "single"


def test_three_card_spread_rejects_one_card():
    with pytest.raises(ValueError):
        ReadingRequest(
            question="这段感情未来如何？",
            spread_type="past_present_future",
            cards=[{"card_name": "恋人", "orientation": "upright"}],
        )

