# Siami Feed

即時資訊推送與 AI 對話牆。這個專案使用 Next.js App Router 與 Supabase，從 `posts` 讀取內容並透過 Supabase Realtime 在新增貼文時更新畫面。

## 功能

- 顯示最新貼文列表
- 顯示分類名稱、分類顏色、內容類型、建立日期與來源連結
- 從 Supabase `posts` 讀取資料，並關聯 `categories`
- 監聽 `posts` 的新增事件並即時刷新
- 可搜尋新聞、依分類篩選、展開文章內容
- 可在文章下方留言，系統會根據文章與留言產生 Siami AI 回覆
- 可由 Vercel Cron 每天台灣時間 08:55 抓取台股相關 RSS 新聞並寫入 feed
- 提供 `/api/cron/fetch-news` 相容端點，方便 Hermes agent cron job 呼叫同一套新聞整合流程
- `/sound-lab` 用瀏覽器即時合成音效，可彈鍵盤、接 MIDI、打 16 步鼓並用網址分享節奏、看波形與頻譜、左右定位，並把聽到的聲音存成 WAV。文章可「聽新聞」或連播，朗讀時會壓低環境音。不使用外部音檔或付費語音

## 資料庫

留言功能需要 `comments` 表。若 Supabase 尚未套用，請執行：

```bash
supabase db push
```

或在 Supabase SQL Editor 套用 `supabase/migrations/20260519160000_add_comments.sql`。

## 環境變數

本機需提供：

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY= # 選填；提供後 API 可在 RLS 較嚴格時寫入留言
GOOGLE_GENERATIVE_AI_API_KEY= # 選填；只使用 Google Gemini API，不使用 Vercel AI Gateway
GEMINI_MODEL=gemini-2.5-flash # 選填；請使用 Google AI Studio 顯示在 Free tier 可用的模型
NEWS_DIGEST_USE_AI=false # 選填；設為 true 才會讓每日新聞抓取使用 Gemini 整理
CRON_SECRET= # production 必填；用來保護每日新聞抓取端點
```

不要提交 `.env*` 檔案或任何憑證。

## 開發

```bash
npm install
npm run dev
```

打開 [http://localhost:3000](http://localhost:3000) 查看網站。

## 即時 X 資料來源

「即時 X」分頁只讀 Supabase 的 `public.x_posts`。這個 repo 不呼叫 X API、xAI API，也不付費抓資料。貼文由外部排程每 30 分鐘左右寫入；網站負責顯示、篩選與即時更新。

先在 Supabase SQL Editor 套用：

1. `supabase/migrations/20261215_x_posts.sql`
2. `supabase/migrations/20261215_x_posts_purge.sql`
3. 文章若要一起上：`supabase/seed/20261215_ai_trends_articles.sql`

匯入腳本從檔案或 stdin 讀 JSON。可以是貼文陣列，也可以是 X API v2 那種含 `data` 與 `includes.users` 的物件。長文使用 `note_tweet.text`。回覆會寫成 `kind = reply`，`parent_id` 用 `conversation_id`。`hot_score` 是互動加權再依 12 小時半衰期衰減。

```bash
export SUPABASE_URL="https://<project>.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="<service-role-key>"

node scripts/ingest-x-posts.mjs --topic ai-latest --file ./posts.json
# 或：node scripts/ingest-x-posts.mjs --topic ai-trending < ./posts.json

node scripts/purge-x-posts.mjs
```

`SUPABASE_URL` 與網站用的 `NEXT_PUBLIC_SUPABASE_URL` 是同一個專案網址，但匯入與清除只讀這兩個沒有 `NEXT_PUBLIC_` 前綴的變數，並且必須用 service role。不要把這兩把金鑰提交進 repo。

`scripts/x-posts-sample.sql` 是假資料，只供本機手動測試。清除腳本會呼叫 `purge_old_x_posts`，刪掉 `created_at`（沒有則看 `fetched_at`）早於 7 天的列。

頁面上的「AI 最新 / AI 熱門」是排序。主題篩選對應匯入時的 `--topic`，例如 `ai-latest` 與 `ai-trending`。另外可以選 24 小時或 7 天，以及搜尋內文與作者。列表每次 20 則，捲到底或按「載入更多」會接下一頁。資料表有新寫入時，符合目前篩選的貼文會直接併入列表。

設計與資料流見 [docs/X-FEED.md](docs/X-FEED.md)。

## 驗證

```bash
npm test
npm run lint
npm run build
npm run test:e2e
```

`npm test` 會檢查 `lib/` 與 API route 的覆蓋率。`test:e2e` 用 Playwright，請求都在瀏覽器裡被 mock，不會打到正式 Supabase。

## 部署

建議部署到 Vercel，並在 Vercel Project Environment Variables 設定 Supabase 相關變數。

新聞 Cron 已移植 Hermes 原本的 Google News `finance` RSS 來源：每天會抓 Top 10 金融/股市新聞並寫入網站 feed。Telegram 通知仍交由 Hermes agent 原本流程處理，本站不需要設定 Telegram token。

若 Hermes agent 要手動觸發同一套新聞整合流程，請讓它呼叫：

```bash
GET https://my-siami-feed.vercel.app/api/cron/fetch-news
Authorization: Bearer <CRON_SECRET>
```
