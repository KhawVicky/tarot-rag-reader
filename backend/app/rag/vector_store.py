import math
import re
from pathlib import Path

from app.config import Settings, get_settings
from app.knowledge import load_tarot_cards, validate_tarot_cards
from app.models import DrawnCard, RetrievedContext
from app.rag.chunking import KnowledgeChunk, chunks_from_card_catalog, chunks_from_pdf, chunks_from_text_file, split_text
from app.rag.gemini_embedding import GeminiEmbeddingFunction
from app.rag.local_embedding import LocalHashEmbeddingFunction


_visualization_cache: dict[tuple[str, str, str, str, int], dict] = {}


def _embedding_function(settings: Settings):
    if settings.embedding_provider == "gemini":
        return GeminiEmbeddingFunction(settings)
    return LocalHashEmbeddingFunction()


def get_collection(settings: Settings | None = None):
    import chromadb
    from chromadb.config import Settings as ChromaSettings

    settings = settings or get_settings()
    client = chromadb.PersistentClient(
        path=str(settings.vector_store_path),
        settings=ChromaSettings(anonymized_telemetry=False),
    )
    return client.get_or_create_collection(
        name=settings.chroma_collection,
        embedding_function=_embedding_function(settings),
        metadata={"hnsw:space": "cosine"},
    )


def build_knowledge_chunks(settings: Settings | None = None) -> list[KnowledgeChunk]:
    settings = settings or get_settings()
    cards = load_tarot_cards(settings.knowledge_base_path)
    validate_tarot_cards(cards)
    chunks = chunks_from_card_catalog(cards)
    if settings.tarot_source_pdf:
        chunks.extend(chunks_from_pdf(Path(settings.tarot_source_pdf)))
    if settings.tarot_source_text:
        chunks.extend(chunks_from_text_file(Path(settings.tarot_source_text)))
    return chunks


def rebuild_index(settings: Settings | None = None) -> int:
    import chromadb
    from chromadb.config import Settings as ChromaSettings

    settings = settings or get_settings()
    chunks = build_knowledge_chunks(settings)
    client = chromadb.PersistentClient(
        path=str(settings.vector_store_path),
        settings=ChromaSettings(anonymized_telemetry=False),
    )
    try:
        client.delete_collection(settings.chroma_collection)
    except Exception:
        pass
    collection = client.get_or_create_collection(
        name=settings.chroma_collection,
        embedding_function=_embedding_function(settings),
        metadata={"hnsw:space": "cosine"},
    )
    collection.add(
        ids=[chunk.id for chunk in chunks],
        documents=[chunk.content for chunk in chunks],
        metadatas=[chunk.metadata for chunk in chunks],
    )
    _visualization_cache.clear()
    return len(chunks)


def build_retrieval_query(question: str, spread_name: str, cards: list[DrawnCard]) -> str:
    card_text = "；".join(
        f"{card.position or ''} {card.card_name} {'正位' if card.orientation == 'upright' else '逆位'}"
        for card in cards
    )
    return f"用户问题：{question}\n牌阵：{spread_name}\n抽到的牌：{card_text}\n请检索牌义、正逆位、象征、元素、数字学、牌组关系。"


_LEXICAL_TOKEN_PATTERN = re.compile(r"[a-z0-9]+|[\u4e00-\u9fff]")

_SOURCE_MAJOR_NAMES = {
    "愚人": "愚人", "魔术师": "魔術師", "女祭司": "女祭司", "女皇": "皇后", "皇帝": "皇帝",
    "教皇": "教宗", "恋人": "戀人", "战车": "戰車", "力量": "力量", "隐士": "隱士",
    "命运之轮": "命運之輪", "正义": "正義", "倒吊人": "吊人", "死神": "死神", "节制": "節制",
    "恶魔": "惡魔", "高塔": "塔", "星星": "星星", "月亮": "月亮", "太阳": "太陽",
    "审判": "審判", "世界": "世界",
}
_SOURCE_SUITS = {"权杖": "權杖", "圣杯": "聖杯", "宝剑": "寶劍", "星币": "錢幣"}
_SOURCE_COURTS = {"侍从": "侍者", "骑士": "騎士", "皇后": "王后", "国王": "國王"}
_QUESTION_CHARS = str.maketrans({
    "这": "這", "们": "們", "关": "關", "系": "係", "沟": "溝", "会": "會", "应": "應",
    "该": "該", "现": "現", "职": "職", "选": "選", "择": "擇", "发": "發", "试": "試",
    "学": "學", "习": "習", "数": "數", "据": "據", "资": "資", "业": "業", "动": "動",
})
_CARD_HEADING = re.compile(r"(?m)^(?P<title>[^\r\n]{1,12})\r?\n[A-Za-z][A-Za-z .']{1,70}\s*$")


