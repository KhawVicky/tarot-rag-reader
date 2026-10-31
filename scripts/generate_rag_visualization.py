import json
from pathlib import Path
import sys


ROOT = Path(__file__).resolve().parents[1]
TEMPLATE = ROOT / "scripts" / "rag_visualization.html.tmpl"
OUTPUT = Path(r"C:\Users\khawv\.codex\visualizations\2026\10\09\01a120ad-1aac-7c12-a495-842a7c797006\rag-chunking-embedding.html")
sys.path.insert(0, str(ROOT / "backend"))

from app.rag.vector_store import get_visualization_snapshot


def main() -> None:
    snapshot = get_visualization_snapshot()
    slim_snapshot = {
        key: value
        for key, value in snapshot.items()
        if key != "points"
    }
    slim_snapshot["points"] = [
        {
            "id": point["id"],
            "index": point["index"],
            "content": point["content"],
            "content_length": point["content_length"],
            "metadata": point["metadata"],
            "source": point["source"],
            "section": point["section"],
            "x": point["x"],
            "y": point["y"],
            "vector_preview": point["vector_preview"],
            "vector_stats": point["vector_stats"],
        }
        for point in snapshot["points"]
    ]
    payload = json.dumps(slim_snapshot, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    html = TEMPLATE.read_text(encoding="utf-8").replace("__RAG_DATA__", payload)
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    OUTPUT.write_text(html, encoding="utf-8")
    print(f"wrote {OUTPUT}")
    print(f"chunks={snapshot['indexed_chunk_count']} dimensions={snapshot['dimensions']} points={len(snapshot['points'])}")


if __name__ == "__main__":
    main()
