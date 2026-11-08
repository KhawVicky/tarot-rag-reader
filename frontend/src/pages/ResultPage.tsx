import { ArrowLeft } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import ReadingResultContent from "../components/ReadingResultContent";
import { fetchCards } from "../api";
import type { CardCatalogItem, ReadingResponse } from "../types";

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

  if (!reading) {
    return (
      <section className="mx-auto flex min-h-screen max-w-3xl flex-col justify-center px-5">
        <div className="panel text-center">
          <h1 className="font-display text-4xl text-paleGold">还没有解读结果</h1>
          <p className="mt-4 text-[#b8aa9a]">请先完成一次塔罗解读。</p>
          <Link className="gold-button mt-8 inline-flex" to="/reading">
            <ArrowLeft size={18} />
            返回解读
          </Link>
        </div>
      </section>
    );
  }

  const returnPath = reading.reading_source === "manual" ? "/reading" : "/";

  return (
    <section className="result-page mx-auto w-full max-w-5xl px-5 py-8 sm:px-8">
      <Link className="result-back-link mb-6 inline-flex items-center gap-2 text-sm text-oracleGold hover:text-paleGold" to={returnPath}>
        <ArrowLeft size={16} />
        重新解读
      </Link>

      <ReadingResultContent reading={reading} cardsCatalog={cardsCatalog} />
    </section>
  );
}
