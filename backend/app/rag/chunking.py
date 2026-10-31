from dataclasses import dataclass
from pathlib import Path

from pypdf import PdfReader


@dataclass(frozen=True)
class KnowledgeChunk:
    id: str
    content: str
    metadata: dict


def chunks_from_card_catalog(cards: list[dict]) -> list[KnowledgeChunk]:
    chunks: list[KnowledgeChunk] = []
    for card in cards:
        base = {
            "source": "tarot_card_catalog",
            "card_name": card["card_name"],
            "arcana": card["arcana"],
            "suit": card["suit"] or "",
            "number": card["number"] if card["number"] is not None else "",
            "element": card["element"] or "",
        }
        sections = {
            "general": f"{card['card_name']} 总体牌义：{card['general_interpretation']} 关键词：{'、'.join(card['keywords'])}",
            "orientation": f"{card['card_name']} 正位：{card['upright_meaning']} 逆位：{card['reversed_meaning']}",
            "symbolic_links": (
                f"{card['card_name']} 象征与人物：{card['symbols']} {card['character_description']} "
                f"数字学：{card['numerology']} 牌与牌关系：{card['relationships']} 背景故事：{card['story_background']}"
            ),
        }
        for section, content in sections.items():
            chunks.append(
                KnowledgeChunk(
                    id=f"catalog::{card['card_name']}::{section}",
                    content=content,
                    metadata=base | {"section": section},
                )
            )
    return chunks


def extract_pdf_pages(pdf_path: Path) -> list[tuple[int, str]]:
    if not pdf_path.exists():
        raise FileNotFoundError(f"RAG PDF not found: {pdf_path}")
    reader = PdfReader(str(pdf_path))
    pages: list[tuple[int, str]] = []
    for index, page in enumerate(reader.pages, start=1):
        text = (page.extract_text() or "").strip()
        if text:
            pages.append((index, text))
    if not pages:
        raise ValueError("PDF has no extractable text. Please OCR the PDF first, then rebuild the index.")
    return pages


def split_text(text: str, max_chars: int = 900, overlap: int = 120) -> list[str]:
    normalized = "\n".join(line.strip() for line in text.splitlines() if line.strip())
    if len(normalized) <= max_chars:
        return [normalized] if normalized else []

    chunks: list[str] = []
    start = 0
    while start < len(normalized):
        end = min(start + max_chars, len(normalized))
        window = normalized[start:end]
        split_at = max(window.rfind("。"), window.rfind("\n"), window.rfind("；"))
        if split_at > max_chars * 0.5:
            end = start + split_at + 1
            window = normalized[start:end]
        chunks.append(window.strip())
        if end >= len(normalized):
            break
        start = max(0, end - overlap)
    return chunks


def chunks_from_pdf(pdf_path: Path) -> list[KnowledgeChunk]:
    chunks: list[KnowledgeChunk] = []
    for page_number, text in extract_pdf_pages(pdf_path):
        for chunk_index, chunk_text in enumerate(split_text(text), start=1):
            chunks.append(
                KnowledgeChunk(
                    id=f"pdf::{pdf_path.name}::p{page_number}::{chunk_index}",
                    content=chunk_text,
                    metadata={
                        "source": "tarot_source_pdf",
                        "file_name": pdf_path.name,
                        "page": page_number,
                        "section": "pdf_text",
                    },
                )
            )
    return chunks


def chunks_from_text_file(text_path: Path | str) -> list[KnowledgeChunk]:
    text_path = Path(text_path)
    if not text_path.exists():
        raise FileNotFoundError(f"RAG text file not found: {text_path}")
    text = text_path.read_text(encoding="utf-8").strip()
    if not text:
        raise ValueError(f"RAG text file is empty: {text_path}")

    chunks: list[KnowledgeChunk] = []
    for chunk_index, chunk_text in enumerate(split_text(text), start=1):
        chunks.append(
            KnowledgeChunk(
                id=f"text::{text_path.name}::{chunk_index}",
                content=chunk_text,
                metadata={
                    "source": "tarot_source_text",
                    "file_name": text_path.name,
                    "section": "ocr_text",
                    "chunk": chunk_index,
                },
            )
        )
    return chunks
