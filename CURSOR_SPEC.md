# My Siami Feed - Cursor 開發規格書

最後更新：2026-12-31

## 1. 專案基本資訊與現狀

- 專案名稱：My Siami Feed
- 線上預覽：https://my-siami-feed.vercel.app/
- 當前進度：約 68%（核心 feed、X 分頁、音訊朗讀、行情與新聞 cron、設定抽屜與導覽重構已上 main；12/23 合併品質修復與測試補強；待辦以 RWD、分類自動化、AI 品質與營運可觀測性為主）
- 目前 `main` 最新提交：`5a34a9d`（2026-12-23，Merge PR #106）
- 專案角色分工：
  - PM / 需求提出：Yanli
  - 開發執行：Cursor Agent
- 開發原則：核心基礎架構與基本畫面已完成，後續以增量開發為主，請勿任意重構現有穩定功能。

### 技術棧

- 前端框架：Next.js 16 App Router、React 19、TypeScript
- 樣式工具：Tailwind CSS 4、自製元件、lucide-react icons
- 狀態管理：React hooks（`useState`、`useEffect`、`useMemo`、`useCallback`）
- 資料庫與即時資料：Supabase Database、Supabase Realtime
- AI 回覆：Vercel AI SDK + `@ai-sdk/google`，只允許直接呼叫 Google Gemini API，不使用 Vercel AI Gateway、不使用 OpenAI
- 股價資料：TWSE MIS 即時行情為優先來源，Yahoo Finance chart 為 fallback；首頁 `StockTicker` 依盤勢輪詢更新
- 部署平台：Vercel production deployment，GitHub main branch push 觸發部署

### 目前主要檔案

- `app/page.tsx`：首頁 feed、搜尋、分類、展開討論、留言表單
- `app/api/comments/route.ts`：留言讀取與建立 API
- `components/PostCard.tsx`：文章卡片與展開區塊
- `lib/supabase.ts`：Supabase client
- `lib/ai/commentReply.ts`：Gemini / 行情資料 / fallback 回覆邏輯
- `lib/types.ts`：共用型別
- `supabase/migrations/20260519160000_add_comments.sql`：comments 表相容 migration

## 2. 核心設計架構與規則

### 程式碼風格

- 保持簡潔、模組化的元件設計。
- 禁止引入不必要的第三方套件。
- 優先使用既有工具：Next.js、React、Tailwind、Supabase、Vercel、Google Gemini API。
- 不要為了小功能建立過度抽象。
- UI 目前以黑色主題、白字、橘色重點為主，參考 `siami.tw` 的視覺方向。

### 檔案組織

- 元件放在 `components/`。
- 頁面放在 `app/`。
- API routes 放在 `app/api/`。
- 共用工具與型別放在 `lib/`。
- Supabase schema / migration 放在 `supabase/migrations/`。

### 權限與安全邊界

Cursor Agent 幾乎可以操作專案內程式碼與一般部署流程，但以下事項需要特別小心：

- 不可提交 `.env*`、API key、token、credential。
- 涉及 Supabase schema、資料刪除、RLS policy、production migration 時，必須先說明目的與風險。
- 涉及 Vercel environment variables、domain、billing、team/project 高權限設定時，必須先確認。
- 只允許 Google Gemini API 作為 AI provider；不要重新接回 Vercel AI Gateway 或 OpenAI，除非 PM 明確改需求。
- 若 Google Gemini API key 不存在或呼叫失敗，必須清楚告知 AI 未啟用，不可回傳假裝 AI 思考過的罐頭答案。

### 防壞機制

每次任務開始前：

1. 執行專案 git preflight：
   - `git fetch origin`
   - `git status --short`
   - `git status -sb`
   - `git rev-parse HEAD`
   - `git rev-parse @{u}`
2. 只有工作樹乾淨且本地 `HEAD` 等於 upstream 時才開始修改。
3. 修改任何檔案前，先理解該檔案與其他元件的依賴關係。

每次任務完成後：

- 程式碼變更至少執行：
  - `npm run lint`
  - `npm run build`
- 若有 UI / API / DB 行為變更，需要做對應功能測試。
- 完成一個任務階段後，commit 並 push 到 GitHub。

## 3. 當前功能清單與狀態

### 已完成

- [x] 環境建置與 Vercel 部署
- [x] Next.js App Router 基礎架構
- [x] 黑色主題首頁 UI
- [x] Supabase `posts` / `categories` 讀取
- [x] Supabase Realtime 監聽新貼文
- [x] 文章搜尋
- [x] 分類篩選
- [x] 文章卡片與展開討論區
- [x] 留言建立與讀取 API
- [x] Supabase `comments` 相容 migration
- [x] 留言後產生 Siami AI 回覆
- [x] 只使用 Google Gemini API，不使用 Vercel AI Gateway / OpenAI
- [x] 台積電股價問題可抓取 Yahoo Finance 行情資料
- [x] 基礎 README
- [x] 專案專屬 git sync workflow rule / skill

### 未完成 / 待調整

