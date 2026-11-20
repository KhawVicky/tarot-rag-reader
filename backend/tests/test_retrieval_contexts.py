from types import SimpleNamespace

import pytest

from app.models import DrawnCard
from app.rag.chunking import KnowledgeChunk
from app.rag import vector_store


def _chunk(chunk_id, content, **metadata):
    return KnowledgeChunk(id=chunk_id, content=content, metadata=metadata)


def test_retrieval_includes_each_card_and_relevant_source(monkeypatch):
    cards = [
        DrawnCard(card_name="星币二", orientation="upright", position="过去"),
        DrawnCard(card_name="宝剑皇后", orientation="reversed", position="现在"),
        DrawnCard(card_name="月亮", orientation="upright", position="未来"),
    ]
    chunks = [
        _chunk(f"{card.card_name}:{section}", f"{card.card_name} {section}", source="tarot_card_catalog", card_name=card.card_name, section=section)
        for card in cards for section in ("general", "orientation", "symbolic_links")
    ]
    chunks += [
        _chunk("irrelevant", "关于旅行的说明", source="tarot_source_text"),
        _chunk("relevant", "友情关系中，月亮提醒人们留意误解。", source="tarot_source_text"),
        _chunk("method", "解牌秘笈：结合三张牌，观察不同位置之间的联系。", source="tarot_source_text"),
    ]
    monkeypatch.setattr(vector_store, "build_knowledge_chunks", lambda: chunks)

    contexts = vector_store.retrieve_contexts("友情关系如何发展", "过去 / 现在 / 未来", cards)
    assert len(contexts) == 11
    for card in cards:
        assert {c.metadata["section"] for c in contexts if c.metadata.get("card_name") == card.card_name} == {"orientation", "general", "symbolic_links"}
    assert any("友情关系" in c.content for c in contexts)
    assert any("解牌秘笈" in c.content for c in contexts)
    assert not any("旅行" in c.content for c in contexts)


def test_small_limit_distributes_card_context_before_extra_detail(monkeypatch):
    cards = [DrawnCard(card_name="太阳", orientation="upright"), DrawnCard(card_name="月亮", orientation="reversed")]
    chunks = [
        _chunk(f"{card.card_name}:{section}", section, source="tarot_card_catalog", card_name=card.card_name, section=section)
        for card in cards for section in ("orientation", "general", "symbolic_links")
    ]
    monkeypatch.setattr(vector_store, "build_knowledge_chunks", lambda: chunks)
    contexts = vector_store.retrieve_contexts("关系如何", "三张牌", cards, limit=2)
    assert [context.metadata["card_name"] for context in contexts] == ["太阳", "月亮"]


def test_catalog_context_only_includes_the_drawn_orientation(monkeypatch):
    card = DrawnCard(card_name="宝剑二", orientation="reversed")
    chunks = [_chunk("swords:orientation", "宝剑二 正位：犹豫。 逆位：僵局松动。", source="tarot_card_catalog", card_name=card.card_name, section="orientation")]
    monkeypatch.setattr(vector_store, "build_knowledge_chunks", lambda: chunks)
    monkeypatch.setattr(vector_store, "get_settings", lambda: SimpleNamespace(tarot_source_text=""))

    contexts = vector_store.retrieve_contexts("关系如何", "单张牌", [card])
    assert contexts[0].content == "宝剑二 逆位：僵局松动。"


def test_traditional_source_uses_correct_card_sections_and_orientations(monkeypatch, tmp_path):
    cards = [
        DrawnCard(card_name="圣杯二", orientation="upright"),
        DrawnCard(card_name="宝剑二", orientation="reversed"),
        DrawnCard(card_name="星币八", orientation="upright"),
    ]
    source = tmp_path / "source.txt"
    source.write_text(
        "聖杯二\nTWO of CUPS\n★牌義推演\n正位：平等合作。\n★逆位解析\n逆位：關係失衡。\n"
        "寶劍二\nTWO of SWORDS\n★牌義推演\n正位：尚未決定。\n★逆位解析\n逆位：打破僵局。\n"
        "錢幣八\nEIGHT of PENTACLES\n★牌義推演\n正位：專心學習技能。\n★逆位解析\n逆位：缺乏專注。\n"
        "◎ 注意相似牌與相反牌\n比較相似與對立的訊息。\n"
        "◎ 將所有的牌結合成一個故事\n把所有牌結合起來。\n",
        encoding="utf-8",
    )
    chunks = [
        _chunk(f"{card.card_name}:{section}", f"{card.card_name} {section}", source="tarot_card_catalog", card_name=card.card_name, section=section)
        for card in cards for section in ("general", "orientation", "symbolic_links")
    ]
    chunks.append(_chunk("source", source.read_text(encoding="utf-8"), source="tarot_source_text", file_name=source.name))
    monkeypatch.setattr(vector_store, "build_knowledge_chunks", lambda: chunks)
    monkeypatch.setattr(vector_store, "get_settings", lambda: SimpleNamespace(tarot_source_text=str(source)))

    contexts = vector_store.retrieve_contexts("工作上的关系如何", "三张牌", cards)
    sources = {c.metadata["source_card_name"]: c for c in contexts if c.metadata.get("section") == "card_specific"}
    assert set(sources) == {card.card_name for card in cards}
    assert "平等合作" in sources["圣杯二"].content and "關係失衡" not in sources["圣杯二"].content
    assert "打破僵局" in sources["宝剑二"].content and "尚未決定" not in sources["宝剑二"].content
    assert "專心學習技能" in sources["星币八"].content
    assert any(c.metadata.get("section") == "interpretation_method" for c in contexts)


