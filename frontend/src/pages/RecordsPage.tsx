import { ArrowLeft, ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import { fetchCards, fetchReadingRecords } from "../api";
import PageIntro from "../components/PageIntro";
import ReadingResultContent from "../components/ReadingResultContent";
import type { CardCatalogItem, ReadingRecord } from "../types";

const PAGE_SIZE = 10;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function getRecordLabel(record: ReadingRecord) {
  return `${formatDate(record.created_at)} · ${record.spread_name} · ${record.reading_source === "manual" ? "手动填写" : "抽牌"}`;
}

export default function RecordsPage() {
  const [records, setRecords] = useState<ReadingRecord[]>([]);
  const [cardsCatalog, setCardsCatalog] = useState<CardCatalogItem[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<ReadingRecord | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingPage, setLoadingPage] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([fetchReadingRecords(0, PAGE_SIZE), fetchCards().catch(() => [])])
      .then(([history, catalog]) => {
        if (!active) return;
        setRecords(history.records);
        setHasMore(history.has_more);
        setCardsCatalog(catalog);
      })
      .catch((reason) => {
        if (active) setError(reason instanceof Error ? reason.message : "记录暂时无法载入，请稍后再试。");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  function openRecord(record: ReadingRecord) {
    setSelectedRecord(record);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function closeRecord() {
    setSelectedRecord(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function changePage(nextPage: number) {
    if (loadingPage || nextPage < 1 || (nextPage > page && !hasMore)) return;
    setLoadingPage(true);
    setError("");
    try {
      const history = await fetchReadingRecords((nextPage - 1) * PAGE_SIZE, PAGE_SIZE);
      if (history.records.length === 0 && nextPage > 1) {
        setError("这一页的记录已不可用，请返回上一页或刷新页面。");
        if (nextPage > page) setHasMore(false);
        return;
      }
      setRecords(history.records);
      setPage(nextPage);
      setHasMore(history.has_more);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "记录暂时无法载入，请稍后再试。");
    } finally {
      setLoadingPage(false);
    }
  }

  if (selectedRecord) {
    return (
      <section className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8">
        <button className="mb-6 inline-flex items-center gap-2 text-sm text-oracleGold hover:text-paleGold" onClick={closeRecord} type="button">
          <ArrowLeft size={16} />
          返回记录
        </button>
        <ReadingResultContent
          reading={selectedRecord}
          cardsCatalog={cardsCatalog}
          eyebrow={getRecordLabel(selectedRecord)}
          showSupplementalInsights={false}
        />
      </section>
    );
  }

  return (
    <section className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8">
      <PageIntro
        label="个人记录"
        title="我的占卜记录"
        description="按时间保存每次解读。点击一条记录，查看完整牌面与结果。"
        linkText="返回抽牌桌"
        linkTo="/"
      />

      {error && <p className="error-box mb-5" role="status">{error}</p>}
      {loading ? (
        <div className="panel record-empty-state">正在载入记录…</div>
      ) : error && records.length === 0 ? (
        <div className="panel record-empty-state">当前无法载入记录。</div>
      ) : records.length === 0 ? (
        <div className="panel record-empty-state">
          <span aria-hidden="true" className="record-empty-mark">✦</span>
          <h2 className="font-display text-2xl text-paleGold">还没有占卜记录</h2>
          <p>完成解读后会自动保存在这里。</p>
          <Link className="gold-button mt-3" to="/">
            开始抽牌 <ArrowUpRight size={16} />
          </Link>
        </div>
      ) : (
        <div className="record-list">
          {records.map((record) => (
            <button
              aria-label={`查看解读记录：${record.question}`}
              className="panel record-list-item"
              key={record.id}
              onClick={() => openRecord(record)}
              type="button"
            >
              <span className="record-list-copy">
                <span className="section-kicker">{getRecordLabel(record)}</span>
                <span className="record-list-question">{record.question}</span>
                <span className="record-list-cards">
                  {record.cards.map((card, index) => (
                    <span key={`${card.position}-${card.card_name}-${index}`}>
                      {card.position || `第 ${index + 1} 张`} · {card.card_name}（{card.orientation === "upright" ? "正位" : "逆位"}）
                    </span>
                  ))}
                </span>
              </span>
              <ArrowUpRight aria-hidden="true" className="record-list-arrow" size={20} />
            </button>
          ))}
        </div>
      )}

      {!loading && records.length > 0 && (page > 1 || hasMore) && (
        <nav aria-label="记录分页" className="record-pagination">
          <button className="ghost-button record-page-button" disabled={loadingPage || page === 1} onClick={() => changePage(page - 1)} type="button">
            <ChevronLeft aria-hidden="true" size={16} /> 上一页
          </button>
          <span aria-live="polite" className="record-page-number">{loadingPage ? "载入中…" : `第 ${page} 页`}</span>
          <button className="ghost-button record-page-button" disabled={loadingPage || !hasMore} onClick={() => changePage(page + 1)} type="button">
            下一页 <ChevronRight aria-hidden="true" size={16} />
          </button>
        </nav>
      )}
    </section>
  );
}
