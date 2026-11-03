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
