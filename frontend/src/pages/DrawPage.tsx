import { ArrowRight, Loader2, RefreshCw } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent, type PointerEvent, type TouchEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import TarotCardFace from "../components/TarotCardFace";
import { createReading, fetchCards, fetchDeck, fetchSpreads } from "../api";
import type { CardCatalogItem, DrawnCard, Spread, SpreadType } from "../types";

const defaultCard = (position = "核心讯息"): DrawnCard => ({ card_name: "", orientation: "upright", position });
const SHUFFLE_MIN_DURATION_MS = 2400;

function waitForMinimumShuffle(startedAt: number) {
  const remaining = Math.max(0, SHUFFLE_MIN_DURATION_MS - (performance.now() - startedAt));
  return remaining > 0 ? new Promise<void>((resolve) => window.setTimeout(resolve, remaining)) : Promise.resolve();
}

function blankCards(spread?: Spread) {
  const positions = spread?.positions ?? ["核心讯息"];
  return positions.map((position) => defaultCard(position));
}

function fanStyle(index: number, total: number): CSSProperties {
  const center = (total - 1) / 2;
  const distanceFromCenter = center === 0 ? 0 : (index - center) / center;
  const cardWidth = Math.max(48, Math.min(92, 1800 / Math.max(total, 1)));
  const cardHeight = Math.round(cardWidth * 1.42);

  return {
    "--fan-index": index,
    "--fan-card-height": `${cardHeight}px`,
    "--fan-card-width": `${cardWidth}px`,
    "--fan-lift": `${Math.abs(distanceFromCenter) * 18}px`,
    "--fan-rotation": `${distanceFromCenter * 15}deg`,
    "--fan-delay": `${index * 5}ms`,
  } as CSSProperties;
}

function shuffleCardStyle(index: number, total: number): CSSProperties {
  const center = (total - 1) / 2;
  const distanceFromCenter = center === 0 ? 0 : (index - center) / center;

  return {
    "--shuffle-angle": `${distanceFromCenter * 22}deg`,
    "--shuffle-offset": `${distanceFromCenter * 130}px`,
    "--shuffle-delay": `${index * -70}ms`,
  } as CSSProperties;
}

