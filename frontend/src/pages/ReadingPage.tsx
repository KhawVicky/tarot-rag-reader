import { Plus, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

import { createReading, fetchCards, fetchSpreads } from "../api";
import PageIntro from "../components/PageIntro";
import QuestionForm from "../components/QuestionForm";
import ReadingLoadingOverlay from "../components/ReadingLoadingOverlay";
import SpreadSelector from "../components/SpreadSelector";
import TarotCardFace from "../components/TarotCardFace";
import type { CardCatalogItem, DrawnCard, Spread, SpreadType } from "../types";

const SPREAD_TYPES: SpreadType[] = ["single", "three_cards", "past_present_future", "situation_challenge_advice"];

const defaultCard = (position = "核心讯息"): DrawnCard => ({ card_name: "", orientation: "upright", position });

function isSpreadType(value: unknown): value is SpreadType {
  return typeof value === "string" && SPREAD_TYPES.includes(value as SpreadType);
}

export default function ReadingPage() {
  const navigate = useNavigate();
  const [question, setQuestion] = useState("");
  const [spreads, setSpreads] = useState<Spread[]>([]);
  const [cardsCatalog, setCardsCatalog] = useState<CardCatalogItem[]>([]);
  const [spreadType, setSpreadType] = useState<SpreadType>("single");
  const [cards, setCards] = useState<DrawnCard[]>([defaultCard()]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([fetchSpreads(), fetchCards()])
      .then(([spreadData, cardData]) => {
        setSpreads(spreadData);
        setCardsCatalog(cardData);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "读取牌阵失败"));
  }, []);

  useEffect(() => {
    const stored = sessionStorage.getItem("pendingReading");
    if (!stored) return;

    try {
      const pending = JSON.parse(stored) as { spreadType?: unknown; cards?: unknown };
      if (isSpreadType(pending.spreadType) && Array.isArray(pending.cards) && pending.cards.length > 0) {
        setSpreadType(pending.spreadType);
        setCards(pending.cards as DrawnCard[]);
      }
    } catch {
      // Ignore an incomplete handoff and keep the blank manual form usable.
    } finally {
      sessionStorage.removeItem("pendingReading");
    }
  }, []);

  const selectedSpread = useMemo(() => spreads.find((spread) => spread.id === spreadType), [spreads, spreadType]);
  const cardDetailsByName = useMemo(() => new Map(cardsCatalog.map((card) => [card.card_name, card])), [cardsCatalog]);
  const requiredCount = selectedSpread?.positions.length ?? (spreadType === "single" ? 1 : 3);

  function changeSpread(next: SpreadType) {
    const spread = spreads.find((item) => item.id === next);
    const nextCount = spread?.positions.length ?? (next === "single" ? 1 : 3);
    setSpreadType(next);
    setCards((current) =>
      Array.from({ length: nextCount }, (_, index) => ({
        ...(current[index] ?? defaultCard()),
        position: spread?.positions[index] ?? `第 ${index + 1} 张`,
      })),
    );
  }

  function updateCard(index: number, patch: Partial<DrawnCard>) {
    setCards((current) => current.map((card, cardIndex) => (cardIndex === index ? { ...card, ...patch } : card)));
  }

  function addCard() {
    if (cards.length >= requiredCount) return;
    setCards((current) => [...current, defaultCard(selectedSpread?.positions[current.length] ?? `第 ${current.length + 1} 张`)]);
  }

  function removeCard(index: number) {
    if (cards.length <= 1) return;
    setCards((current) => current.filter((_, cardIndex) => cardIndex !== index));
  }

  async function submit(trimmedQuestion: string) {
    setError("");
    if (cards.length !== requiredCount) {
      setError(`当前牌阵需要 ${requiredCount} 张牌。`);
      return;
    }
    if (cards.some((card) => !card.card_name)) {
      setError("请为每个位置选择牌名。");
      return;
    }
    setLoading(true);
    try {
      const response = await createReading(trimmedQuestion, spreadType, cards, "manual");
      sessionStorage.setItem("latestReading", JSON.stringify({ ...response, reading_source: "manual" }));
      navigate("/result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
      <PageIntro
        label="手动填写"
        title="手动填写牌面"
        description="先选择牌阵，再填写每个位置的牌面与正逆位，然后输入你的问题。"
        linkText="去抽牌桌"
        linkTo="/draw"
      />

      <div className="draw-page-layout">
        <SpreadSelector
          spreads={spreads}
          selected={spreadType}
          description="牌阵会决定需要填写的张数与每张牌的位置。"
          onChange={changeSpread}
        />

        <section className="panel draw-table-panel manual-table-panel">
          <div className="table-stage-heading">
            <div>
              <p className="section-kicker">当前牌阵</p>
              <h2 className="font-display text-2xl text-paleGold">{selectedSpread?.name ?? "正在加载牌阵"}</h2>
              <p className="table-stage-hint">横向填写每个位置的牌面与正逆位。</p>
            </div>
            <button className="shuffle-button" disabled={cards.length >= requiredCount} onClick={addCard} type="button">
              <Plus size={15} />
              新增牌
            </button>
          </div>

          <div className={`manual-card-grid ${requiredCount === 1 ? "manual-card-grid-single" : "manual-card-grid-three"}`}>
            {cards.map((card, index) => (
              <div className="manual-card-slot" key={`${card.position}-${index}`}>
                <div className="manual-card-heading">
                  <span>{card.position}</span>
                  <button aria-label={`删除${card.position ?? `第 ${index + 1} 张`}`} className="ghost-button" onClick={() => removeCard(index)} title="删除" type="button">
                    <Trash2 size={16} />
                  </button>
                </div>
                <div aria-live="polite" className="manual-card-preview">
                  {card.card_name ? (
                    <TarotCardFace key={card.card_name} card={card} details={cardDetailsByName.get(card.card_name)} />
                  ) : (
                    <div className="manual-card-preview-empty">
                      <span className="drawn-card-plus">＋</span>
                      <span>选择牌名</span>
                    </div>
                  )}
                </div>
                <select aria-label={`${card.position ?? `第 ${index + 1} 张`}牌名`} className="text-input manual-card-select" value={card.card_name} onChange={(event) => updateCard(index, { card_name: event.target.value })}>
                  <option value="">选择牌名</option>
                  {cardsCatalog
                    .filter((item) => !cards.some((selected) => selected.card_name === item.card_name) || item.card_name === card.card_name)
                    .map((item) => (
                      <option key={item.card_name} value={item.card_name}>
                        {item.card_name}
                      </option>
                    ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ["upright", "正位"],
                    ["reversed", "逆位"],
                  ].map(([value, label]) => (
                    <button
                      aria-label={`${card.position ?? `第 ${index + 1} 张`}${label}`}
                      aria-pressed={card.orientation === value}
                      className={`orientation-button ${card.orientation === value ? "orientation-active" : ""}`}
                      key={value}
                      onClick={() => updateCard(index, { orientation: value as DrawnCard["orientation"] })}
                      type="button"
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {error ? <div className="error-box">{error}</div> : null}

          <QuestionForm
            question={question}
            onQuestionChange={setQuestion}
            onSubmit={submit}
            onAttempt={() => setError("")}
            loading={loading}
            description="选择牌面后，直接在这里输入问题即可开始解读。"
          />
        </section>
      </div>
      {loading ? <ReadingLoadingOverlay /> : null}
    </section>
  );
}