- [ ] 頁面細節優化：手機版 `NewsArchiveSidebar` 抽屜、`StockTicker` 橫向捲動與資訊密度（頂部導覽已取代舊側欄，小螢幕仍需收尾）
- [x] 展開討論筆數：列表初始狀態應直接顯示實際留言數，而不是打開後才更新
- [x] 即時股價展示元件（含 TWSE 輪詢與單元測試）
- [x] 每日上午 08:55（台灣時間）自動抓取台股相關重大新聞
- [x] 新聞資料來源策略與去重策略
- [ ] 新聞分類自動化（建議先做關鍵字規則，避免額外 Gemini 費用）
- [ ] AI 回覆品質提升：需要更多文章上下文、可引用來源、避免只根據單篇短內容回答
- [x] 測試策略：`npm test`（Vitest + 覆蓋率門檻）、`npm run test:e2e`（Playwright）；持續補齊行情與新聞路徑
- [x] 即時 X 分頁、AI 趨勢文章、Web Audio 朗讀、無障礙 landmarks、SSR 效能調校（2026-12-15～16 合併至 main）
- [x] 設定抽屜、預設深色主題、內文去重、相關 X 貼文與 UX 色票對齊（2026-12-18）

### 可以碰的範圍

- 一般前端 UI、元件、API route、資料讀取、留言功能、AI 回覆策略、Supabase migration、Vercel deployment 都可以由 Cursor Agent 處理。

### 需要先確認的範圍

- API key / secret 設定
- Supabase production schema 高風險更動
- Supabase 資料批量刪除或不可逆 migration
- Vercel billing、domain、team 權限、環境變數刪除
- 任何可能產生額外費用的第三方 API

## 4. 本次需求與待開發清單

> Cursor Agent 必讀規則：每次開始任何新任務前，都必須先閱讀本節，確認「已知 Bug 修復」與「待開發功能」兩個清單的狀態。每次完成任務後，必須回到本節更新項目狀態，並同步更新第 6 節開發日誌。

### 狀態標記規則

- `[todo]`：尚未開始。
- `[doing]`：正在開發或驗證中。
- `[blocked]`：被權限、金鑰、外部服務、資料不明等因素卡住。
- `[done]`：已完成、已驗證、已部署或明確不需部署。

### 每次任務檢查流程

1. 任務開始前：逐項檢查「已知 Bug 修復」與「待開發功能」，判斷本次任務是否涉及其中任何項目。
2. 任務進行中：若開始處理某項，將狀態改為 `[doing]`。
3. 任務完成後：只有符合第 5 節 Definition of Done，才可改為 `[done]`。
4. 若無法完成：改為 `[blocked]`，並寫明卡住原因與下一步需要 PM 提供什麼。
5. 每次回覆 PM 時：簡短說明本次有更新哪些第 4 點項目。

### 已知 Bug 修復

1. `[done]` 展開討論筆數問題
   - 現象：網站初始載入時，有留言的貼文仍顯示 `(0)`。
   - 現況：只有使用者打開討論後，該貼文留言數才會變正確。
   - 目標：文章列表初始載入時就顯示實際留言數。
   - 可能實作方向：
     - 查詢 `comments` 時預載各 post 的 count。
     - 或新增 Supabase view / RPC 提供 `post_id -> comment_count`。
     - 避免 N+1 query。

### 待開發功能

0. `[done]` 即時 X 分頁與 AI 趨勢文章（2026-12-15）
   - 新增 `public.x_posts` migration 與手動範例 SQL。前端分頁讀取貼文、留言與最後更新時間。
   - AI 趨勢文章寫在 `supabase/seed/20261215_ai_trends_articles.sql`，該分類以 Markdown 顯示內文。
   - 兩個 SQL 都要由 PM 手動套用，本任務沒有資料庫寫入權限。

1. `[done]` 台股重大新聞自動抓取
   - 執行時間：每天台灣時間 08:55。
   - 目標內容：台灣股票相關重大新聞，優先國際股市、國際總經、供應鏈、半導體、航運、ETF、匯率、利率等會影響台股的新聞。
   - 數量：最少 5 條，最多 15 條。
   - 需要能力：
     - 定時任務：可用 Vercel Cron 或其他 scheduler。
     - 新聞來源：需挑選免費或不會額外收費的來源。
     - 去重：避免同一新聞重複寫入。
     - 分類：寫入 `categories`，必要時新增分類。
     - AI 整理：可用 Gemini 將新聞整理成標題、摘要、內容、來源。
   - 注意：任何可能產生 API 費用的新聞搜尋服務必須先確認。
   - 本 repo 已完成的安全部分：
     - 新增 Vercel Cron route：`/api/cron/taiwan-stock-news`。
     - 排程設定為每天 UTC 00:55，也就是台灣時間 08:55。
     - 使用免費 RSS 來源：TWSE 官方 RSS 與 Google News RSS 搜尋。
     - 寫入既有 `posts`，分類使用既有 `finance` category。
     - 以 `source_url` 與 `title` 去重，避免與 Hermes 或其他流程已寫入的新聞重複。
     - Gemini 新聞整理預設關閉；只有 `NEWS_DIGEST_USE_AI=true` 才會使用，避免非預期 API 用量。
   - Hermes 整合方式：
     - 已找到 Hermes 既有腳本 `/Users/yanli/stock_news_bot.py` 的實際行為：抓 Google News `finance` RSS Top 10，發送「今日金融/股市新聞摘要 (Top 10)」到 Telegram。
     - 已將新聞來源行為移植到本專案新聞 Cron：保留 Google News `finance` RSS Top 10 並寫入網站 `posts`。
     - Telegram 通知仍由 Hermes agent 原本流程處理，`my-siami-feed` 不需要設定 Telegram token。
     - 已新增相容端點 `/api/cron/fetch-news`，也可用 `Authorization: Bearer <CRON_SECRET>` 手動觸發同一套新聞整合流程。
   - 完成狀態：
     - PM 已在 Vercel 設定 `CRON_SECRET`。
     - 每日新聞 Cron 可專注寫入網站 feed；Telegram 通知不屬於本站責任範圍。

