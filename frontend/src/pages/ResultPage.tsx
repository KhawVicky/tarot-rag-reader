import { ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import TarotCardFace from "../components/TarotCardFace";
import { fetchCards } from "../api";
import type { CardCatalogItem, ReadingResponse } from "../types";

function compactText(value: string, maxLength = 180) {
  const normalized = value.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;

  const firstSentenceEnd = normalized.search(/[。！？!?]/);
  if (firstSentenceEnd >= 48 && firstSentenceEnd < maxLength) {
    return normalized.slice(0, firstSentenceEnd + 1);
  }

  return `${normalized.slice(0, maxLength).replace(/[，、；：,\s]+$/g, "")}…`;
}

export default function ResultPage() {
  const [reading, setReading] = useState<ReadingResponse | null>(null);
  const [cardsCatalog, setCardsCatalog] = useState<CardCatalogItem[]>([]);

  useEffect(() => {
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
          <p className="mt-4 text-[#d8cda9]">请先完成一次塔罗解读。</p>
          <Link className="gold-button mt-8 inline-flex" to="/reading">
            <ArrowLeft size={18} />
            返回解读
          </Link>
        </div>
      </section>
    );
  }

  const legacySynthesis = reading.result.single_card_analysis?.filter(Boolean).join("\n\n") ?? "";
  const spreadSynthesis = reading.result.spread_synthesis?.trim() || legacySynthesis || reading.result.card_interaction;
  const structuralInsights = [
    ["牌组互动", reading.result.card_interaction],
    ["元素节奏", reading.result.element_analysis],
    ["数字线索", reading.result.numerology_analysis],
  ].filter(([, content]) => Boolean(content?.trim())) as Array<[string, string]>;
  const sections: Array<[string, string]> = [
    ["整体讯息", reading.result.overall_message],
    ["问题解答", reading.result.direct_answer],
    ["建议", reading.result.advice],
  ];
  const cardGridClass = reading.cards.length === 1 ? "result-card-grid-single" : "result-card-grid-three";

  return (
    <section className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8">
      <Link className="mb-6 inline-flex items-center gap-2 text-sm text-oracleGold hover:text-paleGold" to="/reading">
        <ArrowLeft size={16} />
        重新解读
      </Link>

      <div className="panel mb-6">
        <p className="section-kicker">Result</p>
        <h1 className="font-display text-4xl text-paleGold">解读结果</h1>
        <div className="mt-6 grid gap-7 md:grid-cols-[minmax(150px,.62fr)_minmax(0,1.38fr)] md:items-start">
          <div>
            <h2 className="result-title">问题</h2>
            <p className="result-text mt-2">{reading.question}</p>
          </div>
          <div>
            <h2 className="result-title">抽到的牌</h2>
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
      </div>

      <div className="space-y-5">
        <article className="panel">
          <h2 className="result-title">【牌阵综合解读】</h2>
          <div className="mt-3 space-y-3">
            {spreadSynthesis.split(/\n+/).filter(Boolean).map((paragraph, index) => (
              <p className="result-text" key={`牌阵综合解读-${index}`}>
                {paragraph}
              </p>
            ))}
          </div>
        </article>

        {structuralInsights.length > 0 && (
          <article className="panel result-structure-panel">
            <div className="result-structure-heading">
              <div>
                <p className="section-kicker">Card structure</p>
                <h2 className="result-title">牌面结构</h2>
              </div>
              <span className="result-structure-note">互动 · 元素 · 数字</span>
            </div>

            <div className="result-structure-summary">
              {structuralInsights.map(([title, content]) => (
                <div className="result-structure-item" key={title}>
                  <span className="result-structure-label">{title}</span>
                  <p className="result-structure-text">{compactText(content)}</p>
                </div>
              ))}
            </div>

            <details className="result-structure-details">
              <summary>展开完整分析</summary>
              <div className="mt-4 space-y-4">
                {structuralInsights.map(([title, content]) => (
                  <div key={`${title}-full`}>
                    <h3 className="result-structure-label">{title}</h3>
                    <p className="result-text mt-2">{content}</p>
                  </div>
                ))}
              </div>
            </details>
          </article>
        )}

        {sections.map(([title, content]) => (
          <article className="panel" key={title}>
            <h2 className="result-title">【{title}】</h2>
            <div className="mt-3 space-y-3">
              {content.split(/\n+/).filter(Boolean).map((paragraph, index) => (
                <p className="result-text" key={`${title}-${index}`}>
                  {paragraph}
                </p>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
