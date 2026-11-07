import { ArrowUpRight, ChevronDown } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

import { fetchCards, fetchReadingRecords } from "../api";
import PageIntro from "../components/PageIntro";
import TarotCardFace from "../components/TarotCardFace";
import type { CardCatalogItem, ReadingRecord } from "../types";

const PAGE_SIZE = 20;

const MEANING_FIELDS: Array<[keyof ReadingRecord["cards"][number]["meanings"], string]> = [
  ["upright_meaning", "正位牌义"],
  ["reversed_meaning", "逆位牌义"],
  ["general_interpretation", "总体牌义"],
  ["symbols", "象征"],
  ["character_description", "人物与意象"],
  ["relationships", "牌与牌关系"],
  ["numerology", "数字线索"],
  ["story_background", "背景故事"],
];

function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function RecordText({ title, content }: { title: string; content?: string }) {
  if (!content?.trim()) return null;
  return (
    <section className="record-reading-section">
      <h3>{title}</h3>
      <p className="record-long-text">{content}</p>
    </section>
  );
}

export default function RecordsPage() {
  const [records, setRecords] = useState<ReadingRecord[]>([]);
  const [cardsCatalog, setCardsCatalog] = useState<CardCatalogItem[]>([]);
  const [nextOffset, setNextOffset] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([fetchReadingRecords(0, PAGE_SIZE), fetchCards().catch(() => [])])
      .then(([history, catalog]) => {
        if (!active) return;
        setRecords(history.records);
        setNextOffset(history.next_offset);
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

  const cardDetailsByName = useMemo(() => new Map(cardsCatalog.map((card) => [card.card_name, card])), [cardsCatalog]);

  async function loadMore() {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    setError("");
    try {
      const history = await fetchReadingRecords(nextOffset, PAGE_SIZE);
      setRecords((current) => [...current, ...history.records]);
      setNextOffset(history.next_offset);
      setHasMore(history.has_more);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "更早的记录暂时无法载入。");
    } finally {
      setLoadingMore(false);
    }
  }

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
      <PageIntro
        label="个人记录"
        title="我的占卜记录"
        description="按时间保存每次解读。这里显示当前浏览器中的记录，可展开查看牌面、完整牌义与解读内容。"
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
          {records.map((record) => {
            const synthesis = record.result.spread_synthesis?.trim()
              || record.result.single_card_analysis?.filter(Boolean).join("\n\n")
              || record.result.card_interaction;
            const structuralInsights = [
              ["牌组互动", record.result.card_interaction],
              ["元素节奏", record.result.element_analysis],
              ["数字线索", record.result.numerology_analysis],
              ["整体讯息", record.result.overall_message],
            ].filter(([, value]) => Boolean(value?.trim())) as Array<[string, string]>;

            return (
              <details className="panel record-entry" key={record.id}>
                <summary className="record-summary">
                  <div className="record-summary-heading">
                    <div>
                      <p className="section-kicker">{formatDate(record.created_at)} · {record.spread_name} · {record.reading_source === "manual" ? "手动填写" : "抽牌"}</p>
                      <h2 className="record-question">{record.question}</h2>
                    </div>
                    <ChevronDown aria-hidden="true" className="record-chevron" size={20} />
                  </div>
                  <div className="record-card-chips">
                    {record.cards.map((card) => (
                      <span className="record-card-chip" key={`${card.position}-${card.card_name}`}>
                        {card.card_name} · {card.orientation === "upright" ? "正位" : "逆位"}
                      </span>
                    ))}
                  </div>
                </summary>

                <div className="record-detail">
                  <div className={`record-card-grid ${record.cards.length === 1 ? "record-card-grid-single" : "record-card-grid-three"}`}>
                    {record.cards.map((card, index) => {
                      const meaningKey = card.orientation === "upright" ? "upright_meaning" : "reversed_meaning";
                      const selectedMeaning = card.meanings?.[meaningKey];
                      return (
                        <article className="record-card" key={`${card.position}-${card.card_name}-${index}`}>
                          <p className="record-card-position">{card.position || `第 ${index + 1} 张`}</p>
                          <TarotCardFace card={card} details={cardDetailsByName.get(card.card_name)} />
                          {selectedMeaning && <p className="record-card-meaning">{selectedMeaning}</p>}
                          <details className="record-subdetails">
                            <summary>查看完整牌义资料</summary>
                            <dl className="record-meanings-list">
                              {MEANING_FIELDS.map(([field, label]) => {
                                const value = card.meanings?.[field];
                                return value ? (
                                  <div key={field}>
                                    <dt>{label}</dt>
                                    <dd>{Array.isArray(value) ? value.join("、") : value}</dd>
                                  </div>
                                ) : null;
                              })}
                            </dl>
                          </details>
                        </article>
                      );
                    })}
                  </div>

                  <div className="record-reading-content">
                    <RecordText title="问题回应" content={record.result.direct_answer} />
                    <RecordText title="牌阵综合解读" content={synthesis} />
                    <RecordText title="建议" content={record.result.advice} />
                    {structuralInsights.length > 0 && (
                      <details className="record-subdetails record-insights">
                        <summary>查看补充分析</summary>
                        <div className="record-reading-sections">
                          {structuralInsights.map(([title, content]) => <RecordText key={title} title={title} content={content} />)}
                        </div>
                      </details>
                    )}
                    {record.result.reading_notice && <RecordText title="补充说明" content={record.result.reading_notice} />}
                    {record.retrieved_contexts.length > 0 && (
                      <details className="record-subdetails record-contexts">
                        <summary>查看本次参考的牌义资料（{record.retrieved_contexts.length}）</summary>
                        <div className="record-reading-sections">
                          {record.retrieved_contexts.map((context, index) => (
                            <article className="record-reading-section" key={`${context.source}-${index}`}>
                              <h3>{String(context.metadata.card_name ?? context.source)}</h3>
                              <p className="record-context-source">{context.source} · {String(context.metadata.section ?? "牌义资料")}</p>
                              <p className="record-long-text">{context.content}</p>
                            </article>
                          ))}
                        </div>
                      </details>
                    )}
                  </div>
                </div>
              </details>
            );
          })}
        </div>
      )}

      {hasMore && (
        <div className="record-load-more-wrap">
          <button className="ghost-button record-load-more" disabled={loadingMore} onClick={loadMore} type="button">
            {loadingMore ? "载入中…" : "载入更早记录"}
          </button>
        </div>
      )}
    </section>
  );
}