def _source_card_names(card_name: str) -> set[str]:
    names = {card_name}
    if card_name in _SOURCE_MAJOR_NAMES:
        names.add(_SOURCE_MAJOR_NAMES[card_name])
    for suit, source_suit in _SOURCE_SUITS.items():
        if card_name.startswith(suit):
            suffix = card_name[len(suit):]
            names.add(source_suit + _SOURCE_COURTS.get(suffix, suffix))
            break
    return names


def _upright_subsection_excerpt(body: str, question: str) -> str:
    headings = list(re.finditer(r"(?m)^★([^\r\n]+)", body))
    sections = {}
    for index, heading in enumerate(headings):
        end = headings[index + 1].start() if index + 1 < len(headings) else len(body)
        sections.setdefault(heading.group(1).strip(), body[heading.end():end].strip())

    excerpts = []
    for label, max_chars in (("人物", 600), ("事件", 220)):
        chunks = split_text(sections.get(label, ""), max_chars=max_chars, overlap=80)
        if chunks:
            best = max(chunks, key=lambda item: _source_relevance(item, question, "", []))
            excerpts.append(f"{label}：{best}")
    if excerpts:
        return "\n".join(excerpts)

    chunks = split_text(sections.get("牌面描述", ""), max_chars=850, overlap=100)
    return max(chunks, key=lambda item: _source_relevance(item, question, "", [])) if chunks else ""


def _structured_source_contexts(
    text: str, file_name: str, question: str, cards: list[DrawnCard], catalog_names: set[str]
) -> list[RetrievedContext]:
    """Use named card sections when a source has Chinese headings followed by English titles."""
    names = {alias: name for name in catalog_names for alias in _source_card_names(name)}
    headings = [match for match in _CARD_HEADING.finditer(text) if match.group("title").strip() in names]
    sections: dict[str, str] = {}
    for index, heading in enumerate(headings):
        name = names[heading.group("title").strip()]
        end = headings[index + 1].start() if index + 1 < len(headings) else len(text)
        sections.setdefault(name, text[heading.end():end])

    contexts = []
    normalized_question = question.translate(_QUESTION_CHARS)
    for card in cards:
        section = sections.get(card.card_name)
        if not section:
            continue
        reversed_marker = next((marker for marker in ("★逆位解析", "★逆位解讀", "★逆位解读") if marker in section), None)
        if card.orientation == "reversed":
            if reversed_marker:
                body = section.split(reversed_marker, 1)[1]
            else:
                headings = list(re.finditer(r"(?m)^★(?:牌義推演|牌义推演|正位解析)[ \t]*$", section))
                reverse_heading = next((heading for heading in headings[1:] if re.match(
                    r"[^\r\n]{0,20}逆位", section[heading.end():].lstrip("\r\n \t")
                )), None)
                if not reverse_heading:
                    continue
                body = section[reverse_heading.end():]
            orientation = "reversed"
        else:
            body = section.split(reversed_marker, 1)[0] if reversed_marker else section
            marker = next((value for value in ("★牌義推演", "★牌义推演", "★正位解析") if value in body), None)
            if marker:
                body = body.split(marker, 1)[1]
            else:
                subsection_excerpt = _upright_subsection_excerpt(body, normalized_question)
                if subsection_excerpt:
                    contexts.append(RetrievedContext(
                        source="tarot_source_text",
                        content=subsection_excerpt,
                        metadata={"source": "tarot_source_text", "file_name": file_name, "section": "card_specific", "source_card_name": card.card_name, "orientation": "upright"},
                    ))
                    continue
            orientation = "upright"
        body = re.split(r"\n★", body, maxsplit=1)[0]
        excerpts = split_text(body.strip(), max_chars=850, overlap=100)
        if not excerpts:
            continue
        excerpt = max(excerpts, key=lambda item: _source_relevance(item, normalized_question, "", []))
        contexts.append(RetrievedContext(
            source="tarot_source_text",
            content=excerpt,
            metadata={"source": "tarot_source_text", "file_name": file_name, "section": "card_specific", "source_card_name": card.card_name, "orientation": orientation},
        ))

    return contexts


