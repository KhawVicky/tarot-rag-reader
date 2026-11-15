from typing import Literal

from pydantic import BaseModel, Field, field_validator, model_validator


Orientation = Literal["upright", "reversed"]
SpreadType = Literal["single", "three_cards", "past_present_future", "situation_challenge_advice"]
ReadingSource = Literal["draw", "manual"]


class Spread(BaseModel):
    id: SpreadType
    name: str
    positions: list[str]
    description: str


class CardCatalogItem(BaseModel):
    card_name: str
    arcana: str
    suit: str | None = None
    number: int | None = None
    element: str | None = None
    keywords: list[str]


class DrawnCard(BaseModel):
    card_name: str = Field(min_length=1)
    orientation: Orientation
    position: str | None = None


class ReadingRequest(BaseModel):
    question: str = Field(min_length=2, max_length=500)
    spread_type: SpreadType
    cards: list[DrawnCard] = Field(min_length=1, max_length=3)
    reading_source: ReadingSource = "draw"

    @field_validator("question")
    @classmethod
    def normalize_question(cls, value: str) -> str:
        return value.strip()

    @model_validator(mode="after")
    def validate_spread_card_count(self) -> "ReadingRequest":
        expected = 1 if self.spread_type == "single" else 3
        if len(self.cards) != expected:
            raise ValueError(f"{self.spread_type} requires exactly {expected} card(s)")
        return self


class RetrievedContext(BaseModel):
    source: str
    content: str
    metadata: dict


class ReadingResult(BaseModel):
    spread_synthesis: str
    single_card_analysis: list[str] = Field(default_factory=list)
    card_interaction: str = ""
    element_analysis: str = ""
    numerology_analysis: str = ""
    overall_message: str = ""
    direct_answer: str
    advice: str = ""
    reading_notice: str = ""


class ReadingResponse(BaseModel):
    question: str
    spread_type: SpreadType
    reading_source: ReadingSource = "draw"
    cards: list[DrawnCard]
    retrieved_contexts: list[RetrievedContext]
    result: ReadingResult
    record_id: int | None = None

