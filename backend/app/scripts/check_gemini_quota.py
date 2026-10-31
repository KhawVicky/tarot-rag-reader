from google import genai

from app.config import get_settings


def main() -> None:
    settings = get_settings()
    api_key = settings.active_gemini_api_key
    if not api_key:
        raise SystemExit("GEMINI_API_KEY is not configured in .env.")

    client = genai.Client(api_key=api_key)
    try:
        client.models.generate_content(model=settings.gemini_chat_model, contents="用一句中文回复：Gemini 可用。")
        if settings.embedding_provider == "gemini":
            client.models.embed_content(model=settings.gemini_embedding_model, contents=["quota check"])
    except Exception as exc:
        print(f"Gemini quota check failed: {exc}")
        raise SystemExit(1) from exc

    print("Gemini quota check passed.")


if __name__ == "__main__":
    main()