def _structured_method_context(
    text: str, file_name: str, principles: RetrievedContext | None = None
) -> RetrievedContext | None:
    excerpts = []
    headings = ["注意相似牌與相反牌", "將所有的牌結合成一個故事"]
    if principles and principles.metadata.get("repeated_numbers"):
        headings.append("尋找同號牌")
    if principles and principles.metadata.get("repeated_suits"):
        headings.append("數小牌四個牌組的比例")
    for heading in headings:
        match = re.search(r"◎\s*" + re.escape(heading) + r"\s*\n([^\n]+)", text)
        if match:
            excerpts.append(f"{heading}：{match.group(1).strip()}")
    if not excerpts:
        return None
    return RetrievedContext(source="tarot_source_text", content="\n".join(excerpts), metadata={
        "source": "tarot_source_text", "file_name": file_name, "section": "interpretation_method",
    })


def _structured_principles_context(
    text: str, file_name: str, cards: list[DrawnCard], rows: list[tuple[str, str, dict]]
) -> RetrievedContext | None:
    """Select the source's suit and number principles for the actual minor cards."""
    suits: set[str] = set()
    numbers: set[int] = set()
    suit_cards: dict[str, list[str]] = {}
    number_cards: dict[int, list[str]] = {}
    for card in cards:
        metadata = next((row[2] for row in rows if row[2].get("card_name") == card.card_name
                         and row[2].get("section") == "orientation"), {})
        if metadata.get("arcana") != "minor":
            continue
        suit = metadata.get("suit")
        number = metadata.get("number")
        if suit in _SOURCE_SUITS:
            suits.add(suit)
            suit_cards.setdefault(suit, []).append(card.card_name)
        if isinstance(number, int) and 1 <= number <= 10:
            numbers.add(number)
            number_cards.setdefault(number, []).append(card.card_name)

    excerpts: list[str] = []
    included_suits: list[str] = []
    included_numbers: list[int] = []
    for suit in sorted(suits):
        heading = _SOURCE_SUITS[suit] + "牌組"
        match = re.search(r"(?m)^◎\s*" + re.escape(heading) + r"[^\r\n]*\r?\n([^\r\n]+)", text)
        if match:
            excerpts.append(f"{heading}：{match.group(1).strip()[:350]}")
            included_suits.append(suit)
    for number in sorted(numbers):
        digits = "|".join(re.escape(value) for value in {str(number), str(number).translate(str.maketrans('0123456789', '０１２３４５６７８９'))})
        match = re.search(r"(?m)^◎\s*(?:" + digits + r")是[^\r\n]*\r?\n([^\r\n]+)", text)
        if match:
            excerpts.append(f"数字{number}：{match.group(1).strip()[:350]}")
            included_numbers.append(number)
    if not excerpts:
        return None
    return RetrievedContext(source="tarot_source_text", content="\n".join(excerpts), metadata={
        "source": "tarot_source_text", "file_name": file_name, "section": "element_number_principles",
        "suits": included_suits, "numbers": included_numbers,
        "repeated_suits": {suit: names for suit, names in sorted(suit_cards.items()) if len(names) > 1},
        "repeated_numbers": {str(number): names for number, names in sorted(number_cards.items()) if len(names) > 1},
    })


def _lexical_tokens(text: str) -> set[str]:
    return set(_LEXICAL_TOKEN_PATTERN.findall(text.lower()))


