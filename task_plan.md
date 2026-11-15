# RAG Chunking & Embedding 开发者可视化

## 原文检索加强与线上接入（2026-11-11）

- [complete] 核对用户原文的牌义、元素、数字与解牌方法结构及线上文件路径。
- [complete] 加强按牌面、方向及相关原文原则检索，保持所有牌均有参考资料。
- [complete] 用真实原文和多组牌面验证，检查构建和错误处理。
- [complete] 已在 Render 保存原文私有文件和路径；提交 ad2c533 已上线，线上实际请求确认三张牌原文、解牌方法、元素与数字片段。

## Goal

提供一个仅供开发者查看的独立可视化工件，展示真实知识库的 Chunk 切分、Embedding 摘要与二维投影；不把调试内容放进 Tarot 产品前端。

## Phases

- [complete] Phase 1: 梳理现有 RAG 数据流与 UI 结构
- [complete] Phase 2: 增加可复用的真实索引快照与投影逻辑
- [complete] Phase 3: 创建独立的开发者可视化模板与生成脚本
- [complete] Phase 4: 从产品前端移除调试页面、路由与入口
- [complete] Phase 5: 构建、生成并渲染验证独立可视化

## Render 免费部署试验（2026-10-31）

### Goal

把当前 Tarot 应用整理成可在 Render Free 上运行的前后端部署形态，完成本地构建验证，并在不暴露 API Key 的前提下尝试发布。

### Phases

- [complete] Phase 6: 梳理 Render 部署边界与当前项目缺口
- [complete] Phase 7: 增加生产启动、静态前端和 Chroma 索引构建配置
- [complete] Phase 8: 运行前端构建、后端检查与部署前 smoke test
- [complete] Phase 9: 尝试 Render 发布并记录结果（前后端已部署并完成线上抽牌验证）

### Decisions

- 采用 Render Free 的 Static Site + Web Service 组合，前端和后端分开部署，保持改动小。
- 免费服务不依赖运行时本地写入的持久数据；Chroma 索引在部署阶段/启动阶段重建。
- `GEMINI_API_KEY` 只通过托管平台环境变量提供，不写入仓库或构建产物。

### Errors Encountered

| Error | Attempt | Resolution |
|---|---:|---|
| 当前工作区不是 Git 仓库 | 1 | 先完成本地生产配置与检查；发布阶段再连接 GitHub/Render。 |
| Windows Python 3.13 的 TestClient/asyncio socketpair 测试卡住 | 1 | 中止卡住的整组测试，改跑不依赖 TestClient 的测试与静态检查；这是已有环境问题。 |
| GitHub 浏览器页面要求用户登录 | 1 | 已打开并保留 GitHub 登录页；不代填账号、密码或验证码，等待用户自行登录后继续。 |
| Render 需要 GitHub App 授权 | 1 | 已在用户 Chrome 中完成邮箱验证、限定 Render 只访问 `tarot-rag-reader`，并成功导入 Blueprint。 |
| Render Blueprint 需要敏感环境变量 | 1 | 已读取出 `tarot-api` / `tarot-web` 配置；停在 `GEMINI_API_KEY` Value 输入框，等待用户自行粘贴密钥。 |
| Render Blueprint 名称必填 | 1 | 填入 `tarot-rag-reader` 后已成功提交 Blueprint；当前同步状态为 running。 |
| 静态站直达 `/draw` 返回 404 | 1 | 增加 `/*` → `/index.html` 的 SPA rewrite，并已推送；直达路由随后正常加载。 |
| 前端线上 `Failed to fetch` | 1 | Render `fromService.property: host` 指向私网 hostname；改为引用 API 的 `RENDER_EXTERNAL_URL`，让静态站使用公开 HTTPS 地址。 |
| 线上 `/api/readings` 请求后 API 实例以状态 132 重启 | 2 | 先避开 Chroma native `collection.query` 仍不足；进一步让线上检索完全使用知识库文件和纯 Python 排序，并将 Chroma 改为按需惰性导入。 |

