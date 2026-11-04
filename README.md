# Tarot RAG Reader

中文 AI 塔罗解读 Web Application。前端使用 React + TypeScript + Tailwind CSS，后端使用 FastAPI 和 Gemini。解读请求使用本地牌义与可选原文进行检索；Embedding 与 ChromaDB 用于索引和可视化。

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

`/reading` 中选择牌名后会即时显示对应的 Rider-Waite-Smith 牌面，正逆位切换也会同步更新牌面方向；手动牌位与抽牌页一样横向排列，并使用紧凑牌面尺寸。两个页面共用相同的页首、牌阵选择与提问区。


## RAG Notes

- `knowledge_base/tarot_cards.zh.json` 提供 78 张牌各自的精简正逆位释义；维护释义后可运行 `python knowledge_base/generate_tarot_catalog.py` 重新生成。
- 每次解读优先提供每张牌实际抽到的正逆位与总体牌义。如果配置的文本原文包含中英文牌名标题，会尽量匹配对应牌及正逆位段落，并在多牌时补充相关解牌方法；无法识别方向时使用该牌的一般段落及牌库。其他格式只加入包含所选牌名的相关片段。未配置原文时使用结构化牌库。当前请求路径不是 Chroma 向量相似度检索；其他原文格式及近义词匹配仍有限。
- 新结果以综合解读、问题解答和建议为主；元素与数字线索只在有依据且有帮助时融入综合解读。旧结果中的独立分析仍可展开查看。
- 结果页先展示对问题的回应，再展示综合解读与建议；手动填牌在手机上保持三张牌横向排列。
- 多牌综合解读漏掉牌名时会尝试一次限时补写；补写失败或时间不足时保留原结果并提示可能不完整。牌名覆盖检查不能保证模型的解释一定正确。
- 抽牌页优先加载 Rider-Waite-Smith 公版牌图；牌图来自 [sixseeds/tarot-api](https://github.com/sixseeds/tarot-api)，网络不可用时会回退到本地经典牌框与符号牌面。
- `TAROT_SOURCE_TEXT` 指向 EPUB/OCR 后的 `.txt/.md` 文本文件。
- `TAROT_SOURCE_PDF` 可指向有可提取文字的 PDF；线上只有在实际提供文件并配置路径后才会检索原文。Render 默认配置不包含这些资料。
- `EMBEDDING_PROVIDER=local` 时索引免费，不调用 Gemini Embedding。
- `EMBEDDING_PROVIDER=gemini` 时使用 Gemini Embedding API，可能遇到 free tier 速率限制。
- 系统不会硬编码 API Key，也不会把 PDF/EPUB 原文提交进项目源码。