def _rank_retrieval_rows(rows: list[tuple[str, str, dict]], query: str) -> list[tuple[str, str, dict]]:
    query_tokens = _lexical_tokens(query)
    section_priority = {"orientation": 3, "general": 2, "symbolic_links": 1}

    def score(row: tuple[str, str, dict]) -> tuple[int, int]:
        _, document, metadata = row
        overlap = len(query_tokens & _lexical_tokens(document))
        priority = section_priority.get(str(metadata.get("section", "")), 0)
        return overlap, priority

    return sorted(rows, key=score, reverse=True)


def _source_relevance(text: str, question: str, spread_name: str, cards: list[DrawnCard]) -> int:
    """Prefer meaningful Chinese phrases and exact card names over individual characters."""
    document = text.lower().translate(_QUESTION_CHARS)
    score = 0
    for card in cards:
        if any(name.lower() in document for name in _source_card_names(card.card_name)):
            score += 8
    generic_terms = {"单张牌", "三张牌", "第一张", "第二张", "第三张", "核心讯息"}
    for phrase in (question, spread_name, *(card.position or "" for card in cards)):
        cleaned = re.sub(r"[^a-z0-9\u4e00-\u9fff]", "", phrase.lower().translate(_QUESTION_CHARS))
        if len(cleaned) >= 2 and cleaned not in generic_terms:
            score += sum(1 for index in range(len(cleaned) - 1) if cleaned[index:index + 2] in document)
    return score


def retrieve_contexts(question: str, spread_name: str, cards: list[DrawnCard], limit: int = 18) -> list[RetrievedContext]:
    # Render Free can terminate native Chroma operations with status 132 on request.
    # The deployed catalog is small enough to rank in-process without loading Chroma.
    chunks = build_knowledge_chunks()
    rows = [
        (chunk.id, chunk.content, dict(chunk.metadata))
        for chunk in chunks
    ]
    contexts: list[RetrievedContext] = []
    seen_ids: set[str] = set()

    def append_rows(selected_rows: list[tuple[str, str, dict]]) -> None:
        for chunk_id, document, metadata in selected_rows:
            if str(chunk_id) in seen_ids:
                continue
            seen_ids.add(str(chunk_id))
            contexts.append(
                RetrievedContext(
                    source=str(metadata.get("source", "unknown")),
                    content=document,
                    metadata=metadata,
                )
            )

    # Give each card its orientation and general meaning before adding optional detail.
    for section in ("orientation", "general"):
        for card in cards:
            card_rows = [
                row for row in rows
                if row[2].get("card_name") == card.card_name and row[2].get("section") == section
            ]
            if len(contexts) < limit:
                if section == "orientation" and card_rows:
                    chunk_id, document, metadata = card_rows[0]
                    if " 正位：" in document and " 逆位：" in document:
                        upright, reversed_meaning = document.split(" 正位：", 1)[1].split(" 逆位：", 1)
                        label, meaning = ("正位", upright) if card.orientation == "upright" else ("逆位", reversed_meaning)
                        card_rows = [(chunk_id, f"{card.card_name} {label}：{meaning}", metadata)]
                append_rows(card_rows[:1])

    source_rows = [row for row in rows if row[2].get("source") in {"tarot_source_text", "tarot_source_pdf"}]
    settings = get_settings()
    source_path = Path(settings.tarot_source_text) if settings.tarot_source_text else None
    structured_sources: list[RetrievedContext] = []
    if source_path and any(row[2].get("file_name") == source_path.name for row in source_rows):
        source_text = source_path.read_text(encoding="utf-8")
        catalog_names = {str(row[2]["card_name"]) for row in rows if row[2].get("source") == "tarot_card_catalog"}
        structured_sources = _structured_source_contexts(source_text, source_path.name, question, cards, catalog_names)
        for context in structured_sources:
            if len(contexts) < limit:
                contexts.append(context)
        principles = _structured_principles_context(source_text, source_path.name, cards, rows) if structured_sources else None
        method = _structured_method_context(source_text, source_path.name, principles) if structured_sources and len(cards) > 1 else None
        if method and len(contexts) < limit:
            contexts.append(method)
        if principles and len(contexts) < limit:
            contexts.append(principles)

    for card in cards:
        card_rows = [row for row in rows if row[2].get("card_name") == card.card_name and row[2].get("section") == "symbolic_links"]
        if len(contexts) < limit:
            append_rows(card_rows[:1])

    if len(contexts) < limit and not structured_sources:
        ranked_sources = sorted(
            source_rows,
            key=lambda row: _source_relevance(row[1], question, spread_name, cards),
            reverse=True,
        )
        relevant = [row for row in ranked_sources if any(
            name in row[1] for card in cards for name in _source_card_names(card.card_name)
        )]
        append_rows(relevant[:min(2, limit - len(contexts))])

        # A dedicated interpretation-method excerpt complements card-specific excerpts.
        method_terms = ("结合三张牌", "结合多张牌", "结合所有的牌", "结合所有牌", "結合三張牌", "結合多張牌", "結合所有的牌", "結合所有牌")
        methods = [
            row for row in source_rows
            if any(term in row[1] for term in method_terms)
            and not any(title in row[1][:150] for title in ("目录", "目錄"))
        ]
        if len(contexts) < limit:
            append_rows([row for row in methods if row[0] not in seen_ids][:1])
    return contexts[:limit]