export default function DrawPage() {
  const navigate = useNavigate();
  const [spreads, setSpreads] = useState<Spread[]>([]);
  const [cardsCatalog, setCardsCatalog] = useState<CardCatalogItem[]>([]);
  const [spreadType, setSpreadType] = useState<SpreadType>("single");
  const [cards, setCards] = useState<DrawnCard[]>([defaultCard()]);
  const [deck, setDeck] = useState<DrawnCard[]>([]);
  const [deckLoading, setDeckLoading] = useState(true);
  const [readingLoading, setReadingLoading] = useState(false);
  const [shuffleRun, setShuffleRun] = useState(0);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  const [touchActiveIndex, setTouchActiveIndex] = useState<number | null>(null);
  const deckFanRef = useRef<HTMLDivElement>(null);
  const touchPointerId = useRef<number | null>(null);

  useEffect(() => {
    let disposed = false;
    const shuffleStartedAt = performance.now();
    setShuffleRun(1);

    Promise.all([fetchSpreads(), fetchCards(), fetchDeck()])
      .then(async ([spreadData, cardData, deckData]) => {
        await waitForMinimumShuffle(shuffleStartedAt);
        if (disposed) return;
        const initialSpread = spreadData.find((spread) => spread.id === "single") ?? spreadData[0];
        setSpreads(spreadData);
        setCardsCatalog(cardData);
        setCards(blankCards(initialSpread));
        setDeck(deckData);
      })
      .catch((err) => {
        if (!disposed) setError(err instanceof Error ? err.message : "牌桌加载失败");
      })
      .finally(() => {
        if (!disposed) setDeckLoading(false);
      });

    return () => {
      disposed = true;
    };
  }, []);

  const selectedSpread = useMemo(() => spreads.find((spread) => spread.id === spreadType), [spreads, spreadType]);
  const cardDetailsByName = useMemo(() => new Map(cardsCatalog.map((card) => [card.card_name, card])), [cardsCatalog]);
  const requiredCount = selectedSpread?.positions.length ?? (spreadType === "single" ? 1 : 3);
  const isComplete = cards.length === requiredCount && cards.every((card) => card.card_name);

  async function refreshDeck() {
    setDeckLoading(true);
    setShuffleRun((current) => current + 1);
    setError("");
    const shuffleStartedAt = performance.now();
    try {
      const nextDeck = await fetchDeck();
      await waitForMinimumShuffle(shuffleStartedAt);
      setDeck(nextDeck);
    } catch (err) {
      setError(err instanceof Error ? err.message : "洗牌失败");
    } finally {
      setDeckLoading(false);
    }
  }

  function resetForSpread(nextSpread: Spread | undefined) {
    setCards(blankCards(nextSpread));
    setDeck([]);
    void refreshDeck();
  }

  function changeSpread(next: SpreadType) {
    const nextSpread = spreads.find((spread) => spread.id === next);
    setSpreadType(next);
    resetForSpread(nextSpread);
  }

  function shuffle() {
    setCards(blankCards(selectedSpread));
    void refreshDeck();
  }

  function drawCard(card: DrawnCard) {
    const targetIndex = cards.findIndex((item) => !item.card_name);
    if (targetIndex < 0 || !deck.some((item) => item.card_name === card.card_name)) return;

    setDeck((current) => current.filter((item) => item.card_name !== card.card_name));
    setCards((current) =>
      current.map((item, index) =>
        index === targetIndex
          ? { ...card, position: selectedSpread?.positions[index] ?? item.position ?? `第 ${index + 1} 张` }
          : item,
      ),
    );
  }

  function getDeckIndexAtPoint(clientX: number, clientY: number) {
    const fan = deckFanRef.current;
    if (fan && deck.length > 0) {
      const rect = fan.getBoundingClientRect();
      if (clientY >= rect.top && clientY <= rect.bottom) {
        const styles = getComputedStyle(fan);
        const left = rect.left + Number.parseFloat(styles.paddingLeft || "0");
        const right = rect.right - Number.parseFloat(styles.paddingRight || "0");
        const width = right - left;
        if (width > 0) {
          const ratio = Math.min(1, Math.max(0, (clientX - left) / width));
          return Math.min(deck.length - 1, Math.floor(ratio * deck.length));
        }
      }
    }

    const hit = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>("[data-deck-index]");
    const index = hit?.dataset.deckIndex;
    return index === undefined ? null : Number(index);
  }

  function updateTouchActiveIndex(clientX: number, clientY: number) {
    const nextIndex = getDeckIndexAtPoint(clientX, clientY);
    setTouchActiveIndex((current) => (current === nextIndex ? current : nextIndex));
  }

  function handleDeckPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === "mouse" || isComplete) return;
    touchPointerId.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    updateTouchActiveIndex(event.clientX, event.clientY);
  }

  function handleDeckPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (touchPointerId.current !== event.pointerId) return;
    updateTouchActiveIndex(event.clientX, event.clientY);
  }

  function handleDeckTouchStart(event: TouchEvent<HTMLDivElement>) {
    if (isComplete || event.touches.length === 0) return;
    const touch = event.touches[0];
    updateTouchActiveIndex(touch.clientX, touch.clientY);
  }

  function handleDeckTouchMove(event: TouchEvent<HTMLDivElement>) {
    if (isComplete || event.touches.length === 0) return;
    const touch = event.touches[0];
    updateTouchActiveIndex(touch.clientX, touch.clientY);
  }

  function clearDeckTouch() {
    touchPointerId.current = null;
    setTouchActiveIndex(null);
  }

  async function submitReading(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (!isComplete) return;
    if (!question.trim()) {
      setError("请输入你的问题。");
      return;
    }

    setReadingLoading(true);
    try {
      const response = await createReading(question.trim(), spreadType, cards);
      sessionStorage.setItem("latestReading", JSON.stringify({ ...response, reading_source: "draw" }));
      navigate("/result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成失败");
    } finally {
      setReadingLoading(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
      <div className="draw-intro mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <svg aria-hidden="true" className="draw-intro-ornament" viewBox="0 0 240 240" fill="none">
          <circle cx="120" cy="120" r="87" />
          <circle cx="120" cy="120" r="72" strokeDasharray="2 7" />
          <path d="M120 13v24M120 203v24M13 120h24M203 120h24M44 44l17 17M179 179l17 17M196 44l-17 17M61 179l-17 17" />
          <path d="M139 65a54 54 0 1 0 38 81A49 49 0 0 1 139 65Z" />
          <path d="m120 86 4 23 23 4-23 4-4 23-4-23-23-4 23-4 4-23Z" />
          <circle cx="164" cy="76" r="3" fill="currentColor" stroke="none" />
        </svg>
        <div>
          <p className="section-kicker">抽牌</p>
          <h1 className="font-display text-4xl text-paleGold sm:text-5xl">在牌桌上抽牌</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#b8aa9a]">先选择牌阵，再从完整牌堆中抽牌。牌面会按抽取顺序从左到右展开，方便看清每一张。</p>
        </div>
        <Link className="text-sm text-oracleGold transition hover:text-paleGold" to="/reading">
          手动填写牌面 →
        </Link>
      </div>

      <div className="draw-page-layout">
        <section className="panel draw-spread-panel">
          <div>
            <p className="section-kicker">选择牌阵</p>
            <h2 className="font-display text-2xl text-paleGold">选择牌阵</h2>
            <p className="mt-2 text-sm leading-6 text-[#b8aa9a]">牌阵会决定需要抽取的张数与每张牌的位置。</p>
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

        <section className="panel draw-table-panel">
          <div className="table-stage-heading">
            <div>
              <p className="section-kicker">当前牌阵</p>
              <h2 className="font-display text-2xl text-paleGold">{selectedSpread?.name ?? "正在加载牌阵"}</h2>
              <p className="table-stage-hint">点击下方牌背，每次揭开一张牌。</p>
            </div>
            <button aria-busy={deckLoading} className="shuffle-button" disabled={deckLoading} onClick={shuffle} type="button">
              <RefreshCw className={deckLoading ? "animate-spin" : ""} size={15} />
              {deckLoading ? "洗牌中" : "重新洗牌"}
            </button>
          </div>

          <div className={`drawn-card-grid ${cards.length === 1 ? "drawn-card-grid-single" : "drawn-card-grid-three"}`}>
            {cards.map((card, index) => {
              const details = cardDetailsByName.get(card.card_name);
              return (
                <div className={`drawn-card ${card.card_name ? "drawn-card-revealed" : "drawn-card-empty"}`} key={`${card.position}-${index}`}>
                  {card.card_name ? (
                    <TarotCardFace card={card} details={details} />
                  ) : (
                    <>
                      <span className="drawn-card-plus">＋</span>
                      <strong>{card.position}</strong>
                      <small>等待抽牌</small>
                    </>
                  )}
                </div>
              );
            })}
          </div>

          <div className="deck-toolbar">
            <span>剩余牌堆 · {deck.length} 张</span>
            <span>{isComplete ? "牌阵已完成" : `还需 ${requiredCount - cards.filter((card) => card.card_name).length} 张`}</span>
          </div>

          {deckLoading ? (
            <div aria-busy="true" aria-live="polite" className="shuffle-overlay" key={shuffleRun} role="status">
              <div className="shuffle-overlay-content">
                <div aria-hidden="true" className="shuffle-overlay-cards">
                  {Array.from({ length: 13 }, (_, index) => (
                    <span className="shuffle-overlay-card" key={index} style={shuffleCardStyle(index, 13)}>
                      <span>✦</span>
                    </span>
                  ))}
                </div>
                <div className="shuffle-overlay-caption">
                  <Loader2 className="animate-spin" size={18} />
                  <span>{shuffleRun > 1 ? "正在重新洗牌…" : "正在洗牌…"}</span>
                </div>
              </div>
            </div>
          ) : (
            <div
              aria-label="可抽取的塔罗牌"
              className={`deck-fan deck-fan-ready ${isComplete ? "deck-fan-complete" : ""}`}
              onTouchCancel={clearDeckTouch}
              onTouchEnd={clearDeckTouch}
              onTouchMove={handleDeckTouchMove}
              onTouchStart={handleDeckTouchStart}
              onPointerCancel={clearDeckTouch}
              onPointerDown={handleDeckPointerDown}
              onPointerLeave={clearDeckTouch}
              onPointerMove={handleDeckPointerMove}
              onPointerUp={clearDeckTouch}
              ref={deckFanRef}
            >
              {deck.map((card, index) => (
                <button
                  aria-label={`抽取第 ${index + 1} 张牌`}
                  className={`deck-card ${touchActiveIndex === index ? "deck-card-touch-active" : ""}`}
                  data-card-name={card.card_name}
                  data-deck-index={index}
                  disabled={isComplete}
                  key={card.card_name}
                  onClick={() => drawCard(card)}
                  style={fanStyle(index, deck.length)}
                  type="button"
                >
                  <span aria-hidden="true" className="deck-card-visual">
                    <span>✦</span>
                  </span>
                </button>
              ))}
            </div>
          )}

          {!deckLoading && deck.length === 0 && !isComplete ? <div className="deck-status">牌堆暂时为空，请重新洗牌。</div> : null}
          {error ? <div className="error-box">{error}</div> : null}

          {isComplete ? (
            <form className="draw-question-panel" onSubmit={submitReading}>
              <div>
                <p className="section-kicker">直接提问</p>
                <h3 className="font-display text-2xl text-paleGold">直接提问</h3>
                <p className="mt-2 text-sm leading-6 text-[#d8cbbb]">牌已经准备好，直接在这里输入问题即可开始解读。</p>
              </div>
              <textarea
                className="text-input min-h-28 resize-y"
                placeholder="例如：这段感情未来如何？"
                required
                value={question}
                onChange={(event) => setQuestion(event.target.value)}
              />
              <button className="gold-button justify-center self-start" disabled={readingLoading} type="submit">
                {readingLoading ? <Loader2 className="animate-spin" size={18} /> : null}
                {readingLoading ? "生成中" : "开始解读"}
                {!readingLoading ? <ArrowRight size={18} /> : null}
              </button>
              {readingLoading ? <p className="reading-progress" role="status">正在整理牌面并生成综合解读，网络较慢时会自动结束等待。</p> : null}
            </form>
          ) : null}
        </section>
      </div>
    </section>
  );
}
