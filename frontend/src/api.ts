import type { CardCatalogItem, DrawnCard, ReadingResponse, Spread, SpreadType } from "./types";

const configuredApiBase = (import.meta.env.VITE_API_BASE ?? "").trim();
const API_BASE = configuredApiBase
  ? /^https?:\/\//i.test(configuredApiBase)
    ? configuredApiBase.replace(/\/+$/, "")
    : `https://${configuredApiBase.replace(/\/+$/, "")}`
  : "http://localhost:8000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
    ...init,
  });
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.detail || `请求失败：${response.status}`);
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

export function createReading(question: string, spreadType: SpreadType, cards: DrawnCard[]) {
  return request<ReadingResponse>("/api/readings", {
    method: "POST",
    body: JSON.stringify({ question, spread_type: spreadType, cards }),
  });
}
