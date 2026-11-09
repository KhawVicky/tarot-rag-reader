import { RefreshCw } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type TouchEvent } from "react";
import { useNavigate } from "react-router-dom";

import PageIntro from "../components/PageIntro";
import QuestionForm from "../components/QuestionForm";
import ReadingLoadingOverlay from "../components/ReadingLoadingOverlay";
import ShuffleOverlay from "../components/ShuffleOverlay";
import SpreadSelector from "../components/SpreadSelector";
import TarotCardFace from "../components/TarotCardFace";
import { createReading, fetchCards, fetchDeck, fetchSpreads } from "../api";
import type { CardCatalogItem, DrawnCard, Spread, SpreadType } from "../types";

const defaultCard = (position = "核心讯息"): DrawnCard => ({ card_name: "", orientation: "upright", position });
const SHUFFLE_MAX_DURATION_MS = 12000;
const SHUFFLE_EXIT_DURATION_MS = 280;

function waitForShuffleExit() {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return reducedMotion ? Promise.resolve() : new Promise<void>((resolve) => window.setTimeout(resolve, SHUFFLE_EXIT_DURATION_MS));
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

export default function DrawPage() {
  const navigate = useNavigate();
  const [spreads, setSpreads] = useState<Spread[]>([]);
  const [cardsCatalog, setCardsCatalog] = useState<CardCatalogItem[]>([]);
  const [spreadType, setSpreadType] = useState<SpreadType>("single");
  const [cards, setCards] = useState<DrawnCard[]>([defaultCard()]);
  const [deck, setDeck] = useState<Array<DrawnCard | null>>([]);
  const [deckLoading, setDeckLoading] = useState(true);
  const [readingLoading, setReadingLoading] = useState(false);
  const [shuffleRun, setShuffleRun] = useState(0);
  const [shuffleExiting, setShuffleExiting] = useState(false);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState("");
  const [touchActiveIndex, setTouchActiveIndex] = useState<number | null>(null);
  const deckFanRef = useRef<HTMLDivElement>(null);
  const shuffledDeckRef = useRef<DrawnCard[]>([]);
  const touchPointerId = useRef<number | null>(null);
  const touchStartPoint = useRef<{ x: number; y: number } | null>(null);
  const touchClickGuardUntil = useRef(0);
  const shuffleCompleteRef = useRef<(() => void) | null>(null);

  const markShuffleComplete = useCallback(() => {
    shuffleCompleteRef.current?.();
    shuffleCompleteRef.current = null;
  }, []);

  function waitForShuffleAnimation() {
    let resolveComplete: () => void = () => {};
    const complete = new Promise<void>((resolve) => { resolveComplete = resolve; });
    const timeout = window.setTimeout(resolveComplete, SHUFFLE_MAX_DURATION_MS);
    shuffleCompleteRef.current = resolveComplete;
    return complete.then(() => {
      window.clearTimeout(timeout);
    });
  }

  useEffect(() => {
    let disposed = false;
    const animationFinished = waitForShuffleAnimation();
    setShuffleRun(1);

    Promise.all([fetchSpreads(), fetchCards(), fetchDeck(), animationFinished])
      .then(async ([spreadData, cardData, deckData]) => {
        if (disposed) return;
        const initialSpread = spreadData.find((spread) => spread.id === "single") ?? spreadData[0];
        setSpreads(spreadData);
        setCardsCatalog(cardData);
        setCards(blankCards(initialSpread));
        shuffledDeckRef.current = deckData;
        setDeck(deckData);
        setShuffleExiting(true);
        await waitForShuffleExit();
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
  const remainingDeckCount = deck.reduce((count, card) => count + Number(card !== null), 0);

  async function refreshDeck() {
    setDeckLoading(true);
    setShuffleExiting(false);
    setShuffleRun((current) => current + 1);
    setError("");
    const animationFinished = waitForShuffleAnimation();
    try {
      const [nextDeck] = await Promise.all([fetchDeck(), animationFinished]);
      shuffledDeckRef.current = nextDeck;
      setDeck(nextDeck);
      setShuffleExiting(true);
      await waitForShuffleExit();
    } catch (err) {
      setError(err instanceof Error ? err.message : "洗牌失败");
    } finally {
      setDeckLoading(false);
    }
  }

  function resetForSpread(nextSpread: Spread | undefined) {
    setCards(blankCards(nextSpread));
    setDeck(shuffledDeckRef.current);
    setTouchActiveIndex(null);
    touchPointerId.current = null;
    setError("");
  }

  function changeSpread(next: SpreadType) {
    if (deckLoading || next === spreadType) return;
    const nextSpread = spreads.find((spread) => spread.id === next);
    setSpreadType(next);
    resetForSpread(nextSpread);
  }

  function shuffle() {
    if (deckLoading) return;
    setCards(blankCards(selectedSpread));
    void refreshDeck();
  }

  function drawCard(card: DrawnCard) {
    if (deckLoading) return;
    const targetIndex = cards.findIndex((item) => !item.card_name);
    if (targetIndex < 0 || !deck.some((item) => item?.card_name === card.card_name)) return;

    setTouchActiveIndex(null);
    setDeck((current) => current.map((item) => item?.card_name === card.card_name ? null : item));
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
    const candidateIndex = getDeckIndexAtPoint(clientX, clientY);
    const nextIndex = candidateIndex !== null && deck[candidateIndex] ? candidateIndex : null;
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
    touchStartPoint.current = { x: touch.clientX, y: touch.clientY };
    updateTouchActiveIndex(touch.clientX, touch.clientY);
  }

  function handleDeckTouchMove(event: TouchEvent<HTMLDivElement>) {
    if (isComplete || event.touches.length === 0) return;
    const touch = event.touches[0];
    updateTouchActiveIndex(touch.clientX, touch.clientY);
  }

  function handleDeckTouchEnd(event: TouchEvent<HTMLDivElement>) {
    const touch = event.changedTouches[0];
    const start = touchStartPoint.current;
    touchStartPoint.current = null;
    if (touch && start && Math.hypot(touch.clientX - start.x, touch.clientY - start.y) <= 12) {
      const index = getDeckIndexAtPoint(touch.clientX, touch.clientY);
      const card = index === null ? null : deck[index];
      if (card && !isComplete && !deckLoading) {
        touchClickGuardUntil.current = Date.now() + 500;
        drawCard(card);
      }
    } else if (touch) {
      updateTouchActiveIndex(touch.clientX, touch.clientY);
    }
    touchPointerId.current = null;
  }

  function clearDeckTouch() {
    touchPointerId.current = null;
    touchStartPoint.current = null;
    setTouchActiveIndex(null);
  }

  async function submitReading(trimmedQuestion: string) {
    setError("");
    if (!isComplete) return;

    setReadingLoading(true);
    try {
      const response = await createReading(trimmedQuestion, spreadType, cards, "draw");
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
      <PageIntro
        label="抽牌"
        title="在牌桌上抽牌"
        description="先选择牌阵，再从完整牌堆中抽牌。牌面会按抽取顺序从左到右展开，方便看清每一张。"
        linkText="手动填写牌面"
        linkTo="/reading"
      />

      <div className="draw-page-layout">
        <SpreadSelector
          spreads={spreads}
          selected={spreadType}
          disabled={deckLoading}
          description="牌阵会决定需要抽取的张数与每张牌的位置。"
          onChange={changeSpread}
        />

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
            <span>剩余牌堆 · {remainingDeckCount} 张</span>
            <span>{isComplete ? "牌阵已完成" : `还需 ${requiredCount - cards.filter((card) => card.card_name).length} 张`}</span>
          </div>

          {!deckLoading ? (
            <div
              aria-label="可抽取的塔罗牌"
              className={`deck-fan deck-fan-ready ${isComplete ? "deck-fan-complete" : ""}`}
              onTouchCancel={clearDeckTouch}
              onTouchEnd={handleDeckTouchEnd}
              onTouchMove={handleDeckTouchMove}
              onTouchStart={handleDeckTouchStart}
              onPointerCancel={clearDeckTouch}
              onPointerDown={handleDeckPointerDown}
              onPointerMove={handleDeckPointerMove}
              onPointerUp={() => { touchPointerId.current = null; }}
              ref={deckFanRef}
            >
              {deck.map((card, index) => card ? (
                <button
                  aria-label={`抽取牌堆第 ${index + 1} 张`}
                  className={`deck-card ${touchActiveIndex === index ? "deck-card-touch-active" : ""}`}
                  data-card-name={card.card_name}
                  data-deck-index={index}
                  disabled={isComplete}
                  key={card.card_name}
                  onClick={() => {
                    if (Date.now() >= touchClickGuardUntil.current) drawCard(card);
                  }}
                  style={fanStyle(index, deck.length)}
                  type="button"
                >
                  <span aria-hidden="true" className="deck-card-visual">
                    <span>✦</span>
                  </span>
                </button>
              ) : (
                <span
                  aria-hidden="true"
                  className="deck-card-placeholder"
                  key={`empty-slot-${index}`}
                  style={fanStyle(index, deck.length)}
                />
              ))}
            </div>
          ) : null}

          {!deckLoading && remainingDeckCount === 0 && !isComplete ? <div className="deck-status">牌堆暂时为空，请重新洗牌。</div> : null}
          {error ? <div className="error-box">{error}</div> : null}

          {isComplete ? (
            <QuestionForm
              question={question}
              onQuestionChange={setQuestion}
              onSubmit={submitReading}
              onAttempt={() => setError("")}
              loading={readingLoading}
              description="牌已经准备好，直接在这里输入问题即可开始解读。"
            />
          ) : null}
        </section>
      </div>
      {deckLoading ? <ShuffleOverlay exiting={shuffleExiting} key={shuffleRun} onComplete={markShuffleComplete} reshuffling={shuffleRun > 1} /> : null}
      {readingLoading ? <ReadingLoadingOverlay /> : null}
    </section>
  );
}
