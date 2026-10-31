from app.rag.chunking import chunks_from_card_catalog


def test_card_chunking_contains_required_sections():
    chunks = chunks_from_card_catalog(
        [
            {
                "card_name": "太阳",
                "arcana": "major",
                "suit": None,
                "number": 19,
                "element": "火",
                "upright_meaning": "清晰、活力与开放。",
                "reversed_meaning": "信心不足或延迟。",
                "symbols": "太阳、孩子、旗帜。",
                "character_description": "开放而明亮。",
                "general_interpretation": "生命力与可见成果。",
                "keywords": ["清晰", "活力"],
                "relationships": "与火元素牌互相增强。",
                "numerology": "19 结合 1 与 9。",
                "story_background": "走向坦率与光明。",
            }
        ]
    )
    sections = {chunk.metadata["section"] for chunk in chunks}

    assert {"general", "orientation", "symbolic_links"}.issubset(sections)