def test_unrelated_source_is_not_sent_just_because_question_words_overlap(monkeypatch):
    card = DrawnCard(card_name="太阳", orientation="upright")
    chunks = [
        _chunk(f"sun:{section}", "太阳", source="tarot_card_catalog", card_name="太阳", section=section)
        for section in ("orientation", "general", "symbolic_links")
    ]
    chunks.append(_chunk("unrelated", "工作关系中的月亮可能令人犹豫。", source="tarot_source_text"))
    monkeypatch.setattr(vector_store, "build_knowledge_chunks", lambda: chunks)
    monkeypatch.setattr(vector_store, "get_settings", lambda: SimpleNamespace(tarot_source_text=""))

    contexts = vector_store.retrieve_contexts("工作关系如何", "单张牌", [card])
    assert all(c.source != "tarot_source_text" for c in contexts)


def test_source_principles_match_selected_minor_suits_and_numbers(monkeypatch, tmp_path):
    cards = [
        DrawnCard(card_name="权杖二", orientation="upright"),
        DrawnCard(card_name="圣杯二", orientation="reversed"),
        DrawnCard(card_name="宝剑国王", orientation="upright"),
    ]
    source = tmp_path / "source.txt"
    source.write_text(
        "權杖二\nTWO of WANDS\n★牌義推演\n行动的选择。\n★逆位解析\n迟疑。\n"
        "聖杯二\nTWO of CUPS\n★牌義推演\n关系的结合。\n★逆位解析\n关系的失衡。\n"
        "寶劍國王\nKING of SWORDS\n★牌義推演\n清晰的判断。\n★逆位解析\n固执。\n"
        "◎權杖牌組──火\n火代表行动。\n◎聖杯牌組──水\n水代表感情。\n"
        "◎寶劍牌組──風\n风代表思考。\n◎錢幣牌組──土\n土代表物质。\n"
        "◎2是結合與對立\n二表示两种力量。\n◎1是開始\n一表示开始。\n"
        "◎ 注意相似牌與相反牌\n比较牌之间的联系。\n"
        "◎ 將所有的牌結合成一個故事\n将牌整合。\n"
        "◎ 尋找同號牌\n相同的数字代表共同主题。\n"
        "◎ 數小牌四個牌組的比例\n相同的花色会强化主题。\n",
        encoding="utf-8",
    )
    metadata = [("权杖", 2), ("圣杯", 2), ("宝剑", 14)]
    chunks = [
        _chunk(f"{card.card_name}:{section}", f"{card.card_name} {section}", source="tarot_card_catalog",
               card_name=card.card_name, section=section, arcana="minor", suit=suit, number=number)
        for card, (suit, number) in zip(cards, metadata) for section in ("general", "orientation", "symbolic_links")
    ]
    chunks.append(_chunk("source", source.read_text(encoding="utf-8"), source="tarot_source_text", file_name=source.name))
    monkeypatch.setattr(vector_store, "build_knowledge_chunks", lambda: chunks)
    monkeypatch.setattr(vector_store, "get_settings", lambda: SimpleNamespace(tarot_source_text=str(source)))

    contexts = vector_store.retrieve_contexts("这段关系如何", "三张牌", cards)
    principles = next(c for c in contexts if c.metadata.get("section") == "element_number_principles")
    assert set(principles.metadata["suits"]) == {"权杖", "圣杯", "宝剑"}
    assert principles.metadata["numbers"] == [2]
    assert principles.metadata["repeated_numbers"] == {"2": ["权杖二", "圣杯二"]}
    assert principles.metadata["repeated_suits"] == {}
    method = next(c for c in contexts if c.metadata.get("section") == "interpretation_method")
    assert "尋找同號牌" in method.content
    assert "數小牌四個牌組的比例" not in method.content
    assert "土代表物质" not in principles.content
    assert all(any(c.metadata.get("section") == "symbolic_links" and c.metadata.get("card_name") == card.card_name
                   for c in contexts) for card in cards)
    assert {c.metadata["source_card_name"] for c in contexts if c.metadata.get("section") == "card_specific"} == {
        card.card_name for card in cards
    }