## 线上解牌失败修复（2026-10-31）

### Goal

修复移动端线上三张牌解牌时出现 `Load failed` 的问题，保持每张牌都有 RAG 上下文，并验证新检索路径。

### Phases

- [complete] Phase 10: 从 Render 日志定位状态 132 重启
- [complete] Phase 11: 替换线上不稳定的 Chroma 查询路径并完成本地构建/测试
- [complete] Phase 12: 推送并验证线上三张牌解牌请求（第二版修复已上线并通过实测）

## Decisions

- 使用现有 Chroma collection 的真实 documents、metadata 与 embeddings，不构造演示假数据。
- 二维图使用轻量确定性投影，避免新增 Python 科学计算依赖；独立 HTML 内嵌真实数据，不依赖服务端接口或网络请求。
- 产品前端不增加 `/rag` 页面；需要查看时由生成脚本产出开发者可视化工件。

## Errors Encountered

| Error | Attempt | Resolution |
|---|---:|---|
| PowerShell empty pipe element | 1 | 仅检查计划文件的命令语法有误，改用直接存在性判断/继续创建计划。 |
| `with_server.py` / Uvicorn did not expose local ports | 1 | 诊断显示 Windows Python 3.13 asyncio 在创建 socketpair 时阻塞；改用直接构建、纯数据快照和静态页面编译验证。 |
| Full pytest/TestClient stalled | 1 | 已确认依赖 TestClient 的既有测试卡在同一环境层；改跑不依赖 TestClient 的 5 个测试，全部通过。 |

## 移动端抽牌体验与解读稳定性（2026-11-02）

### Goal

让抽牌桌有明确的洗牌过程、可重复洗牌和顺滑的牌背交互，同时避免手机端解读请求无限等待。

### Phases

- [complete] Phase 13: 增加洗牌动画、重新洗牌状态和触摸/键盘反馈
- [complete] Phase 14: 为解读请求增加超时、低延迟生成配置和并发保护
- [complete] Phase 15: 本地构建、移动端浏览器验证并发布线上版本

### Initial findings

- `DrawPage` 当前只在 `deckLoading` 时显示静态文字和 spinner，点击重新洗牌没有独立的牌堆动画。
- 牌背只有 desktop `:hover` 上移效果，触摸设备没有等价的 `:active` / focus 反馈。
- 前端 `fetch` 没有 `AbortController` 超时；后端 Gemini SDK 客户端也没有显式请求超时。
- 解读路由是同步 FastAPI handler，当前没有并发上限；多人同时解读时会共享同一个 Gemini 项目配额。

### Implementation and verification

- 洗牌期间显示动态牌背牌堆，重新洗牌按钮在请求期间变为“洗牌中”；牌堆加载后按顺序入场。
- 牌背增加顺滑上移、键盘 focus 和触摸 active 反馈，并支持 `prefers-reduced-motion`。
- Gemini 请求设置 45 秒 SDK 超时、低思考级别和最多 2 个并发解读；超出并发返回 429，避免无限占用单实例。
- 前端为目录请求设置 75 秒超时，为解读设置 90 秒可取消超时，并显示明确的生成中/网络错误提示。
- 前端构建、Python 编译、6 个不依赖 TestClient 的后端测试通过；既有 Windows Python 3.13 TestClient CORS 测试仍会卡住。
- 提交 `7d9b5d7` 已部署到 Render；线上三张牌测试成功进入 `/result`，生产页面确认加载 `deck-card-arrive` 动画和触摸操作样式。

## 入口、Header 与移动牌阵布局（2026-11-02）

### Goal

让抽牌桌成为产品默认入口，加入统一 logo/header/menu，强化牌背跃起反馈，并确保手机三张牌始终横向展示。

### Phases

- [complete] Phase 16: 将根路径切换为抽牌桌并加入响应式 Header menu
- [complete] Phase 17: 强化牌背 hover 跃起与三张牌横向布局
- [complete] Phase 18: 构建、窄屏规则验证并发布

