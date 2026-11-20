# Progress

## 2026-11-15（优先回答问题）

- 检查发现原提示词要求每次生成独立建议；调整为优先按问题类型直接回答，只有用户要求行动或牌阵包含建议位且有额外价值时才生成独立建议。
- 明确过去／现在／未来及现状／挑战／建议牌位的解读方式；开放式三张牌不擅自指定牌位。无建议时保持字段为空，结果页原有条件渲染会隐藏建议区。
- 真实模拟发现备用模型仍会附加建议，并在开放式选择题中给出过于确定的判断；增加后端建议显示条件，并要求选择题说明没有逐项牌位时的限制。按中文关键词识别行动问题，少见表述可能不会显示独立建议，但问题解答与牌阵解读仍会保留。
- 相关后端测试 15 项通过；真实模拟包含上游服务错误。最后一次选择题模拟已隐藏无关建议并使用了 5 条原文片段，但仍过于确定，未说明牌阵的比较限制；生成质量需要继续观察。
- 用户要求将本轮解牌优化与历史分页一同上线；发布前前端构建、Python 编译与 15 项相关后端检查通过。后端完整测试在本机无输出卡住，未完成。
- 提交 `2dbfa09` 已推送，Render 前后端均显示该版本 Live；线上 API 健康检查返回 `ok`，网站首页可打开。

## 2026-11-11（原文检索加强）

- 开始检查用户提供的书籍文本及线上部署方式；计划在 Render 私有文件中提供原文，并强化按牌面及问题取材。
- Render `tarot-api` 已保存 `tarot-source.txt` Secret File，并设置 `TAROT_SOURCE_TEXT` 路径；选择 Save only，待代码部署后生效。
- 为抽中的小牌提供原文花色与数字原则；提升检索片段上限并让每张牌的象征资料均有空间。修正原文中星币三逆位段落的重复标题，未找到逆位原文时使用牌库的逆位资料。
- 针对检索的 8 项测试通过；真实原文 78 张逆位均可匹配。一组真实 Gemini 调用中主模型返回 504，备用模型成功生成解读。
- 提交 `ad2c533` 已部署到 Render；构建索引 412 段（234 牌库、178 原文）。线上标记为“检索验证”的模拟解读成功返回，包含 3 张牌原文、解牌方法及元素数字片段，逆位标记正确；测试记录已保存到 Neon。
- 上线验证脚本首次因 Windows PowerShell 默认编码导致中文元数据比较失败；改用 UTF-8 读取脚本，并按方向字段完成复核。历史分页修改仍保留在本地，未随本次后端部署提交。

## 2026-11-11（历史记录分页）

- 历史记录改为每页 10 条，使用上一页、下一页切换；查看详情后返回时保留当前页。
- 复用现有匿名记录接口的 offset、limit 和 has_more，不新增数据库或接口字段。
- 前端构建通过；Chrome 手机尺寸模拟验证 23 条跨三页、详情返回、加载失败、10 条和空记录状态。

## 2026-11-09（手机牌堆与导航）

- 修正牌堆入场动画结束后继续占用位移的问题，触屏滑动到两端并松手后仍可看到所指牌的悬浮效果。
- 区分触屏滑动与点按：滑动用于预览，点按抽牌；抽出的牌保留原位置为空。
- 手机菜单项目和结果页返回入口靠左，牌面与结果内容保持原有居中布局。
- 使用手机尺寸的 Chrome 触屏模拟验证左右两端悬浮及左、中、右点按抽牌；前端构建通过。

## 2026-11-08（Unslop 轻量整理）