@pytest.mark.parametrize(("card_name", "source_name", "english"), [
    ("宝剑国王", "寶劍國王", "KING of SWORDS"),
    ("宝剑侍从", "寶劍侍者", "PAGE of SWORDS"),
    ("星币皇后", "錢幣王后", "QUEEN of PENTACLES"),
])
def test_upright_court_card_uses_person_and_event_sections(card_name, source_name, english):
    source = (
        f"{source_name}\n{english}\n只有关键词\n"
        "★牌面描述\n牌面象征。\n"
        "★人物\n具有认真学习和独立分析的能力。\n"
        "★事件\n适合学习新知识并安排具体行动。\n"
        "★逆位解析\n逆位内容不能混入正位。\n"
        "★實例\n无关的例子。\n"
    )
    card = DrawnCard(card_name=card_name, orientation="upright")
    contexts = vector_store._structured_source_contexts(source, "source.txt", "如何学习？", [card], {card_name})

    assert len(contexts) == 1
    assert contexts[0].metadata["orientation"] == "upright"
    assert "独立分析" in contexts[0].content
    assert "具体行动" in contexts[0].content
    assert "逆位内容" not in contexts[0].content
    assert "无关的例子" not in contexts[0].content


def test_court_card_relevance_matches_simplified_question_to_traditional_source():
    source = (
        "寶劍侍者\nPAGE of SWORDS\n关键词\n★人物\n"
        + "其他内容。" * 160
        + "她擅長學習新的技能。\n★事件\n可能收到消息。\n"
        + "★逆位解析\n逆位的含义。\n"
    )
    card = DrawnCard(card_name="宝剑侍从", orientation="upright")
    contexts = vector_store._structured_source_contexts(source, "source.txt", "怎样学习新技能？", [card], {card.card_name})
    assert "學習新的技能" in contexts[0].content
    assert "逆位的含义" not in contexts[0].content


def test_repeated_suit_metadata_excludes_court_numbers():
    cards = [DrawnCard(card_name="宝剑九", orientation="upright"),
             DrawnCard(card_name="宝剑国王", orientation="upright")]
    rows = [
        (str(number), "", {"card_name": card.card_name, "section": "orientation", "arcana": "minor",
                           "suit": "宝剑", "number": number})
        for card, number in zip(cards, [9, 14])
    ]
    source = (
        "◎寶劍牌組\n宝剑的思考主题。\n◎9是成果與獨處\n九的主题。\n"
        "◎ 數小牌四個牌組的比例\n重复花色强化相关主题。\n"
    )
    principles = vector_store._structured_principles_context(source, "source.txt", cards, rows)
    assert principles.metadata["numbers"] == [9]
    assert principles.metadata["repeated_numbers"] == {}
    assert principles.metadata["repeated_suits"] == {"宝剑": ["宝剑九", "宝剑国王"]}
    method = vector_store._structured_method_context(source, "source.txt", principles)
    assert "重複" in method.content or "重复" in method.content


def test_reversed_source_handles_repeated_heading_and_skips_missing_reverse():
    source = (
        "錢幣三\nTHREE of PENTACLES\n★牌義推演\n正位内容。\n"
        "★牌義推演\n錢幣三逆位说明团队失衡。\n★葵花錦囊\n结束。\n"
        "寶劍二\nTWO of SWORDS\n★牌義推演\n只有正位内容。\n"
    )
    cards = [DrawnCard(card_name="星币三", orientation="reversed"),
             DrawnCard(card_name="宝剑二", orientation="reversed")]
    contexts = vector_store._structured_source_contexts(source, "source.txt", "工作", cards, {c.card_name for c in cards})
    assert len(contexts) == 1
    assert contexts[0].metadata["source_card_name"] == "星币三"
    assert contexts[0].metadata["orientation"] == "reversed"
    assert "团队失衡" in contexts[0].content and "正位内容" not in contexts[0].content