### Initial findings

- `frontend/src/main.tsx` 的 `/` 仍指向 `HomePage`；`DrawPage` 顶部保留了返回首页链接。
- `AppShell` 只有背景和 `Outlet`，没有全局品牌标识或导航菜单。
- `.drawn-card-grid` 使用可换行 flex，`.drawn-card` 为 `w-full`，导致窄屏三张牌会纵向堆叠。
- 牌背当前 hover 仅上移约 15px，需增加跃起距离、缩放和阴影来形成明显的跳牌反馈。

### Implementation and verification

- 根路径 `/` 已直接渲染 `DrawPage`；旧 `HomePage` 组件保留但不再作为产品入口，手动填写仍从 `/reading` 进入。
- `AppShell` 增加 Tarot RAG logo、桌面导航和手机端折叠菜单；抽牌桌移除“返回首页”入口，避免重复跳转。
- 抽取结果改为按牌数使用 CSS Grid，三张牌固定 `repeat(3, minmax(0, 1fr))`；手机端缩小间距和牌面标签，但保持从左到右排列。
- 牌背 hover/focus/active 增加更明显的上移、缩放和阴影，触摸设备通过 `@media (hover: none)` 避免残留 hover 状态。
- `npm run build` 通过；线上根路径刷新后确认显示 Header、logo 和“在牌桌上抽牌”，线上三张牌状态计算为三列 grid（约 232px × 3）。
- 提交 `58f552e` 已推送至 GitHub，Render 线上页面已刷新验证。

## 抽牌后牌面与洗牌遮罩修复（2026-11-02）

### Goal

修复抽牌后牌面缩成不可见细线的问题，并把初始洗牌/重新洗牌改成中央半透明遮罩动画，保持约 2–3 秒的可感知过程。

### Phases

- [complete] Phase 19: 修复生产环境动态网格类被清除导致的牌面尺寸为零
- [complete] Phase 20: 增加 2.4 秒中央洗牌遮罩与动画
- [complete] Phase 21: 构建、线上抽牌和重新洗牌验证并发布

### Initial findings

- 线上抽取第 1 张牌后，DOM 中存在 `.classic-card` 和牌名，但 `.drawn-card-grid` 的计算列为 `1.66957px`，牌面尺寸约 `1.67px × 2.50px`。
- JSX 使用 `drawn-card-grid-${cards.length}` 动态类名，生产构建未保留 `.drawn-card-grid-1` 规则；这是牌面“不会出现”的直接原因。
- 现有洗牌动画嵌在牌桌内容区底部，数据请求很快时一闪而过，缺少用户要求的中央半透明遮罩和稳定的 2–3 秒节奏。

### Errors encountered

| Error | Attempt | Resolution |
|---|---:|---|
| 已打开的 Chrome 抽牌 tab 在复现时出现 CDP focus emulation timeout | 1 | 不重复操作原 tab，改用同一 Chrome 中的新测试 tab，成功复现并读取计算样式。 |
| 等待 Render 部署的浏览器调用超过自动化时限 | 1 | 重新读取浏览器状态后确认 `95aa4de` 已变为 Live，再完成线上验证。 |

### Implementation and verification

- 将动态的 `drawn-card-grid-${cards.length}` 改为静态可发现的 `drawn-card-grid-single` / `drawn-card-grid-three`，避免生产 CSS 清除布局规则。
- 抽牌后线上单张经典牌面计算为约 `231.99px × 347.99px`，不再缩成约 `1.67px` 的细线。
- 洗牌改为固定屏幕中央的半透明 `fixed` overlay，中央显示扇开的牌背动画；初始洗牌和重新洗牌都至少保持 2.4 秒。
- `npm run build` 通过，产物包含静态网格和 overlay 规则；Render `95aa4de` 已部署为 Live。
- 线上验证通过：初始洗牌遮罩出现并结束；抽牌显示经典牌面；重新洗牌在 1.4 秒时仍显示，约 2.7 秒后结束并恢复 78 张牌。

