import type { CardCatalogItem, DrawnCard, ReadingRecordsPage, ReadingResponse, Spread, SpreadType } from "./types";

const configuredApiBase = (import.meta.env.VITE_API_BASE ?? "").trim();
const API_BASE = configuredApiBase
  ? /^https?:\/\//i.test(configuredApiBase)
    ? configuredApiBase.replace(/\/+$/, "")
    : `https://${configuredApiBase.replace(/\/+$/, "")}`
  : "http://localhost:8000";

const DEFAULT_REQUEST_TIMEOUT_MS = 75_000;
const READING_REQUEST_TIMEOUT_MS = 90_000;
const ANONYMOUS_KEY_STORAGE = "tarot.anonymous-owner-key.v1";
let volatileAnonymousOwnerKey: string | null = null;

function createAnonymousOwnerKey(): string {
  const randomBytes = window.crypto.getRandomValues(new Uint8Array(32));
  return Array.from(randomBytes, (value) => value.toString(16).padStart(2, "0")).join("");
}

function getAnonymousOwnerKey(): string {
  try {
    const storedKey = window.localStorage.getItem(ANONYMOUS_KEY_STORAGE);
    if (storedKey && /^[0-9a-f]{64}$/i.test(storedKey)) return storedKey;

    const key = createAnonymousOwnerKey();
    window.localStorage.setItem(ANONYMOUS_KEY_STORAGE, key);
    return key;
  } catch {
    volatileAnonymousOwnerKey ??= createAnonymousOwnerKey();
    return volatileAnonymousOwnerKey;
  }
}

async function request<T>(path: string, init?: RequestInit, timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS, identifyOwner = false): Promise<T> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    const headers = new Headers(init?.headers);
    if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
    if (identifyOwner) headers.set("X-Anonymous-User", getAnonymousOwnerKey());

    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error(path === "/api/readings" ? "解读等待超时，请稍后再试。" : "连接超时，请刷新页面重试。");
    }
    if (error instanceof TypeError) {
      throw new Error("网络连接中断，请检查手机网络后重试。");
    }
    throw error;
  } finally {
    window.clearTimeout(timeoutId);
  }

  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    const fallbackMessage = response.status === 429
      ? "当前解读请求较多，请稍等片刻再试。"
      : response.status === 503
        ? "解读服务暂时不可用，请稍后再试。"
        : `请求失败：${response.status}`;
    throw new Error(payload.detail || fallbackMessage);
  }
  return response.json() as Promise<T>;
}

export function fetchCards() {
  return request<CardCatalogItem[]>("/api/cards");
}

export function fetchDeck() {
  return request<DrawnCard[]>("/api/deck");
}

export function fetchSpreads() {
  return request<Spread[]>("/api/spreads");
}

export function createReading(question: string, spreadType: SpreadType, cards: DrawnCard[], readingSource: "draw" | "manual" = "draw") {
  return request<ReadingResponse>("/api/readings", {
    method: "POST",
    body: JSON.stringify({ question, spread_type: spreadType, cards, reading_source: readingSource }),
  }, READING_REQUEST_TIMEOUT_MS, true);
}

export function fetchReadingRecords(offset = 0, limit = 20) {
  return request<ReadingRecordsPage>(`/api/records?offset=${offset}&limit=${limit}`, undefined, DEFAULT_REQUEST_TIMEOUT_MS, true);
}
