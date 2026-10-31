import re
import time

from google import genai

from app.config import Settings


class GeminiEmbeddingFunction:
    def __init__(self, settings: Settings):
        api_key = settings.active_gemini_api_key
        if not api_key:
            raise RuntimeError("GEMINI_API_KEY is required for embedding and retrieval.")
        self.model = settings.gemini_embedding_model
        self.client = genai.Client(api_key=api_key)

    def __call__(self, input: list[str]) -> list[list[float]]:
        vectors: list[list[float]] = []
        for start in range(0, len(input), 64):
            batch = input[start : start + 64]
            response = self._embed_with_retry(batch)
            vectors.extend(embedding.values for embedding in response.embeddings)
        return vectors

    def _embed_with_retry(self, batch: list[str]):
        for attempt in range(6):
            try:
                return self.client.models.embed_content(model=self.model, contents=batch)
            except Exception as exc:
                message = str(exc)
                if "RESOURCE_EXHAUSTED" not in message and "429" not in message:
                    raise
                retry_seconds = _retry_delay_seconds(message)
                time.sleep(retry_seconds + attempt)
        return self.client.models.embed_content(model=self.model, contents=batch)


def _retry_delay_seconds(message: str) -> float:
    match = re.search(r"retry in ([0-9.]+)s", message, re.IGNORECASE)
    if match:
        return float(match.group(1))
    return 20.0