2. `[done]` 即時股價展示
   - 目標：透過免費行情資料來源抓取即時或非開盤時間的收盤價。
   - 初始標的：
     - `2330.TW` 台積電
     - `2603.TW` 長榮
     - `2615.TW` 萬海
     - `00403A.TW` 統一台灣高息動能
     - `0050.TW` 元大台灣50
   - 初步資料源：Yahoo Finance chart endpoint（免費但非正式保證 API）。
   - 需要能力：
     - 股票清單設定
     - 價格、漲跌、時間、交易狀態
     - RWD 股價卡片或列表
     - 錯誤與 rate limit fallback
   - 完成狀態：
     - 新增 `/api/market-quotes`，由 server 端統一呼叫 Yahoo Finance chart endpoint。
     - 首頁標題下方、搜尋區上方新增五檔股價卡片。
     - 已確認五個 Yahoo symbol 都可讀取，其中萬海為 `2615.TW`、`00403A` 使用 `00403A.TW`。
     - 已驗證本地 API、頁面位置、`npm run lint`、`npm run build`。
   - 2026-12-18 增補：TWSE MIS 即時行情、盤中輪詢、`shouldRefreshQuotes` 與相關測試；Yahoo 仍為 fallback。

3. `[todo]` 手機版 RWD 收尾
   - `NewsArchiveSidebar`：小螢幕抽屜手勢、焦點陷阱、與頂部導覽不重疊。
   - `StockTicker`：五檔卡片在窄螢幕可橫向捲動或收合，避免裁切。
   - 驗收：`npm run test:e2e` 或手動 375px 寬度抽查。

4. `[todo]` 新聞關鍵字分類（零 API 成本）
   - 在寫入 `posts` 前或 cron 後處理，依標題/摘要關鍵字對應既有 `categories`。
   - 與 RSS 去重邏輯分離，需單元測試覆蓋邊界（空分類、多關鍵字命中）。

5. `[todo]` Cron 健康與可觀測性
   - 定期確認 Vercel Cron 日誌與 Supabase `posts` 是否有 08:55 寫入。
   - 本機／手動觸發：`Authorization: Bearer <CRON_SECRET>` 呼叫 `/api/cron/fetch-news?dryRun=1`（預期 `candidates` > 0；未授權為 401）。

6. `[todo]` AI 留言回覆上下文
   - 展開討論時帶入貼文全文、`source_url`、相關 X 摘要（若已有）。
   - 維持「無金鑰則明確 fallback」，禁止假裝已推理。

7. `[todo]` 新聞封存檢索
   - 封存側欄／頂部導覽下的日期與分類篩選與主 feed 搜尋一致。