def _normalize(values: list[float]) -> tuple[list[float], float]:
    norm = math.sqrt(sum(value * value for value in values))
    if not norm:
        return [0.0 for _ in values], 0.0
    return [value / norm for value in values], norm


def _power_iteration(rows: list[list[float]], phase: float) -> tuple[list[float], list[float], float]:
    """Find one deterministic principal direction without adding a numerical dependency."""
    dimensions = len(rows[0])
    direction, _ = _normalize([math.sin((index + 1) * phase) + math.cos((index + 1) * phase * 0.37) for index in range(dimensions)])
    for _ in range(18):
        scores = [sum(value * direction[index] for index, value in enumerate(row)) for row in rows]
        candidate = [
            sum(score * row[index] for score, row in zip(scores, rows))
            for index in range(dimensions)
        ]
        candidate, candidate_norm = _normalize(candidate)
        if not candidate_norm:
            break
        if sum(left * right for left, right in zip(candidate, direction)) < 0:
            candidate = [-value for value in candidate]
        direction = candidate

    scores = [sum(value * direction[index] for index, value in enumerate(row)) for row in rows]
    variance = sum(score * score for score in scores)
    return direction, scores, variance


def _project_embeddings(vectors: list[list[float]]) -> tuple[list[tuple[float, float]], list[float]]:
    if not vectors:
        return [], [0.0, 0.0]

    dimensions = len(vectors[0])
    means = [sum(vector[index] for vector in vectors) / len(vectors) for index in range(dimensions)]
    centered = [[value - means[index] for index, value in enumerate(vector)] for vector in vectors]
    total_variance = sum(value * value for row in centered for value in row) or 1.0

    first_direction, first_scores, first_variance = _power_iteration(centered, 0.71)
    residual = [
        [value - first_scores[row_index] * first_direction[index] for index, value in enumerate(row)]
        for row_index, row in enumerate(centered)
    ]
    second_direction, second_scores, second_variance = _power_iteration(residual, 1.37)

    def scale_axis(values: list[float]) -> list[float]:
        minimum = min(values, default=0.0)
        maximum = max(values, default=1.0)
        span = maximum - minimum
        if span < 1e-9:
            return [0.5 for _ in values]
        return [(value - minimum) / span for value in values]

    x_values = scale_axis(first_scores)
    y_values = scale_axis(second_scores)
    coordinates = list(zip(x_values, y_values))
    explained = [first_variance / total_variance, second_variance / total_variance]
    return coordinates, [round(value, 4) for value in explained]