## 触屏滑牌反馈（2026-11-02）

### Goal

让触屏用户手指滑过牌堆时，当前牌能像桌面 hover 一样上移、放大并高亮，松手后恢复；保留点击抽牌和键盘操作。

### Phases

- [complete] Phase 22: 增加触屏指针移动识别与当前牌状态
- [complete] Phase 23: 添加移动端滑牌视觉反馈并完成浏览器/构建验证

### Initial findings

- `.deck-card` 目前只有 desktop `:hover` 和按下态；`@media (hover: none)` 会主动重置 hover，因此触屏滑过时没有任何牌的跳起状态。
- 牌堆按钮没有 pointer move/down/up 处理，无法知道手指当前滑过哪一张牌。
- 需要把触屏事件放在 `.deck-fan` 容器上，以 `elementFromPoint` 找到当前 `data-deck-index`，避免给 78 张牌各自添加重复手势逻辑。

### Implementation and verification

- `.deck-fan` 现在追踪 touch pointer 的 down/move/up/cancel/leave；手指经过哪张牌，就给对应按钮添加 `deck-card-touch-active`。
- 触屏激活牌复用跳牌视觉：上移 30px、放大 1.13 倍、提高层级并增强金色阴影；松手或离开牌堆后清除状态。
- 保留按钮 click、鼠标 hover 和键盘 focus；`touch-action: pan-y` 让横向滑牌反馈可用，同时不牺牲页面纵向滚动。
- `npm run build` 通过；生产静态站已加载新资源 `index-BwO1NlMN.css` / `index-DoUvWFNM.js`，线上牌堆按钮包含 `data-deck-index`。

## 触屏滑牌第二轮修复（2026-11-02）

### Goal

让真实手机浏览器在手指横向滑过 78 张窄牌时，稳定计算当前牌并显示跳起效果，不依赖浏览器是否把触点命中到某个窄按钮。

### Phases

- [complete] Phase 24: 增加原生 touch 事件与按牌堆横向位置计算索引
- [complete] Phase 25: 发布并验证线上移动触控配置

### Initial findings

- 上一版 pointer-only 实现虽然已进入线上资源，但实际触屏仍没有可见反馈；手机端 78 张牌的按钮命中区域很窄，`elementFromPoint` 不能稳定代表手指正在滑过的牌。
- 需要同时监听 React touch start/move/end/cancel，并根据牌堆内容区的横向位置直接映射到 `deck.length`，再保留 pointer 事件作为兼容路径。
- 牌堆应使用 `touch-action: none` 接管这段横向滑动，避免浏览器把手势优先解释成页面滚动而取消移动事件。

### Implementation and verification

- 新增 `touchstart` / `touchmove` / `touchend` / `touchcancel`，并保留 pointer 事件作为兼容路径。
- 当前牌索引按 `.deck-fan` 内容区横向坐标映射，不再依赖 78 张窄按钮的 DOM 命中测试。
- 牌堆设置 `touch-action: none`，线上最新资源确认加载 `touch-action: none`、78 个 `data-deck-index` 牌按钮，以及 touch 事件处理代码。
- `npm run build` 通过；第二轮提交 `bd647d5` 已推送，最新线上静态资源为 `index-CggGJw6k.css` / `index-BXZNsTwO.js`。
- 当前 CUA 浏览器可验证代码与运行时配置，但不能注入真实手机手指；真实触屏应在页面刷新后直接横向滑过牌堆验证。

## 结果页牌面与 source 牌阵对照（2026-11-02）

### Goal

让解读结果直接展示抽到的 Rider–Waite 牌面，并把互动、元素、数字信息合并成紧凑的牌面结构摘要；同时核对当前牌阵是否与 source 中的进阶牌阵一致。

### Phases

- [complete] Phase 26: 核对结果响应、牌面目录与 source 牌阵资料
- [complete] Phase 27: 改造结果页牌面展示与紧凑分析区
- [complete] Phase 28: 构建、浏览器验证并同步文档/部署

### Initial findings

