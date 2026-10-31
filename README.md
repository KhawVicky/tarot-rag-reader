# Tarot RAG Reader

中文 AI 塔罗解读 Web Application。前端使用 React + TypeScript + Tailwind CSS，后端使用 FastAPI，RAG 默认使用本地免费 Embedding + ChromaDB，解读使用 Gemini。

## Quick Start

1. 复制环境变量：

```powershell
Copy-Item .env.example .env
```

2. 在 `.env` 填入 `GEMINI_API_KEY`。如果使用 EPUB，先运行提取脚本，确认 `TAROT_SOURCE_TEXT` 指向抽取后的文本。

```powershell
cd backend
python -m app.scripts.extract_epub_text
python -m app.scripts.inspect_pdf
python -m app.scripts.check_gemini_quota
python -m app.scripts.build_index
```

3. 回到项目根目录一键启动：

```powershell
cd c:\Tarot
npm run dev
```

默认前端地址是 `http://127.0.0.1:5174`，后端地址是 `http://127.0.0.1:8000`。

## Render 免费部署

项目根目录的 `render.yaml` 已配置 Render Free 的前后端服务：`tarot-api` 运行 FastAPI，`tarot-web` 托管 Vite 静态文件。将项目放进 GitHub 后，在 Render 选择 Blueprint 并导入 `render.yaml`，只需在首次创建时填写 `GEMINI_API_KEY`。

后端部署阶段会从 78 张牌的结构化知识库自动重建本地 Chroma 索引；当前免费部署不依赖持久化磁盘。免费 Web Service 长时间无访问会休眠，首次唤醒可能较慢。若要恢复额外的 EPUB/OCR 知识，需要把文本文件作为部署源或托管密钥文件提供，不能依赖本机的 `knowledge_base/source_text/`。

进入 `/draw` 可以独立选择牌阵并在牌桌上抽牌：牌阵选项和已抽牌从左到右排列，完整 78 张牌背以无需滚动的扇形牌堆展示，点击任意牌背即可抽牌；抽出的牌会从牌堆移除，不会重复选择。洗牌时会随机决定牌序和正逆位。抽完后直接在牌桌下方输入问题并开始解读，完成后进入结果页。如果想直接指定牌面，也可以从 `/reading` 手动填写。

`/reading` 中选择牌名后会即时显示对应的 Rider-Waite-Smith 牌面，正逆位切换也会同步更新牌面方向；手动牌位与抽牌页一样横向排列，并使用紧凑牌面尺寸。


## RAG Notes

- `knowledge_base/tarot_cards.zh.json` 提供 78 张牌的结构化 catalog。
- 抽牌页优先加载 Rider-Waite-Smith 公版牌图；牌图来自 [sixseeds/tarot-api](https://github.com/sixseeds/tarot-api)，网络不可用时会回退到本地经典牌框与符号牌面。
- `TAROT_SOURCE_TEXT` 指向 EPUB/OCR 后的 `.txt/.md` 文本文件。
- `EMBEDDING_PROVIDER=local` 时索引免费，不调用 Gemini Embedding。
- `EMBEDDING_PROVIDER=gemini` 时使用 Gemini Embedding API，可能遇到 free tier 速率限制。
- 系统不会硬编码 API Key，也不会把 PDF/EPUB 原文提交进项目源码。
