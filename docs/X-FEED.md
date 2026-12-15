# 即時 X 設計與資料流

即時 X 是 Siami Feed 的一個分頁。網站只讀 Supabase 的 `public.x_posts`。這個 repo 不呼叫 X API、xAI API，也不付費抓資料。

## 資料從哪裡來

外部排程每 30 分鐘左右產出一份 JSON，交給 `scripts/ingest-x-posts.mjs`。JSON 可以是貼文陣列，也可以是 X API v2 形狀的物件：`data` 裡是貼文，`includes.users` 裡是作者。

腳本用 `SUPABASE_URL` 與 `SUPABASE_SERVICE_ROLE_KEY` 對 `POST /rest/v1/x_posts` 做 upsert，標頭是 `Prefer: resolution=merge-duplicates`。這兩把金鑰沒有 `NEXT_PUBLIC_` 前綴，不會進瀏覽器。

對應規則在 `lib/x/mapXPost.mjs`：

- 有 `note_tweet.text` 就用它當內文，否則用 `text`。
- `in_reply_to_user_id`、`referenced_tweets` 的 `replied_to`，或 `conversation_id` 不同於自己的 id，都視為回覆。
- 回覆的 `kind` 是 `reply`，`parent_id` 用 `conversation_id`。
- 作者名稱、帳號、頭像從 `includes.users` 用 `author_id` 對上。
- `public_metrics` 對到喜歡、轉貼、回覆、引用、瀏覽。
- `--topic` 寫進 `topic`，例如 `ai-latest`、`ai-trending`。

`hot_score` 在寫入時算好，公式在 `lib/x/hotScore.mjs`：喜歡 1、轉貼 3、回覆 2、引用 2、瀏覽 0.01，再以 12 小時半衰期衰減。頁面排序用已經存好的分數；分數是空的才退回同一組互動權重。

超過 7 天的列由 `public.purge_old_x_posts` 刪除。`scripts/purge-x-posts.mjs` 用同一把 service role 呼叫這支 RPC。比較的是 `created_at`，沒有則用 `fetched_at`。anon 與 authenticated 不能執行它。

測試資料在 `scripts/x-posts-fixtures/generate.mjs`。整合測試會在本機開一個 HTTP server 假裝 Supabase REST，不連正式資料庫。

## 資料表

`supabase/migrations/20261215_x_posts.sql` 建立 `public.x_posts`。主鍵是貼文 id。anon 與 authenticated 只能 select。寫入只給 service role。資料表加入 `supabase_realtime`，並用 `replica identity full`，讓更新事件帶完整欄位。

清除函式在 `supabase/migrations/20261215_x_posts_purge.sql`。兩個 SQL 都要手動套用。

## 頁面怎麼讀

`components/LiveXFeed.tsx` 用瀏覽器裡的 anon client 讀 `kind = post`。

篩選與分頁：

- 主題：`ai-latest`、`ai-trending` 或全部。
- 時間：24 小時、7 天或全部，比的是 `created_at`。
- 關鍵字：對內文、作者名稱、帳號做 ilike。
- 排序：「AI 最新」用 `created_at`，「AI 熱門」用 `hot_score`。
- 每次向後端要 21 列，畫面上留 20 列。多出來的一列表示還有下一頁。捲到底或按「載入更多」會用下一組 `range`。

「只看我追蹤的作者」把帳號存在瀏覽器的 `localStorage`（鍵名 `siami-x-followed-authors`）。開啟時，查詢加上 `author_username in (...)`。清單是空的就不打查詢，只顯示尚未追蹤的說明。追蹤按鈕寫在貼文卡片上，不會送到伺服器。

Realtime 訂閱 `public.x_posts`。新的或更新的貼文若符合目前篩選，就併入已載入的列表；不再符合就拿掉。已展開貼文的留言會就地更新。新貼文數量寫進 `aria-live="polite"`。不完整的事件（沒有 id 或 text）略過，避免把卡片抹掉。

## 畫面上的衍生資料

這些都只使用已經載入的貼文，不再打別的服務。

- 熱門話題：`lib/x/topics.mjs` 從內文抽出 hashtag、`@` 提及、至少三個字母的英文詞，以及 2 到 6 字的中文片段。較長的中文只取前幾組二字詞。同一則貼文裡的同一個詞只算一次。分數是出現次數加上這些貼文的 `hot_score` 合計。點話題會把該詞放進關鍵字篩選。
- 每小時貼文量：已載入貼文依 `created_at` 放進最近 12 個小時，時區是台北。用 SVG 長條圖畫出來。只代表目前載入的貼文，不是全表統計。
- 圖片與連結預覽：`lib/x/preview.mjs` 從內文和 `url` 取出 http(s) 網址。結尾是 png、jpg、gif、webp 的當成圖片，其餘當成連結。不抓遠端網頁，也不讀 Open Graph。
- 匯出 Markdown：`lib/x/exportFeed.mjs` 把目前已載入、且符合篩選的貼文組成一份 Markdown 並下載。若還有下一頁，檔案只含已載入的部分。

## 分類、精選與作者榜

分類在瀏覽器完成，不寫回資料庫。`lib/x/classify.mjs` 依關鍵字把貼文分成模型發佈、開發工具、研究、產業新聞、中文圈，對不上的是其他。即時 X 的分類按鈕只過濾已經載入的貼文。

今日精選另查過去 24 小時、`hot_score` 最高的貼文，再用 `selectDailyHighlights` 留下最多 10 則 `kind = post`。這次查詢只用 anon select。

作者排行在 `/authors`。`rankAuthors` 把相同帳號的貼文數、熱度與喜歡加總。頁面最多讀 500 則貼文，只讀。

## 鍵盤與載入狀態

貼文區可以取得焦點。`j` 或向下鍵選下一則，`k` 或向上鍵選上一則，Enter 展開或收合，`/` 把焦點放進搜尋框。焦點在輸入框、選單或按鈕上時，這些鍵保持原有行為。

第一次載入時，列表位置顯示三張骨架卡片，區塊標成 `aria-busy`。

## 不在這個資料流裡的事

- 不在網站或腳本裡呼叫 X API 或 xAI API。
- 不改 `main`，也不改 Vercel 設定。
- 範例假資料 `scripts/x-posts-sample.sql` 只供本機手動測試。
