from app.rag.vector_store import rebuild_index


def main() -> None:
    try:
        count = rebuild_index()
    except Exception as exc:
        print(f"Index build failed: {exc}")
        raise SystemExit(1) from exc
    else:
        print(f"Indexed {count} tarot knowledge chunks.")


if __name__ == "__main__":
    main()
