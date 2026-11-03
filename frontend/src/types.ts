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
  retrieved_contexts: Array<{ source: string; content: string; metadata: Record<string, unknown> }>;
  result: ReadingResult;
}