8. `[doing]` 規格書與進度同步（2026-12-20 起）
   - 本文件與 `main` 實際功能對齊；每日 cron 自動化檢視後更新第 4、6 節。
   - [PR #103](https://github.com/s102213039/my-siami-feed/pull/103)～[PR #104](https://github.com/s102213039/my-siami-feed/pull/104)、[PR #107](https://github.com/s102213039/my-siami-feed/pull/107) 為早期／重複草稿；**以 [PR #108](https://github.com/s102213039/my-siami-feed/pull/108)**（分支 `cursor/development-progress-and-plan-update-1e7b`，含 12/25～12/31 日誌）為單一合併目標，merge 後關閉 #103／#104／#107。

## 5. 完成定義（Definition of Done）

每個功能或 bug 修復完成時，必須滿足：

1. 本地可以順利執行 `npm run build`，不可有 Error。
2. 程式碼需通過 `npm run lint`。
3. 元件具備 RWD，手機版與桌面版不可明顯跑版。
4. 若涉及 API，需實測成功與失敗路徑。
5. 若涉及 Supabase，需確認 migration / query 不破壞既有資料。
6. 若涉及 Vercel production，需確認 deployment `READY` 並查看 runtime error logs。
7. 測試資料需刪除，避免污染 production。
8. 完成後更新本文件的開發日誌。

## 6. 開發日誌

### 2026-12-31

- 每日進度檢視：`main` 仍為 `5a34a9d`（2026-12-23）；`main` 上 `CURSOR_SPEC.md` 仍為 2026-05-21 舊版。本日排程於分支 `cursor/development-progress-and-plan-update-1e7b` 接續 [PR #108](https://github.com/s102213039/my-siami-feed/pull/108) 追加本節。
- **昨日（12/30）實際產出**：**無**應用程式進 `main`；僅 docs——提交 `c71e844`（2026-12-30 開發日誌與優先序）推送至 PR #108。待辦 3～7 **仍未在 main 落地**；連續第六個「功能空窗日」（12/25～12/30 僅累積規格／排程日誌，**合併規格書**已拖六日）。
- 台灣 **12/30** 08:55（UTC 12/30 00:55）新聞 Cron 理論上已觸發；待辦 5 建議一次抽查 **12/25～12/30** 六日 `finance` 新帖（Agent 仍無 Vercel Dashboard／`CRON_SECRET` 時無法代查 production）。
- **今日建議優先順序**（主線不變；**必須**在 12/31 結束前 merge spec **或**合併後當日合併至少一項待辦 3～4 的功能 PR，避免進入第七個空窗日）：
  1. **合併規格書** — merge [PR #108](https://github.com/s102213039/my-siami-feed/pull/108)（含本節），關閉重複 docs PR #103／#104／#107。
  2. **手機版 RWD（項目 3）** — 優先 **`StockTicker` 窄螢幕橫捲**（單檔、易驗收）；同日或次日接 `NewsArchiveSidebar` 抽屜與焦點陷阱。
  3. **Cron 健康（項目 5）** — 抽查 **12/25～12/30** 08:55 後新 `posts`；異常查 `CRON_SECRET` 與 `/api/cron/fetch-news` runtime log。
  4. **關鍵字新聞分類（項目 4）** — `lib/news` 規則 + Vitest，不依賴 Gemini；可與 RWD 並行第二 PR。
  5. **AI 留言上下文（項目 6）** → **封存檢索（項目 7）**。

### 2026-12-30

- 每日進度檢視：`main` 仍為 `5a34a9d`（2026-12-23）；`main` 上 `CURSOR_SPEC.md` 仍為 2026-05-21 舊版。本日排程於分支 `cursor/development-progress-and-plan-update-1e7b` 接續 [PR #108](https://github.com/s102213039/my-siami-feed/pull/108) 追加本節。
- **昨日（12/29）實際產出**：**無**應用程式進 `main`；僅 docs——提交 `8618861`（2026-12-29 開發日誌與優先序）推送至 PR #108。待辦 3～7 **仍未在 main 落地**；連續第五個「功能空窗日」（12/25～12/29 僅累積規格／排程日誌，**合併規格書**已拖五日）。
- 台灣 **12/29** 08:55（UTC 12/29 00:55）新聞 Cron 理論上已觸發；待辦 5 建議一次抽查 **12/25～12/29** 五日 `finance` 新帖（Agent 仍無 Vercel Dashboard／`CRON_SECRET` 時無法代查 production）。
- **今日建議優先順序**（主線不變；若 12/30 仍僅更新 spec，應在同日由 PM merge PR #108，避免進入第六個空窗日）：
  1. **合併規格書** — merge [PR #108](https://github.com/s102213039/my-siami-feed/pull/108)（含本節），關閉重複 docs PR #103／#104／#107。
  2. **手機版 RWD（項目 3）** — `NewsArchiveSidebar` 抽屜 + `StockTicker` 窄螢幕橫捲；merge spec 後**當日**應開第一支功能 PR（建議先做 `StockTicker` 橫捲，改動面小、易驗收）。
  3. **Cron 健康（項目 5）** — 抽查 **12/25～12/29** 08:55 後新 `posts`；異常查 `CRON_SECRET` 與 `/api/cron/fetch-news` runtime log。
  4. **關鍵字新聞分類（項目 4）** — `lib/news` 規則 + Vitest，不依賴 Gemini。
  5. **AI 留言上下文（項目 6）** → **封存檢索（項目 7）**。

### 2026-12-29

- 每日進度檢視：`main` 仍為 `5a34a9d`（2026-12-23）；`main` 上 `CURSOR_SPEC.md` 仍為 2026-05-21 舊版。本日排程於分支 `cursor/development-progress-and-plan-update-1e7b` 接續 [PR #108](https://github.com/s102213039/my-siami-feed/pull/108) 追加本節。
- **昨日（12/28）實際產出**：**無**應用程式進 `main`；僅 docs——推送 `1cf2735`（12/27～12/28 日誌與優先序）至 PR #108。待辦 3～7 **仍未在 main 落地**；連續第四個「功能空窗日」（12/25～12/28 僅累積規格／排程日誌）。
- 台灣 **12/28** 08:55（UTC 12/28 00:55）新聞 Cron 理論上已觸發；待辦 5 建議一次抽查 **12/25～12/28** 四日 `finance` 新帖（Agent 仍無 Vercel Dashboard／`CRON_SECRET` 時無法代查 production）。
- **今日建議優先順序**（主線不變；**合併規格書**已拖四日，應列為第一項實際執行動作）：
  1. **合併規格書** — merge [PR #108](https://github.com/s102213039/my-siami-feed/pull/108)（含本節），關閉重複 docs PR #103／#104／#107。
  2. **手機版 RWD（項目 3）** — `NewsArchiveSidebar` 抽屜 + `StockTicker` 窄螢幕橫捲；merge spec 後第一支功能 PR。
  3. **Cron 健康（項目 5）** — 抽查 **12/25～12/28** 08:55 後新 `posts`；異常查 `CRON_SECRET` 與 `/api/cron/fetch-news` runtime log。
  4. **關鍵字新聞分類（項目 4）** — `lib/news` 規則 + Vitest，不依賴 Gemini。
  5. **AI 留言上下文（項目 6）** → **封存檢索（項目 7）**。

### 2026-12-28

- 每日進度檢視：`main` 仍為 `5a34a9d`（2026-12-23）；`main` 上 `CURSOR_SPEC.md` 仍為 2026-05-21 舊版。本日排程於分支 `cursor/development-progress-and-plan-update-1e7b` 接續 [PR #108](https://github.com/s102213039/my-siami-feed/pull/108) 追加本節。
- **昨日（12/27）實際產出**：**無**應用程式或規格書 commit（全 repo 自 12/26 `596b635` 後無新推送）。PR #108 仍 open；待辦 3～7 持續 **未在 main 落地**。可視為連續第三個「功能空窗日」（12/25～12/27 僅累積 docs／排程日誌）。
- 台灣 **12/27** 08:55（UTC 12/27 00:55）新聞 Cron 理論上已觸發；連同 12/25～12/26，待辦 5 建議一次抽查 **12/25～12/27** 三日 `finance` 新帖（Agent 仍無 Vercel Dashboard／`CRON_SECRET` 時無法代查 production）。
- **今日建議優先順序**（與 12/26 主線相同；**合併規格書**拖越久，GitHub `main` 與實際 68% 認知落差越大）：
  1. **合併規格書** — merge [PR #108](https://github.com/s102213039/my-siami-feed/pull/108)（含本節），關閉重複 docs PR #103／#104／#107。
  2. **手機版 RWD（項目 3）** — `NewsArchiveSidebar` 抽屜 + `StockTicker` 窄螢幕橫捲；體感最大、適合 merge spec 後第一支功能 PR。
  3. **Cron 健康（項目 5）** — 抽查 **12/25～12/27** 08:55 後新 `posts`；異常查 `CRON_SECRET` 與 `/api/cron/fetch-news` runtime log。
  4. **關鍵字新聞分類（項目 4）** — `lib/news` 規則 + Vitest，不依賴 Gemini。
  5. **AI 留言上下文（項目 6）** → **封存檢索（項目 7）**。

### 2026-12-27

- 每日進度檢視：`main` 仍為 `5a34a9d`；[PR #108](https://github.com/s102213039/my-siami-feed/pull/108) head 仍為 `596b635`（12/26 最後推送），**當日無排程 commit**。
- **昨日（12/26）實際產出**：docs 提交 `596b635`（`docs(spec): 同步 12/26 開發日誌與優先序`）寫入 PR #108；無 `main` 程式變更。
- 台灣 12/27 08:55 新聞 Cron 理論觸發；寫入驗證列入待辦 5（見 12/28 優先序）。
- **當日建議**（未執行、留待 12/28）：與 12/26 相同優先序；PM 可手動 merge PR #108 或授權 Agent 開 RWD PR。

### 2026-12-26

- 每日進度檢視：`main` 仍為 `5a34a9d`（2026-12-23）；`main` 上 `CURSOR_SPEC.md` 仍為 2026-05-21 舊版。本日排程於分支 `cursor/development-progress-and-plan-update-1e7b` 接續 [PR #108](https://github.com/s102213039/my-siami-feed/pull/108) 追加本節。
- **昨日（12/25）實際產出**：無應用程式 commit 進 `main`。排程自動化提交 `6c8f5ce`（`docs(spec): 同步 12/25 開發日誌與今日優先序`）並開啟 PR #108，將進度校正為約 **68%**、待辦 3～7 標為 `[todo]`、補齊 12/16～12/25 日誌與第 4 節清單。**PR #108 尚未 merge**；待辦 3～7 仍**未在 main 落地**。
- 台灣 **12/25、12/26** 每日 08:55（UTC 00:55）新聞 Cron 理論上已各觸發；待辦 5 仍待 PM 查 Vercel Cron／Supabase 當日 `finance` 新帖筆數，或授權 `GET /api/cron/fetch-news?dryRun=1` 驗證 route（Agent 無 Dashboard／`CRON_SECRET` 時無法代查 production 寫入）。
- **今日建議優先順序**（功能主線與 12/25 相同；差別在 Cron 抽查範圍涵蓋 12/25～12/26）：
  1. **合併規格書** — merge [PR #108](https://github.com/s102213039/my-siami-feed/pull/108)，關閉重複 docs PR #103／#104／#107。
  2. **手機版 RWD（項目 3）** — `NewsArchiveSidebar` 抽屜 + `StockTicker` 窄螢幕橫捲；體感最大、可獨立一小 PR。
  3. **Cron 健康（項目 5）** — 抽查 **12/25～12/26** 08:55 後是否有新 `posts`；異常查 `CRON_SECRET` 與 `/api/cron/fetch-news` runtime log。
  4. **關鍵字新聞分類（項目 4）** — `lib/news` 規則 + Vitest，不依賴 Gemini。
  5. **AI 留言上下文（項目 6）** → **封存檢索（項目 7）**。

### 2026-12-25

- 每日進度檢視：`main` 仍為 `5a34a9d`（2026-12-23）；`CURSOR_SPEC.md` 在 `main` 仍為 2026-05-21 舊版。本日排程於分支 `cursor/development-progress-and-plan-update-1e7b` 接續 PR #107 內容並更新本節。
- **昨日（12/24）實際產出**：`main` 無應用程式 commit；實質工作為規格書與優先序對齊——開啟 [PR #107](https://github.com/s102213039/my-siami-feed/pull/107)（含 12/23 PR #105／#106 摘要、進度約 68%、待辦 3～8）。待辦 3～7（RWD、分類、cron 驗證、AI 上下文、封存）**尚未在 main 落地**。
- 台灣 12/24、12/25 的 08:55 新聞 Cron 理論上已各觸發一次；待辦 5 仍待 PM 查 Vercel Cron／Supabase 當日 `finance` 新帖，或授權 `dryRun=1` 驗證 route（Agent 無 Dashboard 時無法代查寫入筆數）。
- **今日建議優先順序**（功能主線不變；假日本可先合併 docs，再開一項小 PR）：
  1. **合併規格書** — merge 含 12/25 日誌的單一 docs PR（本分支），關閉重複的 #103／#104／#107。
  2. **手機版 RWD（項目 3）** — `NewsArchiveSidebar` 抽屜 + `StockTicker` 窄螢幕橫捲；體感最大、可獨立 PR。
  3. **Cron 健康（項目 5）** — 抽查 12/24～12/25 08:55 寫入；異常查 `CRON_SECRET` 與 `/api/cron/fetch-news` runtime log。
  4. **關鍵字新聞分類（項目 4）** — `lib/news` 規則 + Vitest，不依賴 Gemini。
  5. **AI 留言上下文（項目 6）** → **封存檢索（項目 7）**。

### 2026-12-24

- 每日進度檢視：`main` 為 `5a34a9d`；`CURSOR_SPEC.md` 在 `main` 仍為舊版（2026-05-21），排程更新本文件至約 68% 進度與 12/16～24 日誌（見 PR #107）。
- `main` 無新 merge；待辦 3～7 維持 `[todo]`。
- 台灣 08:55 新聞 Cron 應已觸發；寫入驗證列入待辦 5（見 12/25 優先序）。

### 2026-12-23

- **main 有實質程式提交**（早間排程撰寫 spec 時尚未發生）：
  - [PR #105](https://github.com/s102213039/my-siami-feed/pull/105)（`8caa689`、`9d6c903`）：首頁按鈕可及名稱含 logo 文字；Playwright 改以 combobox role 選分類。
  - [PR #106](https://github.com/s102213039/my-siami-feed/pull/106)（`87e2dec`、`f1c7b66`、`bb439ee`）：防護無效日期、留言總數、不安全連結、過期非同步更新；同標題 Related X 查詢共用；補 ai-digest、gallery themes、dedupe 等測試覆蓋。
- 凌晨排程開啟 [PR #104](https://github.com/s102213039/my-siami-feed/pull/104) 追加 12/22～23 spec 草稿（當時誤寫 main 仍停 12/18）；[PR #103](https://github.com/s102213039/my-siami-feed/pull/103) 仍 open。
- 台灣 08:55 新聞 Cron 應已觸發；待辦 5 需事後驗證寫入（見 12/24 優先序）。

### 2026-12-22

- `main` 無新提交；12/18 部署內容持續上線。
- 規格同步僅累積於 [PR #103](https://github.com/s102213039/my-siami-feed/pull/103)（12/21 已追加日誌），當日無額外 PR 活動。
- 觀察日：待辦 3～7 仍全為 `[todo]`；未阻擋今日（12/23）功能開發，但拖久會讓 PM 在 GitHub 上看到的 spec 與記憶體中的 65% 進度不一致。

### 2026-12-21

- 每日進度檢視：`main` 仍停在 `5796191`（12/18）；12/19～12/20 無應用程式 commit。
- 12/20 已由排程自動化起草 [PR #103](https://github.com/s102213039/my-siami-feed/pull/103) 同步本規格書（僅 docs）；今日接續更新第 6 節與「最後更新」日期。
- **今日建議優先順序**（與 12/20 相同，因待辦 3～7 尚未在 `main` 落地；建議 merge PR #103 後直接在同一優先序開功能 PR）：
  1. **手機版 RWD（項目 3）** — `NewsArchiveSidebar` 抽屜 + `StockTicker` 窄螢幕；使用者體感最大。
  2. **Cron 健康（項目 5）** — 台灣 08:55 後查 Vercel Cron 日誌與 Supabase 當日 `posts`；無權限時用 `dryRun=1` 驗證 route。
  3. **關鍵字新聞分類（項目 4）** — 無 Gemini 成本；補 `lib/news` 單元測試。
  4. **AI 留言上下文（項目 6）** — 擴充 `commentReply` 輸入；需 production/staging 金鑰可測。
  5. **封存檢索（項目 7）** — 與頂部導覽分類一致。
- **可並行但不擋進度**：merge PR #103，讓 `main` 上的規格書不再停在 2026-05-21 版本。

### 2026-12-20

- 每日進度檢視：`main` 自 12/18 起無新 commit；12/19 無程式變更（可視為驗收／觀察日）。
- 更新本規格書進度約 65%、待辦 3～8 與 12/16～18 日誌摘要；開啟 PR #103（尚未 merge）。
- **當日建議優先順序**（可各開一小 PR，每項符合第 5 節 DoD）：
  1. 手機版 RWD（項目 3）— 使用者可見面最大。
  2. Cron dryRun／生產日誌抽查（項目 5）— 確認每日新聞管線仍活。
  3. 關鍵字新聞分類（項目 4）— 不依賴 Gemini。
  4. AI 回覆上下文（項目 6）— 需確認 `GOOGLE_GENERATIVE_AI_API_KEY` 仍有效。
  5. 封存檢索（項目 7）— 與頂部導覽資訊架構連動。

### 2026-12-19

- `main` 無新提交；線上應仍為 12/18 部署內容。
- 建議 PM／Agent 手動：打開正式站確認股價輪詢、設定抽屜、頂部導覽；必要時對 production 執行一次授權 dryRun。

### 2026-12-18

- `43b638f`：新增 `SettingsDrawer`、預設深色主題；`lib/posts/dedupeText.ts` 內文去重；行情與 `RelatedXPosts` 調整；新增 `dedupeText` 等單元測試。
- `5796191`：行情改 TWSE MIS 即時資料並輪詢；`globals.css` 與多處元件 UX 色票對齊；`NewsArchiveSidebar` 與 feed 改為頂部導覽架構；擴充 `stockQuotes`、`market-quotes` route 與對比度／行情測試。

### 2026-12-16

- 合併多支 PR 至 `main`：SSR 快取與 bundle 效能、AI 趨勢 seed、X AI digest、無障礙 landmarks／對比、站點 audit 打磨、Web Audio 朗讀與播放清單。

### 2026-12-15

- 新增「即時 X」分頁，與今日新聞共用同一套深色導覽。貼文依 `created_at` 或 `hot_score`（沒有分數時用互動數）排序，可展開 `kind = reply` 的留言，並顯示 `fetched_at` 的最大值。
- 新增可重複執行的 `supabase/migrations/20261215_x_posts.sql`。anon 與 authenticated 只能 select，寫入權限只給 service_role，並加入 `supabase_realtime`。
- 新增 `scripts/x-posts-sample.sql`，僅供手動本機測試。
- 新增 9 篇 AI 趨勢文章 SQL。選擇 AI 趨勢分類時，主畫面不限今天，並把 `content` 當 Markdown 渲染。
- 不呼叫 xAI 或 X 官方 API，也不改 Vercel 設定。
- 新增 `scripts/ingest-x-posts.mjs` 與 7 天清除函式。即時 X 可依主題、時間、關鍵字篩選，並以 20 則為一頁往下載入；Realtime 會把符合篩選的新貼文併入列表。
- 熱門話題側欄、每小時長條圖、鍵盤操作、骨架畫面、本機追蹤作者、貼文內連結預覽與 Markdown 匯出。設計說明在 `docs/X-FEED.md`。
- 關鍵字分類（模型發佈、開發工具、研究、產業新聞、中文圈）只在前端篩選。今日精選取過去 24 小時 hot_score 前 10。作者排行在 `/authors`，只讀。

### 2026-05-20

- 建立 `CURSOR_SPEC.md` 作為後續 PM 與 Cursor Agent 溝通規格文件。
- 更新第 4 點任務看板規則：每次任務都必須檢查 Bug 修復清單與待開發功能清單，並在完成後更新狀態與開發日誌。
- 填入目前技術棧：
  - Next.js 16 App Router
  - React 19
  - TypeScript
  - Tailwind CSS 4
  - Supabase Database / Realtime
  - Vercel deployment
  - Google Gemini API via `@ai-sdk/google`
- 明確記錄 AI provider 規則：
  - 只允許 Google Gemini API。
  - 不使用 Vercel AI Gateway。
  - 不使用 OpenAI。
- 記錄下一階段重點：
  - 修復留言數初始顯示錯誤。
  - 建立台股重大新聞每日 08:55 自動抓取流程。
  - 建立即時股價展示功能。
- 修復展開討論筆數初始顯示錯誤：
  - 首頁載入時一次讀取 `comments.post_id` 並彙總各文章留言數。
  - 未展開文章收到 Realtime 新留言時只更新留言數，避免把單筆新留言誤當成完整留言列表。
  - 已驗證 `npm run lint`、`npm run build`，本地頁面可直接顯示 `展開討論 (5)`。

### 2026-05-21

- 實作台股重大新聞自動抓取在本 repo 可安全完成的部分：
  - 新增 `lib/news/taiwanStockNews.ts`，從免費 RSS 來源收集台股相關新聞候選。
  - 新增 `/api/cron/taiwan-stock-news`，支援 `dryRun=1` 測試且不寫入資料。
  - 新增 `vercel.json` Cron 設定，每天台灣時間 08:55 觸發。
  - 寫入共用 `posts` / `categories` 模型，分類使用既有 `finance`，以 `source_url` / `title` 避免和 Hermes 或其他流程重複。
  - 因 repo 內沒有 Hermes agent cron job 相關程式或設定，Hermes 外部整合細節暫列 blocker。
  - 因 production Cron endpoint 需 `CRON_SECRET` 保護，待 PM 確認或設定 Vercel 環境變數後才能標記完成。
  - 已驗證 `npm run lint`、`npm run build`、本機 dry run 回傳 `candidates: 15` 且 `usedAi: false`。
- 補上 Hermes agent cron job 相容整合點：
  - PM 已在 Vercel 設定 `CRON_SECRET`。
  - 新增 `/api/cron/fetch-news`，讓 Hermes 可呼叫同一套新聞整合流程。
  - 已驗證 `npm run lint`、`npm run build`，本機 `/api/cron/fetch-news?dryRun=1` 回傳 `candidates: 15` 且 `usedAi: false`。
  - Hermes 提供的是建議路徑，不是實際 `scripts/stock_news_scraper.py` 檔案；若要修改 Hermes Python 腳本本身，仍需取得實際檔案或 repo。
- 依 PM 修正，改為移植 Hermes 既有 cron job 行為本身：
  - 找到 `/Users/yanli/stock_news_bot.py`，其實際行為是 Google News `finance` RSS Top 10 + Telegram 通知。
  - 將 `finance` RSS Top 10 併入 `lib/news/taiwanStockNews.ts`，並優先納入每日網站 feed 寫入候選。
  - 已驗證 `npm run lint`、`npm run build`、本機 `/api/cron/fetch-news?dryRun=1` 回傳 `hermesLegacyCandidates: 10`。
  - PM 確認 Telegram 通知仍交由 Hermes agent 處理，`my-siami-feed` 只負責網站 feed；因此移除本站 Telegram 發送邏輯與相關環境變數需求。
- 完成即時股價展示：
  - 新增 `lib/market/stockQuotes.ts` 與 `/api/market-quotes`，以免費 Yahoo Finance chart endpoint 讀取五檔股價。
  - 新增首頁 `StockTicker` 區塊，位置在網站名稱下方、搜尋區上方，顯示價格、漲跌、漲跌幅、更新時間與盤中/收盤狀態。
  - 初始標的為 `2330.TW`、`2603.TW`、`2615.TW`、`00403A.TW`、`0050.TW`。
  - 已驗證本機 `/api/market-quotes` 成功回傳五檔資料，瀏覽器確認 UI 位置正確，`npm run lint` 與 `npm run build` 通過。
- 依 PM 回饋調整即時股價展示：
  - 五檔股價卡片改為同一列五欄顯示，不再在桌面寬度下換成兩行。
  - 縮小卡片間距、內距與價格字級，避免第五檔股票被裁切。
  - 已驗證本地瀏覽器畫面、`npm run lint` 與 `npm run build` 通過。
- 依 PM 回饋微調股價卡片：
  - 移除卡片下方更新時間。
  - ETF（`0050`、`00403A`）主標題改顯示不含 `.TW` 的代號；名稱下方仍保留完整代號列。

### 2026-05-19 至 2026-05-20 既有進度摘要

- 完成 Vercel production 部署。
- 完成黑色主題、白字與橘色重點 UI。
- 完成 Supabase `posts` / `categories` feed。
- 完成留言功能與 `comments` migration。
- 修復既有 `comments.content NOT NULL` 導致留言失敗的問題。
- 完成 Gemini API key 設定後的 production redeploy。
- 驗證 Gemini API 生效：不再回傳「尚未啟用 AI」fallback。
- 建立專案專屬 git sync workflow，要求每次修改前確認本地與 GitHub 遠端一致。