- 按照 [unslop 的官方设计审查流程](https://github.com/heydamir/unslop)做轻量整理，并保留原作者 Damir Sokolovsky 的 CC BY 4.0 署名链接。
- 保留塔罗牌面、酒红暗色、衬线标题和牌背细节；普通面板改用安静的纯色层级与浅色细边，减少重复金边、阴影、星点和背景渐层。
- 统一小标签与正文的字色层级，提高手机牌面标签字号，并移除牌阵/提问区重复的小标题。
- `npm run build` 通过；仍有项目原有的 Three.js 洗牌场景 chunk 大于 500 kB 提示。

## 2026-11-08（抽牌留空位与牌面放大）

- 抽走的牌在扇形牌堆中保留原位置为空，不再压缩补位；剩余数量只统计仍可抽取的牌，切换牌阵或重新洗牌时仍会完整恢复/重排牌堆。
- 适度放大抽牌页与结果页的牌面，并收紧手机结果区的横向留白；三张牌仍保持横向排列。
- 牌背加入酒红渐层、细致菱格纹、双层徽记光环和星芒高光；结果页问题标题统一改为“你的问题”。
- 结果页去掉最外层结果卡片的边框、底色和阴影，保留牌面展示区的内层边框与原有留白；记录详情保持原样。
- 解读页顺序调整为“你的问题 → 你的牌面 → 解读结果”；手机端将返回入口、标题、牌面和解读内容居中，桌面排版不变。
- `npm run build` 通过；保留项目原有 Three.js 洗牌场景 chunk 大于 500 kB 的提示。

## 2026-11-08（90 天记录保留与解读等待遮罩）

- Neon 记录保留 90 天；历史读取和新解读保存时会自动删除超期数据，并建立 `created_at` 索引用于清理。没有后台定时任务：完全无请求时不会在过期瞬间运行 SQL；下一次读取历史或保存记录时会清除。
- 抽牌和手动填写共用“开始占卜”按钮与解读等待状态；解读遮罩为半透明黑色并显示翻牌/轨道/点状动画。洗牌遮罩和解读遮罩都通过 Portal 放进 `body`，锁定页面滚动并使用统一的固定全屏边界。
- `npm run build` 与后端 `py_compile` 通过；构建保留既有 Three.js 洗牌 chunk 大于 500 kB 的提示。
- Playwright Chromium 验证：桌面 1365×768、手机 390×844 下，两种遮罩均为 `position: fixed`，四边分别精确贴合视口（左/上 0，右/下等于视口宽/高）；解读遮罩 z-index 80、洗牌遮罩 70，均高于 Header 的 50。
- 本地临时验证脚本、截图和开发服务器已清理/关闭；代码尚未推送或部署。

## 2026-11-07（Neon 匿名占卜记录）

- 为抽牌与手动填写加入后台自动保存；记录问题、牌阵名称与类型、每张牌的牌位/正逆位、完整 Rider–Waite 牌库释义、LLM 完整解读，以及本次检索到的资料片段和 metadata。
- 新增 Neon PostgreSQL 存储模块，首次读写时自动创建 `tarot_readings` 表与按匿名身份/时间排序的索引；记录以 JSONB 保存完整释义结构。
- 浏览器生成 256 位随机匿名密钥并存入 `localStorage`，请求通过 `X-Anonymous-User` 发送；数据库仅保存其 SHA-256 哈希。历史 API 以该哈希限制读取范围，没有登录、姓名字段或保存确认提示。
- 新增 `/records` 个人记录页与 Header 菜单入口，支持逐页载入较早记录；列表先显示摘要，点击后以结果页版式查看问题、牌阵/牌面、问题回应、综合解读和建议，不用下拉折叠，也不显示“查看本次参考”。完整牌义和检索片段仍保存在数据库。
- 新增 `psycopg[binary]==3.3.8`、`DATABASE_URL` 示例配置及 Render API 服务变量声明；README 说明 Neon 配置和浏览器身份范围。
- 验证：`npm run build` 通过；Python `py_compile` 与 FastAPI 模块导入通过，路由表包含 `/api/records`。没有运行单元测试。生产打包保留现有的 Three.js 洗牌场景 chunk 大于 500 kB 提示。
- Neon 免费项目已在 Singapore 创建，连接池 `DATABASE_URL` 已配置在 Render `tarot-api`。保存变量触发的首次重建仍使用当时 GitHub 上的旧版本 `8a75aa0`；本次源码发布加入记录功能。真实读写仍待线上首次解读后确认。
- 无登录身份是按浏览器配置文件划分：同一浏览器可持续查看自己的记录；换设备、换浏览器或清除站点数据会产生新身份，不能自动取回旧记录。Neon Console 管理员可以查看所有用户记录。

## 2026-11-06（切换牌阵）

- 切换牌阵时直接更新牌位，不再请求新牌堆或播放洗牌动画；已抽的牌放回当前牌堆的原位置，保留原有顺序和正逆位。再次点击当前牌阵不会清空已抽牌。
- 进入或刷新抽牌页及点击“重新洗牌”仍会重新生成牌堆并播放洗牌动画。
- 前端构建通过；Chrome 检查桌面和手机切换牌阵不会请求新牌堆，并验证放回后的顺序及抽取同一位置时的正逆位保持一致；刷新和手动重新洗牌仍会请求新牌堆。

## 2026-11-06（立体洗牌动画）

- 根据用户提供的参考，将洗牌遮罩改为酒红与古金主题的立体牌堆，加入牌堆聚合、分组交错、收拢和展开过程；真实随机牌序仍使用原有后端洗牌逻辑。
- 使用 Three.js、React Three Fiber 和 GSAP 实现独立加载的立体场景与时间轴，并为不支持 WebGL 或选择减少动态效果的设备提供简化画面；洗牌期间暂停牌阵切换。
- 等待动画实际完成后再显示牌桌，数据加载较慢时保留等待画面；验证桌面与手机的洗牌、重新洗牌、三张横排、触屏滑牌、简化效果和慢速加载。
- 前端构建通过；在本机 Chrome 测试了桌面、手机竖屏与横屏、触摸滑牌、减少动态效果、WebGL 不可用和慢速牌堆请求。3D 资源单独打包，压缩后约 282 KB。
- 依赖审计提示 9 项现有依赖告警，涉及的依赖版本与本次修改前一致；没有擅自升级既有依赖。
- 本轮修改仅在本地，尚未推送或上线。

## 2026-11-04（上线准备）

- 用户要求将近期页面统一、输入提示和解牌优化发布至 GitHub 连接的 Render 服务。
- 发布前重新检查：前端构建通过，后端测试 22 passed；线上不包含本地原文，真实 Gemini 解读需要部署后再确认。
- 提交 `8a75aa0` 已推送，Render 的 `tarot-web` 与 `tarot-api` 均显示该版本 Live；线上牌阵与中文输入提示正常。
- 线上三张牌解读测试与一次重试均未返回结果。服务日志显示主模型返回 503，备用模型也未能完成；目前解牌仍不可用，需待 Gemini 服务恢复后复测。

## 2026-11-04（手动填写与抽牌页面统一）

- 手动填写页复用抽牌页的主题页首、牌阵选择和提问区，开始解读按钮也放在提问区内；保留手动选牌、增删牌与正逆位操作。
- Chrome 检查了手机三张牌横排、选择牌面、切换逆位、抽牌与空问题提示；前端构建通过。真实手动解读请求已送出，但 Gemini 当前返回服务繁忙，未能验证生成结果。

## 2026-11-04（问题输入提示）

- 抽牌与手动填写的提问表单改为在输入框下方显示中文提示，替代浏览器默认英文气泡；问题填写有效后提示自动消失。
- 两处统一检查空白、少于两个字和超过 500 字，并在提交前去掉首尾空格。Chrome 检查了两处提示与输入恢复，前端构建通过。

## 2026-11-04（手机手动牌面与解牌优化）

- 用四组虚构的感情、工作选择、友情和面试问题对照本地资料与旧版实际 Gemini 回答：发现部分回答绕开问题、重复抽象建议，偶尔将用户未提供的心理状态当成事实。
- 找到检索根因：本地原文为繁体，原检索经常把其他牌或书中案例选进上下文；现在能识别原文中的 78 个牌名标题，优先截取对应牌与方向的段落，并为多牌补充相关解牌方法。未识别逆位段落时回退到该牌一般内容与牌库。
- 发现线上默认牌库的正逆位为重复模板；已改为 78 张 Rider–Waite–Smith 牌各自的精简正逆位释义，检索时仅发送实际抽到的方向。原文仍只在本机配置时使用，Render 默认不包含原文。
- 英文 prompt 现在区分是非题、选择题和行动问题，要求围绕问题回答、连接牌位、减少重复和避免断言未提供的事实。中间版本的实际复测曾对工作选择给出过于肯定的建议，因此进一步调整了选择题与证据限制。
- 手动填牌在手机上保持三张横排；结果页增加牌面展示区、突出问题回应和建议，进入结果时回到页面顶部。Chrome 以 320px、375px 宽度检查了横排、牌名、正逆位及结果页。
- 最终后端测试 22 passed，前端构建通过。最终版本的多组真实 Gemini 复测及稍后的重试均返回 503 服务繁忙，尚不能确认最终 prompt 的实际生成质量；代码未推送或部署。

## 2026-10-28

- Inspected README, frontend routes/pages/styles, backend RAG modules, API models, tests and current `.env` configuration.
- Confirmed the live Chroma index is available with 412 chunks and 768-dimensional local embeddings.
- Added reusable snapshot/projection logic in `backend/app/rag/vector_store.py` for developer inspection.
- Added `scripts/rag_visualization.html.tmpl` and `scripts/generate_rag_visualization.py`; the generated artifact is standalone, embeds real data, and supports clickable Chunk/Embedding inspection.
- Removed the product `/rag` route, home-page entry, API endpoint, frontend types/page/styles and temporary product verification script after clarifying this should not appear in the frontend.
- Generated and rendered `rag-chunking-embedding.html` in the thread visualization directory: 412 points, 412 chunk rails, 768 dimensions.
- `npm run build` passed after cleanup; the frontend no longer contains the RAG visualization route or entry point.
- `python -m py_compile app\main.py app\rag\vector_store.py` and the 5 non-TestClient backend tests passed earlier; Chroma emitted its existing non-blocking telemetry warning while generating the artifact.
- Full browser smoke remains blocked by this host's Python 3.13 Windows asyncio socketpair issue; the standalone visualization was rendered with the visualization toolchain.
- Updated the Gemini chat model to `gemini-3.8-flash` in `.env`, the settings default, and `.env.example`; settings loading and Python syntax checks passed.
- Added transient-error fallback: if `gemini-3.8-flash` returns 429/5xx/UNAVAILABLE, the backend retries with `gemini-3.1-flash-lite` instead of returning a failed reading.
- Changed multi-card retrieval to guarantee card-specific catalog contexts for every selected card, and added a `牌阵综合解读` result section that links all positions, orientations and card relationships instead of presenting only separate single-card paragraphs.
- Verified the three-card flow in the browser with three selected cards: the result page contained all three cards, an integrated synthesis, card interaction, element analysis and numerology analysis; the API returned 200.

## 2026-10-31

- Started a Render Free deployment trial after inspecting the project architecture and free-tier constraints.
- Read the Render/Sites and planning workflow instructions.
- Confirmed the deployment gaps: production API base, Chroma index creation on a clean host, and hosted source availability; no code changes made yet.
- Added Render production configuration: CORS support for Render origins, deploy-time frontend API base normalization, and root `render.yaml` defining a free FastAPI service plus a free Vite static site.
- Added README deployment notes; the Render backend rebuilds the card-catalog Chroma index during the build and keeps Gemini secrets out of source.
- The frontend production build passed. A combined backend test command was stopped because the existing TestClient/Windows Python 3.13 asyncio socketpair issue reappeared; no deployment-specific test failure was observed.
- The focused backend checks passed: 6 tests, Python compilation, 412 deploy-time knowledge chunks, and `render.yaml` parsing.
- Created a separate writable deployment Git directory and committed the source as `a875c99`; the workspace's default `.git` remains protected/read-only.
- Render publication is currently waiting at GitHub sign-in because the connected GitHub account has no accessible repository and the local GitHub CLI token is invalid. The GitHub sign-in tab was preserved for user handoff.
- Switched to the requested Git/GitHub push workflow. Created the private `KhawVicky/tarot-rag-reader` repository in the user's Chrome; no source files were uploaded through the web file picker. `gh auth login --web` is waiting for the user to enter its one-time device code in Chrome before the local commit can be pushed.
- GitHub device authorization completed and the checked commit was pushed successfully to `KhawVicky/tarot-rag-reader` on `main`.
- Render OAuth is currently blocked because GitHub's Render authorization page shows the Authorize button disabled; GitHub requires a verified email before an OAuth app can be authorized. The Render OAuth page was preserved in Chrome for continuation after email verification.
- Render email verification completed in the user's Chrome. GitHub Render App access was restricted to `KhawVicky/tarot-rag-reader`, the private repository became visible, and the Blueprint was imported successfully.
- Render detected the two free services from `render.yaml`: `tarot-api` (web service) and `tarot-web` (static site). The deployment page is waiting for the user to paste `GEMINI_API_KEY` into the secret Value field; the key has not been read or entered by the assistant.
- The user supplied `GEMINI_API_KEY` directly in Render. Blueprint `tarot-rag-reader` was submitted successfully from commit `f621f45`; Render currently shows the sync as `running` while creating `tarot-api` and `tarot-web`.
- Render created the free API service at `https://tarot-api-ey4t.onrender.com`; its first deploy is still `Building`. The free frontend service is still being created by the same Blueprint sync.
- Both Render services eventually reached `Deployed`; API health returned `{"status":"ok"}` and the frontend loaded its home page.
- Direct `/draw` initially returned 404, so `render.yaml` now includes the Render SPA rewrite `/*` → `/index.html`; commit `899c460` was pushed and the direct route loaded afterward.
- The direct route then exposed a production wiring issue: `fromService.property: host` supplied Render's private hostname to the static build, causing `Failed to fetch`. Updated `VITE_API_BASE` to reference `RENDER_EXTERNAL_URL`; this fix is prepared locally and needs the next push/sync before final frontend verification.
- Render synced commit `190ef06`; the static environment now contains `https://tarot-api-ey4t.onrender.com`, and the frontend rebuild is live.
- Final online verification passed in the user's Chrome: `/draw` loads directly, all four spreads appear, the 78-card deck loads, a card can be drawn and shows a classic card face (`星币皇后 正位`), and the drawn card becomes disabled to prevent duplicate selection.
- Deployment URLs: frontend `https://tarot-web-31pf.onrender.com`, API `https://tarot-api-ey4t.onrender.com`.

## 线上解牌失败修复（2026-10-31）

- 用户手机截图显示三张牌和牌背已正常加载，但点击解牌后显示 `Load failed`。
- Render 日志对应到 `/api/readings` 的 CORS 预检后，API 实例以状态 132 重启；随后服务自动恢复。GET 牌阵/牌堆接口正常，故问题集中在解牌请求内部。
- 将 `backend/app/rag/vector_store.py` 的检索从 Chroma `collection.query` 改为一次读取已有 documents/metadata，再按卡牌和查询词做轻量纯 Python 排序，避免 Render Free CPU 上触发 native 查询路径；本地三张牌检索返回 10 个上下文。
- 本地 `npm run build` 通过，6 个聚焦后端测试通过；代码尚未推送，Phase 12 等待发布后线上验证。
- 第一版部署后仍复现状态 132，说明仅改掉 `collection.query` 不够；已进一步移除线上请求对 Chroma `get_collection` / `collection.get` 的依赖，并把 Chroma 改为惰性导入。线上解牌现在直接从部署内的 78 张牌知识库构造 234 个小块，再用纯 Python 词法排序，Chroma 仍只在构建索引或开发者可视化时使用。
- 第二版本地验证通过：前端构建、6 个聚焦后端测试、Python 编译，以及三张牌检索 10 个上下文均通过；待推送并重新验证线上解牌。
- 第二版已提交并推送为 `efaf694`；Render 部署状态为 `Deploy succeeded | Live`。
- 线上三张牌复测通过：牌面正常生成，提交“会分手吗？”后成功进入 `/result`，返回牌阵综合解读、牌组互动、元素分析、数字分析、问题解答和建议；未再出现 `Load failed`。
- 根因确认是 Render Free 在解牌请求中触发 Chroma 运行时 native 路径后以状态 132 重启；当前线上请求改为从知识库文件构造小型上下文并使用纯 Python 排序，Chroma 仅在构建索引或开发者可视化时按需导入。

## 2026-11-02

- 开始处理移动端体验反馈：需要可见洗牌动画、可重复重新洗牌、顺滑牌背 hover/触摸反馈，以及解读请求不再无限等待。
- 初步确认牌桌已有重新洗牌逻辑，但加载状态只有静态提示；前端请求没有超时，后端 Gemini 调用没有显式超时或并发保护。
- 增加动态洗牌牌堆画面、重新洗牌中的按钮状态、牌堆入场动画，以及 hover / focus / touch 的顺滑上移效果；线上 DOM/CSS 已确认加载 `deck-card-arrive` 与 `touch-action: manipulation`。
- 增加前端请求取消超时：目录请求 75 秒，解读请求 90 秒；加入网络中断、429、503 和超时的用户可读提示，解读中显示明确状态。
- 增加后端 Gemini 45 秒请求超时、Gemini 3.8 Flash 低思考级别，以及单实例最多 2 个并发解读；忙时返回 429 而不是让请求无限排队。
- `npm run build`、Python 编译和 6 个不依赖 TestClient 的后端测试通过；`test_deck.py` 的 CORS TestClient 用例仍复现既有 Windows Python 3.13 asyncio 卡住问题。
- 提交 `7d9b5d7` 已推送并上线 Render；线上真实三张牌提交成功进入 `/result`，移动端等待链路已完成验证。

## 2026-11-02（入口与移动牌阵）

- 开始处理入口与布局反馈：根路径改为直接进入抽牌桌，新增全局 logo/header/menu，增强牌背跃起反馈，并固定手机三张牌横向排列。
- 已完成：`/` 直接进入抽牌桌；`AppShell` 加入 Tarot RAG logo、Header menu 和手机端折叠菜单；牌桌移除返回首页入口。
- 已完成：三张牌改为固定三列 CSS Grid，手机端只缩小卡片与间距、不再纵向堆叠；牌背 hover/focus/active 改为明显跳起、缩放和阴影反馈。
- 已验证：前端 `npm run build` 通过；Render 线上根路径刷新后显示新 Header 与抽牌桌，三张牌线上计算样式为横向三列；提交 `58f552e` 已推送。

## 2026-11-02（牌面可见性与洗牌遮罩）

- 复现线上抽牌问题：牌面 DOM 已生成，但动态网格类未进入生产 CSS，单张牌列宽被计算为约 1.67px，因此视觉上像没有牌面。
- 计划改用静态可识别的单张/三张网格类，并将洗牌改为固定至少 2.4 秒的中央半透明遮罩动画。
- 本地实现已提交并推送为 `95aa4de`；Render 在推送后约 25 秒仍返回旧资源，继续等待自动部署完成。
- Render 已将 `95aa4de` 部署为 Live；线上抽牌显示完整威特牌面（约 232×348px），初始洗牌与重新洗牌均显示中央半透明遮罩，重新洗牌约 2.4 秒后恢复牌堆。
- 本轮完成：修复动态网格类导致的牌面不可见问题，加入固定 2.4 秒洗牌遮罩，并完成构建、线上抽牌和重新洗牌验证。

## 2026-11-02（触屏滑牌反馈）

- 开始处理触屏滑过牌堆无反馈：当前只重置了 touch 设备的 hover，没有 pointer move 状态。
- 计划在牌堆容器上追踪手指当前经过的牌，并复用 desktop 的上移/放大/高亮视觉。
- 已完成：牌堆容器追踪触屏 pointer，滑过的牌会添加跳起/放大/高亮状态，松手或离开时恢复；本地构建通过，线上静态资源已更新。
- 用户实测仍无触屏滑牌反馈，进入第二轮修复：改用原生 touch move，并按牌堆横向位置计算当前牌，不再依赖窄按钮的命中测试。
- 第二轮已完成并上线：原生 touch 事件 + 横向坐标映射 + `touch-action: none`；线上最新资源已确认加载，提交 `bd647d5` 已推送。

## 2026-11-02（结果页牌面与牌阵核对）

- 已确认结果页当前只显示抽牌文字，没有显示三张实际牌面；已确认可直接复用现有 `TarotCardFace` 与 `/api/cards`。
- 已确认 source 文本的进阶牌阵包括是非题、人际关系、直指核心；当前产品牌阵仍是四个简化选项，当前解读 prompt 已要求多牌综合，但尚未把 source 的进阶牌阵结构直接做成可选牌阵。
- 下一步：结果页加入横向牌面卡组，并把互动/元素/数字整合为紧凑摘要，完整内容收进可展开区；随后运行构建并进行页面验证。
- 已完成：结果页通过 `/api/cards` 显示三张实际 Rider–Waite 牌面；牌组互动、元素、数字整合为“牌面结构”摘要，完整分析可展开。
- 已验证：`npm run build` 通过；本地 Chrome 检查到 3 个横向牌面、3 个威特牌图资源，以及可展开的完整分析区。临时测试文件已清理。
- 当前 source 对照结论：解牌 prompt 已要求多牌综合成故事，但产品牌阵仍是四个简化选项；source 的是非题、人际关系、直指核心等进阶牌阵尚未直接作为可选牌阵。
- 部署注意：本机 `.env` 会把 `knowledge_base/source_text/tarot_epub_extracted.txt` 加入 RAG，但该目录被 `.gitignore` 排除，Render 的 `render.yaml` 也未配置 `TAROT_SOURCE_TEXT`；因此线上当前主要依赖 78 张结构化牌库和系统 prompt，不是完整 source 文本。

## 2026-11-03（英文 prompt 与结果页线上版本）

- 用户反馈线上结果没有显示抽到的牌，也没有出现综合解读；核对后确认上一轮结果页/牌面 UI 仍未提交到 `.deploy-git`，线上实际还是旧前端。
- 已确认当前 LLM system prompt 与请求标签仍为中文；本轮改为英文指令，并明确模型输出字段必须使用简体中文。
- 已补强三张牌综合输出约束：`spread_synthesis` 必须点名每张牌、牌位、正逆位并结合用户问题；`card_interaction` 必须整合全部牌；多牌时 `single_card_analysis` 为空；后端对模型漏牌名/位置的输出增加兜底补全。
- 已新增 `backend/tests/test_llm_integration.py`，并通过 5 个后端测试、Python 编译和前端 `npm run build`。
- 已提交 `105fbd9` 并推送到 GitHub；Render 线上验证到 3 张实际 Rider–Waite 牌图、3 个结构摘要项和包含全部牌的综合解读。
- 现有浏览器里的旧结果可能来自 `sessionStorage`，不会自动重新调用 LLM；要验证新 prompt，请刷新后重新洗牌/抽牌并重新点击解读。

## 2026-11-03（unslop 视觉精修）

- 按 `heydamir/unslop` 的 audit → direction → passes 方法审查了抽牌桌、手动填写页和结果页；确认主要问题是页面级紫色渐变/网格、发光阴影、过多胶囊边界、大写英文装饰标签和 sparkle logo tile。
- 保留产品核心：扇形牌堆、触屏滑牌、hover 跳牌、2.4 秒洗牌遮罩、Rider–Waite 牌面、三张牌横向展示和综合解读顺序。
- 已改为深墨色中性层级、哑金单一强调色、扁平牌组 logo、中文短标签、安静的 hairline 边框和更明确的 raised surface；牌面内部仍保留纸张/金属材质渐变。
- `npm run build` 通过；相关后端回归测试通过（5 passed）。本轮代码尚未推送到 GitHub，线上页面仍是上一版，待用户明确要求发布后再部署。

## 2026-11-03（塔罗主题配色）

- 根据用户选择，将本地抽牌页、手动填写页和结果页调整为深酒红背景、暖羊皮白文字与古铜金强调色，并同步牌背、表单、导航与洗牌遮罩。
- `npm run build` 通过；检查了主要文字、辅助文字和按钮的颜色对比度，并在 Chrome 本地页面查看了抽牌桌实际效果。未推送或部署。
- 根据用户反馈增加视觉层次：抽牌页加入月相星盘与细边框，抽牌/手动填写牌阵加入牌数示意，牌桌、牌背与选中状态加入暖金细节；保留原有抽牌与洗牌逻辑。构建通过，Chrome 本地抽牌页已检查。

## 2026-11-03（解牌内容与检索优化）

- 解牌提示词调整为综合解读、问题解答和具体建议；元素和数字按资料及相关性自然融入，禁止把宫廷牌序号当作通用数字学规则，也避免编造他人的心理或将参考例子当作用户事实。
- 多牌结果若遗漏牌名，最多进行一次限时补写；仍不完整时显示提示，不再以附加牌单伪装成解读。旧版独立分析保留在可展开区域。
- 检索时优先为每张牌提供正逆位、总体牌义与象征，再为配置的原文预留相关段落及实质解牌方法的位置；当前仍是词语匹配，原文的繁简体匹配和语义相关度有局限。
- 前端构建和相关后端测试通过；一次本地真实原文检索返回 9 个牌库片段及 2 个原文片段，并避开目录片段。Render 默认仍未提供原文，部署后需单独配置有权使用的文件与路径。
- 本地三张牌真实调用尝试两次，Gemini 主模型与备用模型均返回 503 高负载，尚未验证真实新生成文本；服务现将上游繁忙转换为用户可读的 503 提示，相关测试通过。

## 2026-11-03（结果页返回路径）

- 生成结果时在浏览器会话中记录来源，结果页“重新解读”依来源返回抽牌桌或手动填写页；旧结果没有来源时默认返回抽牌桌。
- 前端构建通过；使用隔离浏览器和模拟解读响应，验证两种入口在结果页刷新后均能返回对应页面。

## 2026-11-03（准备线上更新）

- 按用户要求准备发布本轮塔罗主题、结果页返回路径和解牌优化；本地密钥、原文资料和向量索引继续排除在 Git 之外。
- 发布前 `npm run build` 通过，后端完整测试 18 项通过；此前真实 Gemini 测试遇到主备模型高负载 503，生成质量仍需在服务恢复后复测。

## 2026-11-20（新版解读与原文检索）

- 根据 20 条线上测试记录，改进正位宫廷牌的原文检索：读取人物和事件小节，并依据问题选择片段，避免只取得标题关键词。
- 在原文检索中标注实际重复的数字与花色，补充相关组合解牌方法；宫廷牌目录编号不作为数字牌。英文 prompt 要求直接回答各个问题重点、结合牌面与时间范围、减少重复，同时避免将未提供的个人感受写成事实。
- 新生成解读统一为问题回答、综合解读和按需建议；模型偶尔返回的旧版独立分析字段会被清空，历史记录仍按原有方式读取。
- 后端完整测试通过（39 项）；本地原文检查覆盖 78 张牌的正逆位，均匹配到对应片段。真实模型复测中，选择题结合了两张数字二，考试题给出了分阶段安排；关系题偶尔仍会对用户感受做过度推断。
- 发布前主模型多次返回 429，备用模型可生成结果但偶有 503 或超时；发布后需继续观察。
