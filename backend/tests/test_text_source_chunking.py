from app.rag.chunking import chunks_from_text_file


def test_chunks_from_text_file_reads_ocr_sidecar():
    source = "tests/fixtures/tarot_ocr_sample.txt"
    chunks = chunks_from_text_file(source)

    assert chunks
    assert chunks[0].metadata["source"] == "tarot_source_text"
    assert chunks[0].metadata["section"] == "ocr_text"
    assert "太阳牌" in chunks[0].content
