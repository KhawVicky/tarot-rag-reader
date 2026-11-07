export type Orientation = "upright" | "reversed";
export type SpreadType = "single" | "three_cards" | "past_present_future" | "situation_challenge_advice";

export interface Spread {
  id: SpreadType;
  name: string;
  positions: string[];
  description: string;
}

export interface CardCatalogItem {
  card_name: string;
  arcana: string;
  suit: string | null;
  number: number | null;
  element: string | null;
  keywords: string[];
}

export interface CardMeanings extends CardCatalogItem {
  upright_meaning: string;
  reversed_meaning: string;
  symbols: string;
  character_description: string;
  general_interpretation: string;
  relationships: string;
  numerology: string;
  story_background: string;
}

export interface DrawnCard {
  card_name: string;
  orientation: Orientation;
  position?: string;
}

export interface ReadingResult {
  spread_synthesis: string;
  single_card_analysis?: string[];
  card_interaction: string;
  element_analysis: string;
  numerology_analysis: string;
  overall_message: string;
  direct_answer: string;
  advice: string;
  reading_notice?: string;
}

export interface ReadingResponse {
  question: string;
  spread_type: SpreadType;
  cards: DrawnCard[];
  reading_source?: "draw" | "manual";
  record_id?: number | null;
  retrieved_contexts: Array<{ source: string; content: string; metadata: Record<string, unknown> }>;
  result: ReadingResult;
}

export interface ReadingRecord {
  id: number;
  created_at: string;
  question: string;
  spread_type: SpreadType;
  spread_name: string;
  reading_source: "draw" | "manual";
  cards: Array<DrawnCard & { meanings: CardMeanings }>;
  result: ReadingResult;
  retrieved_contexts: Array<{ source: string; content: string; metadata: Record<string, unknown> }>;
}

export interface ReadingRecordsPage {
  records: ReadingRecord[];
  next_offset: number;
  has_more: boolean;
}