- `ResultPage` 目前只把 `reading.cards` 拼成一段文字，没有请求 `/api/cards`，因此结果页无法复用现有 `TarotCardFace`。
- `card_interaction`、`element_analysis`、`numerology_analysis` 目前分别渲染为三个完整面板，内容较长，和用户希望的“整合起来”不一致。
- `knowledge_base/source_text/tarot_epub_extracted.txt` 的牌阵章节明确强调多牌要“将所有的牌结合成一个故事”，并收录是非题、人际关系、直指核心等进阶牌阵；当前 `backend/app/spreads.py` 仍提供单张、三张、过去/现在/未来、现状/挑战/建议四个简化选项，数量和位置尚未完全对应 source 的进阶牌阵。

### Implementation and verification

- `ResultPage` 现在加载 `/api/cards`，按牌名将结果卡片映射到现有 `TarotCardFace`，结果页会横向显示实际 Rider–Waite 牌图；目录请求失败时仍回退到本地经典牌框。
- 牌组互动、元素节奏、数字线索合并为一个“牌面结构”面板，默认只显示压缩摘要，完整内容通过原生 details 展开；综合解读现在紧接在结构面板之前。
- `npm run build` 通过；本地 Chrome 冒烟检查确认三张牌数量为 3、Rider–Waite 图片请求为 3、分析面板可展开。临时测试数据和测试页面已删除。
- 本轮未改变后端牌阵定义或发布部署；当前四个简化牌阵与 source 的进阶牌阵仍需后续单独设计位置数量后再对齐。

## 英文 LLM prompt 与结果页上线修复（2026-11-03）

### Goal

将 LLM 的系统指令与请求标签改为英文，同时强制三张牌输出一个包含全部牌、牌位、正逆位和用户问题的综合解读，并把上一轮结果页牌面改动发布到线上。

### Phases

- [complete] Phase 29: 核对线上旧版本与本地结果页/LLM prompt 差异
- [complete] Phase 30: 更新英文 prompt 与三张牌综合输出约束
- [complete] Phase 31: 构建、提交、推送并线上验证结果页

### Initial findings

- 本地 `.deploy-git` 的 HEAD 仍是 `2675915`，上一轮 `ResultPage`/`styles.css` 修改处于工作树未提交状态，因此 Render 线上继续提供旧结果页。
- `prompts/tarot_reader_system.zh.md` 和 `backend/app/llm/gemini_client.py` 的请求指令仍使用中文；需要改成英文指令，同时明确用户可见字段仍输出简体中文。
- 当前 prompt 虽然提到综合解读，但没有用可验证的英文硬约束要求 `spread_synthesis` 必须点名三张牌、位置、正逆位并串联用户问题；本轮会补上并限制重复冗长内容。
- 已完成：system prompt 和请求 scaffolding 改为英文，同时要求模型的 JSON 内容保持简体中文；多牌结果强制综合全部牌、位置与正逆位，后端增加不完整模型输出的兜底补全，并将单牌分析留空。
- 已完成：新增多牌综合输出单元测试；前端构建、后端测试和 Python 编译均通过；提交 `105fbd9` 已推送到 GitHub，Render 线上确认显示 3 张 Rider–Waite 牌面、3 个牌面结构项和综合解读。

## unslop 视觉精修（2026-11-03）

### Goal

使用 `heydamir/unslop` 的审查方法，保留塔罗抽牌的核心交互与 Rider–Waite 牌面，把页面从紫色发光模板感收敛为有明确塔罗材质和层级的深墨色界面。

### Phases

- [complete] Phase 32: 审查当前抽牌桌、手动填写页和结果页的视觉问题
- [complete] Phase 33: 完成中性墨色、哑金强调、排版标签和动效精修
- [complete] Phase 34: 构建并完成代码级/后端回归验证

### Direction