def _vector_preview(vector: list[float], buckets: int = 28) -> list[float]:
    if not vector:
        return []
    bucket_size = max(1, math.ceil(len(vector) / buckets))
    preview: list[float] = []
    for start in range(0, len(vector), bucket_size):
        bucket = vector[start : start + bucket_size]
        weight = sum(abs(value) for value in bucket) or 1.0
        preview.append(round(sum(value * abs(value) for value in bucket) / weight, 4))
    return preview[:buckets]


def _vector_stats(vector: list[float]) -> dict[str, float | int]:
    if not vector:
        return {"dimensions": 0, "norm": 0.0, "mean": 0.0, "min": 0.0, "max": 0.0, "non_zero": 0}
    return {
        "dimensions": len(vector),
        "norm": round(math.sqrt(sum(value * value for value in vector)), 4),
        "mean": round(sum(vector) / len(vector), 4),
        "min": round(min(vector), 4),
        "max": round(max(vector), 4),
        "non_zero": sum(abs(value) > 1e-8 for value in vector),
    }


def get_visualization_snapshot(settings: Settings | None = None, limit: int = 500) -> dict:
    settings = settings or get_settings()
    cache_key = (
        str(settings.vector_store_path),
        settings.chroma_collection,
        settings.embedding_provider,
        settings.gemini_embedding_model,
        limit,
    )
    if cache_key in _visualization_cache:
        return _visualization_cache[cache_key]

    collection = get_collection(settings)
    indexed_count = collection.count()
    if not indexed_count:
        snapshot = {
            "collection": settings.chroma_collection,
            "provider": settings.embedding_provider,
            "embedding_model": settings.gemini_embedding_model if settings.embedding_provider == "gemini" else "local-hash-768",
            "indexed_chunk_count": 0,
            "returned_chunk_count": 0,
            "dimensions": 0,
            "projection": {"method": "centered power-iteration PCA", "explained_variance": [0.0, 0.0]},
            "source_counts": {},
            "section_counts": {},
            "points": [],
        }
        _visualization_cache[cache_key] = snapshot
        return snapshot

    result = collection.get(
        limit=min(limit, indexed_count),
        include=["documents", "metadatas", "embeddings"],
    )
    ids = result.get("ids") or []
    documents = result.get("documents") or []
    metadatas = result.get("metadatas") or []
    raw_embeddings = result.get("embeddings")
    if raw_embeddings is None or len(raw_embeddings) != len(ids):
        raise RuntimeError("The vector store does not contain readable embeddings. Rebuild the index first.")

    vectors = [[float(value) for value in embedding] for embedding in raw_embeddings]
    coordinates, explained_variance = _project_embeddings(vectors)
    source_counts: dict[str, int] = {}
    section_counts: dict[str, int] = {}
    points = []
    for index, (chunk_id, content, metadata, vector, coordinate) in enumerate(
        zip(ids, documents, metadatas, vectors, coordinates)
    ):
        clean_metadata = {str(key): value for key, value in (metadata or {}).items()}
        source = str(clean_metadata.get("source", "unknown"))
        section = str(clean_metadata.get("section", "unknown"))
        source_counts[source] = source_counts.get(source, 0) + 1
        section_counts[section] = section_counts.get(section, 0) + 1
        points.append(
            {
                "id": str(chunk_id),
                "index": index,
                "content": content,
                "preview": " ".join(content.split())[:190],
                "content_length": len(content),
                "metadata": clean_metadata,
                "source": source,
                "section": section,
                "x": round(coordinate[0], 5),
                "y": round(coordinate[1], 5),
                "vector_preview": _vector_preview(vector),
                "vector_stats": _vector_stats(vector),
            }
        )

    snapshot = {
        "collection": settings.chroma_collection,
        "provider": settings.embedding_provider,
        "embedding_model": settings.gemini_embedding_model if settings.embedding_provider == "gemini" else "local-hash-768",
        "indexed_chunk_count": indexed_count,
        "returned_chunk_count": len(points),
        "dimensions": len(vectors[0]) if vectors else 0,
        "projection": {
            "method": "centered power-iteration PCA",
            "explained_variance": explained_variance,
        },
        "source_counts": source_counts,
        "section_counts": section_counts,
        "points": points,
    }
    _visualization_cache[cache_key] = snapshot
    return snapshot
