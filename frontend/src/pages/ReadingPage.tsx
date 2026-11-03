import { Loader2, Plus, Trash2 } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { createReading, fetchCards, fetchSpreads } from "../api";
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

  async function submit(event: FormEvent) {
    event.preventDefault();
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
      const response = await createReading(question, spreadType, cards);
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
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="section-kicker">手动填写</p>
          <h1 className="font-display text-4xl text-paleGold sm:text-5xl">填写解读</h1>
          <p className="mt-3 text-sm text-[#b8aa9a]">手动指定牌面与正逆位，再输入你的问题。</p>
        </div>
        <Link className="text-sm text-oracleGold transition hover:text-paleGold" to="/draw">
          去抽牌桌 →
        </Link>
      </div>

      <div className="draw-page-layout">
        <section className="panel draw-spread-panel">
          <div>
            <p className="section-kicker">选择牌阵</p>
            <h2 className="font-display text-2xl text-paleGold">选择牌阵</h2>
            <p className="mt-2 text-sm leading-6 text-[#b8aa9a]">牌阵会决定需要填写的张数与每张牌的位置。</p>
          </div>

          <div className="draw-spread-list" aria-label="选择牌阵">
            {spreads.map((spread) => (
              <button
                aria-pressed={spreadType === spread.id}
                className={`choice-card draw-spread-option ${spreadType === spread.id ? "choice-card-active" : ""}`}
                key={spread.id}
                onClick={() => changeSpread(spread.id)}
                type="button"
              >
                <span className="spread-glyph" aria-hidden="true">
                  {spread.positions.map((position) => <i key={position} />)}
                </span>
                <div className="flex items-center justify-between gap-3">
                  <strong>{spread.name}</strong>
                  <span className="draw-spread-count">{spread.positions.length} 张</span>
                </div>
                <span>{spread.description}</span>
              </button>
            ))}
          </div>
        </section>

        <form className="panel draw-table-panel" onSubmit={submit}>
          <div className="table-stage-heading">
            <div>
              <p className="section-kicker">当前牌阵</p>
              <h2 className="font-display text-2xl text-paleGold">{selectedSpread?.name ?? "正在加载牌阵"}</h2>
              <p className="table-stage-hint">横向填写每个位置的牌面与正逆位。</p>
            </div>
            <button className="icon-button" disabled={cards.length >= requiredCount} onClick={addCard} title="新增牌" type="button">
              <Plus size={18} />
            </button>
          </div>

          <div className="manual-card-grid">
            {cards.map((card, index) => (
              <div className="manual-card-slot" key={`${card.position}-${index}`}>
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm text-oracleGold">{card.position}</span>
                  <button className="ghost-button" onClick={() => removeCard(index)} title="删除" type="button">
                    <Trash2 size={16} />
                  </button>
                </div>
                <div aria-live="polite" className="manual-card-preview">
                  {card.card_name ? (
                    <TarotCardFace key={card.card_name} card={card} details={cardDetailsByName.get(card.card_name)} />
                  ) : (
                    <div className="manual-card-preview-empty">选择牌名后显示牌面</div>
                  )}
                </div>
                <select className="text-input" value={card.card_name} onChange={(event) => updateCard(index, { card_name: event.target.value })}>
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

          <div className="draw-question-panel">
            <label className="block">
              <span className="field-label">问题</span>
              <textarea
                className="text-input min-h-28 resize-y"
                placeholder="例如：这段感情未来如何？"
                required
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
              />
            </label>
          </div>

          {error ? <div className="error-box">{error}</div> : null}

          <button className="gold-button justify-center self-start" disabled={loading} type="submit">
            {loading ? <Loader2 className="animate-spin" size={18} /> : null}
            {loading ? "生成中" : "开始解读"}
          </button>
          {loading ? <p className="reading-progress" role="status">正在整理牌面并生成综合解读，网络较慢时会自动结束等待。</p> : null}
        </form>
      </div>
    </section>
  );
}
