import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import type { ReadingResponse } from "../types";

export default function ResultPage() {
  const [reading, setReading] = useState<ReadingResponse | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("latestReading");
    if (raw) setReading(JSON.parse(raw) as ReadingResponse);
  }, []);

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

  const spreadSynthesis = reading.result.spread_synthesis || reading.result.single_card_analysis?.join("\n\n") || reading.result.card_interaction;
  const sections = [
    ["牌阵综合解读", spreadSynthesis],
    ["牌组互动", reading.result.card_interaction],
    ["元素分析", reading.result.element_analysis],
    ["数字分析", reading.result.numerology_analysis],
    ["整体讯息", reading.result.overall_message],
    ["问题解答", reading.result.direct_answer],
    ["建议", reading.result.advice],
  ] as const;

  return (
    <section className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8">
      <Link className="mb-6 inline-flex items-center gap-2 text-sm text-oracleGold hover:text-paleGold" to="/reading">
        <ArrowLeft size={16} />
        重新解读
      </Link>

      <div className="panel mb-6">
        <p className="section-kicker">Result</p>
        <h1 className="font-display text-4xl text-paleGold">解读结果</h1>
        <div className="mt-6 grid gap-5 md:grid-cols-2">
          <div>
            <h2 className="result-title">问题</h2>
            <p className="result-text">{reading.question}</p>
          </div>
          <div>
            <h2 className="result-title">抽到的牌</h2>
            <p className="result-text">
              {reading.cards.map((card) => `${card.position}：${card.card_name}（${card.orientation === "upright" ? "正位" : "逆位"}）`).join("；")}
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-5">
        {sections.map(([title, content]) => (
          <article className="panel" key={title}>
            <h2 className="result-title">【{title}】</h2>
            {Array.isArray(content) ? (
              <div className="mt-3 space-y-3">
                {content.map((item, index) => (
                  <p className="result-text" key={`${title}-${index}`}>
                    {item}
                  </p>
                ))}
              </div>
            ) : (
              <p className="result-text mt-3">{content}</p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

