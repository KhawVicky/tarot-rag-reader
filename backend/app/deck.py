from random import Random, SystemRandom

from app.models import CardCatalogItem, DrawnCard


def create_shuffled_deck(
    cards: list[CardCatalogItem],
    rng: Random | SystemRandom | None = None,
) -> list[DrawnCard]:
    randomizer = rng or SystemRandom()
    deck = [
        DrawnCard(
            card_name=card.card_name,
            orientation=randomizer.choice(("upright", "reversed")),
        )
        for card in cards
    ]
    randomizer.shuffle(deck)
    return deck
