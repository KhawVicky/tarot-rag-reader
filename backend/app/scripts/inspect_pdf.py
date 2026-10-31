from pathlib import Path

from app.config import get_settings
from app.rag.chunking import extract_pdf_pages, chunks_from_text_file


def main() -> None:
    settings = get_settings()
    if settings.tarot_source_text:
        text_chunks = chunks_from_text_file(Path(settings.tarot_source_text))
        total_chars = sum(len(chunk.content) for chunk in text_chunks)
        print(f"Text source chunks: {len(text_chunks)}")
        print(f"Text source characters: {total_chars}")
        print(text_chunks[0].content[:500].encode("unicode_escape").decode("ascii"))
        return

    if not settings.tarot_source_pdf:
        raise SystemExit("TAROT_SOURCE_PDF or TAROT_SOURCE_TEXT is not configured in .env.")

    pdf_path = Path(settings.tarot_source_pdf)
    try:
        pages = extract_pdf_pages(pdf_path)
    except ValueError as exc:
        print(f"PDF inspection failed: {exc}")
        raise SystemExit(2) from exc
    total_chars = sum(len(text) for _, text in pages)
    print(f"Extractable pages: {len(pages)}")
    print(f"Extractable characters: {total_chars}")
    first_page, first_text = pages[0]
    print(f"Sample page: {first_page}")
    print(first_text[:500].encode("unicode_escape").decode("ascii"))


if __name__ == "__main__":
    main()