- Product: 帮用户从牌桌抽牌或填写牌面，并得到结合问题的中文塔罗解读。
- Character: 安静、仪式感、准确。
- World: 深色占卜桌、旧纸牌与哑金金属边线。
- Moments: 实际 Rider–Waite 牌面与抽牌时的扇形牌堆。
- Signature: 抽牌时只有当前牌背以哑金边线跳起，其他界面保持安静。

### Implementation

- 移除页面级紫色/金色径向渐变和网格背景，改用深墨色中性 ramp；保留牌面本身的纸张渐变作为内容视觉。
- 去除 logo sparkle tile 与发光阴影，改用扁平牌组图标；导航、面板、计数与按钮统一为非胶囊的 6–12px 半径。
- 将英文大写装饰标签改为中文短标签，降低 tracking，统一次级文本颜色和间距节奏。
- 保留并简化洗牌遮罩、触屏滑牌和 hover 跳牌的核心反馈，不改变抽牌、手动填写和结果数据流。

## Neon 匿名记录与个人历史页（2026-11-07）

### Goal

自动把抽牌/手动解读的完整信息保存至 Neon PostgreSQL，并让每个匿名浏览器只查看自己的记录，不显示登录或保存确认流程。

### Phases

- [complete] Phase 35: 增加 Neon PostgreSQL 存储、匿名 owner 隔离与自动保存/查询 API
- [complete] Phase 36: 新增个人记录页、导航入口与记录详情（牌面、牌义、牌阵及完整解读）
- [complete] Phase 37: 更新配置与项目文档，运行构建/语法检查并记录 Neon 部署配置状态
- [in progress] Phase 38: 发布本次源码并验证 Render 的 Neon 记录读取；真实自动保存尚未用成功解读请求验证。

### Decisions

- 匿名身份按浏览器配置文件生成随机密钥；同一浏览器可跨页面和重启查阅，清理站点数据或换设备后无法恢复旧记录。
- 后端只将匿名密钥的 SHA-256 哈希作为 owner key 存库，API 返回当前 owner 的记录。
- Neon `DATABASE_URL` 只配置在 FastAPI 服务，前端不接触数据库凭据。
- 解读成功后自动写入，不询问是否保存；数据库暂不可用时保留解读响应并由后端日志记录存储错误。
- Neon `DATABASE_URL` 已配置在 Render `tarot-api`；数据库凭据没有保存到源码或仓库。

### Implementation and verification

- [complete] `backend/app/storage.py` adds idempotent Neon table/index creation, full JSONB reading persistence, cursor-based history reads, and server-side SHA-256 ownership-key hashing.
- [complete] Both draw and manual reading flows automatically attach the same persistent browser key; the result page behavior remains unchanged.
- [complete] `/records` and the shared header menu show only the requesting browser's history, including card faces, orientation-specific meaning, full card catalog meanings, full reading output, retrieved source contexts, and pagination.
- [complete] Added the `psycopg[binary]==3.3.8` backend dependency, `DATABASE_URL` configuration template/Render Blueprint entry, and Neon setup notes in README.
- [complete] `npm run build`, Python compilation, and FastAPI route import succeeded. The build retains the existing warning that the separate Three.js shuffle chunk exceeds 500 kB.
- [pending] After this revision is Live, verify `/api/records` against Neon. A real reading has not yet been submitted to verify automatic insertion.

## 90 天记录保留与全屏等待体验（2026-11-08）

### Goal

让超过 90 天的匿名占卜记录自动清理；统一抽牌和手动填写的开始按钮文案；解读生成时显示覆盖整个视口的半透明黑色动画遮罩，并验证遮罩边界。

### Phases

- [complete] Phase 39: 为 Neon 记录加入 90 天过期清理
- [complete] Phase 40: 更新开始占卜按钮与全屏解读等待遮罩，并保证洗牌遮罩全屏
- [complete] Phase 41: 构建并检查桌面/手机视口遮罩覆盖

### Errors encountered

| Error | Attempt | Resolution |
|---|---:|---|
| Initial multi-file patch expected imports in a different order in `DrawPage.tsx` | 1 | Re-read exact file headers and will apply smaller, file-specific hunks. |
