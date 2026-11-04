import { ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import TarotCardFace from "../components/TarotCardFace";
import { fetchCards } from "../api";
import type { CardCatalogItem, ReadingResponse, SpreadType } from "../types";

const SPREAD_LABELS: Record<SpreadType, string> = {
  single: "单张牌",
  three_cards: "三张牌",
  past_present_future: "过去 / 现在 / 未来",
  situation_challenge_advice: "现状 / 挑战 / 建议",
};

export default function ResultPage() {
  const [reading, setReading] = useState<ReadingResponse | null>(null);
  const [cardsCatalog, setCardsCatalog] = useState<CardCatalogItem[]>([]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    const raw = sessionStorage.getItem("latestReading");
    if (!raw) return;

    try {
      setReading(JSON.parse(raw) as ReadingResponse);
    } catch {
      sessionStorage.removeItem("latestReading");
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchCards()
      .then((data) => {
        if (active) setCardsCatalog(data);
      })
      .catch(() => {
        // The card face has a local fallback, so a catalog failure should not hide the result.
      });

    return () => {
      active = false;
    };
  }, []);

  const cardDetailsByName = useMemo(() => new Map(cardsCatalog.map((card) => [card.card_name, card])), [cardsCatalog]);

  if (!reading) {
    return (
      <section className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-5">
        <div className="panel text-center">
          <h1 className="font-display text-4xl text-paleGold">还没有解读结果</h1>
          <p className="mt-4 text-[#d8cbbb]">请先完成一次塔罗解读。</p>
          <Link className="gold-button mt-8 inline-flex" to="/reading">
            <ArrowLeft size={18} />
            返回解读
          </Link>
        </div>
      </section>
    );
  }

  const legacySynthesis = reading.result.single_card_analysis?.filter(Boolean).join("\n\n") ?? "";
  const spreadSynthesis = reading.result.spread_synthesis?.trim() || legacySynthesis || reading.result.card_interaction || "";
  const structuralInsights = [
    ["牌组互动", reading.result.card_interaction],
    ["元素节奏", reading.result.element_analysis],
    ["数字线索", reading.result.numerology_analysis],
    ["整体讯息", reading.result.overall_message],
  ].filter(([, content]) => Boolean(content?.trim())) as Array<[string, string]>;
  const cardGridClass = reading.cards.length === 1 ? "result-card-grid-single" : "result-card-grid-three";
  const returnPath = reading.reading_source === "manual" ? "/reading" : "/";

  return (
    <section className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8">
      <Link className="mb-6 inline-flex items-center gap-2 text-sm text-oracleGold hover:text-paleGold" to={returnPath}>
        <ArrowLeft size={16} />
        重新解读
      </Link>

      <div className="panel result-overview mb-6">
        <div className="result-overview-heading">
          <div>
            <p className="section-kicker">本次牌阵 · {SPREAD_LABELS[reading.spread_type] ?? "塔罗解读"}</p>
            <h1 className="font-display text-4xl text-paleGold">解读结果</h1>
          </div>
          <span aria-hidden="true" className="result-seal">✦</span>
        </div>
        <div className="result-stage">
          <div className="result-cards">
            <h2 className="result-stage-title">你的牌面</h2>
            <div className={`result-card-grid ${cardGridClass} mt-4`}>
              {reading.cards.map((card, index) => (
                <div className="result-card-item" key={`${card.card_name}-${card.orientation}-${index}`}>
                  <span className="result-card-position">{card.position ?? `第 ${index + 1} 张`}</span>
                  <TarotCardFace card={card} details={cardDetailsByName.get(card.card_name)} />
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="result-question">
          <h2 className="result-question-label">你想问的是</h2>
          <p className="result-question-text">{reading.question}</p>
        </div>
      </div>

      <div className="space-y-5">
        {reading.result.reading_notice && <p className="error-box" role="status">{reading.result.reading_notice}</p>}
        {reading.result.direct_answer?.trim() && (
          <article className="panel result-answer">
            <div className="result-reading-heading">
              <div>
                <p className="section-kicker">给你的回应</p>
                <h2 className="result-title">问题解答</h2>
              </div>
              <span aria-hidden="true" className="result-heading-ornament">✧</span>
            </div>
            <div className="mt-3 space-y-3">
              {reading.result.direct_answer.split(/\n+/).filter(Boolean).map((paragraph, index) => (
                <p className="result-answer-text" key={`问题解答-${index}`}>
                  {paragraph}
                </p>
              ))}
            </div>
          </article>
        )}

        {spreadSynthesis && (
          <article className="panel result-reading-panel">
            <p className="section-kicker">牌面之间</p>
            <h2 className="result-title">牌阵综合解读</h2>
            <div className="result-reading-copy">
              {spreadSynthesis.split(/\n+/).filter(Boolean).map((paragraph, index) => (
                <p className="result-text" key={`牌阵综合解读-${index}`}>{paragraph}</p>
              ))}
            </div>
          </article>
        )}

        {reading.result.advice?.trim() && (
          <article className="panel result-advice">
            <span aria-hidden="true" className="result-advice-mark">✦</span>
            <div>
              <p className="section-kicker">把启示带回生活</p>
              <h2 className="result-title">接下来可以做的事</h2>
              <div className="result-reading-copy">
                {reading.result.advice.split(/\n+/).filter(Boolean).map((paragraph, index) => (
                  <p className="result-text" key={`建议-${index}`}>{paragraph}</p>
                ))}
              </div>
            </div>
          </article>
        )}

        {structuralInsights.length > 0 && (
          <details className="panel text-sm text-[#b8aa9a]">
            <summary className="cursor-pointer text-oracleGold hover:text-paleGold">查看补充分析</summary>
            <div className="mt-4 space-y-4">
              {structuralInsights.map(([title, content]) => (
                <div key={title}>
                  <h3 className="result-structure-label">{title}</h3>
                  <p className="result-text mt-2 whitespace-pre-line">{content}</p>
                </div>
              ))}
            </div>
          </details>
        )}
      </div>
    </section>
  );
}
