import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export default function HomePage() {
  return (
    <section className="mx-auto flex min-h-screen w-full max-w-6xl flex-col justify-center px-5 py-10 sm:px-8">
      <div className="max-w-3xl animate-rise">
        <div className="mb-6 inline-flex items-center gap-2 border border-oracleGold/40 bg-black/25 px-4 py-2 text-sm text-paleGold">
          <Sparkles size={16} />
          RAG-first Tarot Intelligence
        </div>
        <h1 className="font-display text-5xl leading-tight text-paleGold sm:text-7xl">Tarot RAG Reader</h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-[#d8cda9]">
          一个以塔罗知识库为核心的 AI 解读系统。输入你的问题，选择牌阵与抽到的牌，系统会先检索资料，再结合 LLM 输出结构化中文分析。
        </p>
        <div className="mt-10 flex flex-col gap-4 sm:flex-row">
          <Link className="gold-button" to="/draw">
            开始抽牌
            <ArrowRight size={18} />
          </Link>
          <Link className="inline-flex items-center text-sm text-oracleGold transition hover:text-paleGold" to="/reading">
            手动填写牌面
          </Link>
          <div className="border-l border-oracleGold/40 pl-5 text-sm leading-6 text-[#b7ad8d]">
            支持单张牌、三张牌、过去/现在/未来、现状/挑战/建议。
          </div>
        </div>
      </div>
      <div className="mt-12 grid gap-4 sm:grid-cols-3">
        {["知识库优先", "结构化输出", "可扩展 RAG"].map((item) => (
          <div className="panel" key={item}>
            <p className="text-sm uppercase tracking-[0.24em] text-oracleGold">Focus</p>
            <h2 className="mt-3 font-display text-2xl text-paleGold">{item}</h2>
          </div>
        ))}
      </div>
    </section>
  );
}
