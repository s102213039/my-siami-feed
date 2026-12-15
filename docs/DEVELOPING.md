# 本機開發

```bash
npm install
npm run dev
```

開發伺服器起來之後打開終端機印出的本機網址。首頁每次請求都會重渲染，因為 CSP nonce 不能在建置時寫死。

建置與正式啟動：

```bash
npm run build
npm start
```

`npm run build` 需要下面兩個公開變數有值，否則頁面在產生 HTML 時會失敗。值放在指令環境或本機未提交的 env 檔，不要寫進 git。

## 環境變數

只列名稱。不要把金鑰、權杖或連線字串提交到 repo。

| 名稱 | 用途 |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | 瀏覽器與伺服器連 Supabase 的位址 |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 公開的 anon key。健康檢查用它問 Supabase，不會放進回應 |
| `SUPABASE_SERVICE_ROLE_KEY` | 伺服器寫入留言與 cron。沒設時退回 anon key |
| `CRON_SECRET` | 正式環境呼叫新聞 cron 的密鑰。本機沒設時可手動呼叫 |
| `NEXT_PUBLIC_SITE_URL` | sitemap 與 metadata 的站台位址。沒設就略過 |
| `GOOGLE_GENERATIVE_AI_API_KEY` | 留言回覆與新聞摘要的模型金鑰。沒設就不會打模型 |
| `GEMINI_MODEL` | 模型名稱。沒設時用程式裡的預設 |
| `NEWS_DIGEST_USE_AI` | 設為 `true` 且有模型金鑰時，cron 才用模型整理新聞 |
| `APP_BUILD_TIME` | 建置當下由 `next.config.ts` 寫入，給 `/api/health` 看。不必自己設 |

## 測試

```bash
npm test
npm run lint
npm run typecheck
npm run test:e2e
```

`npm test` 是 Vitest，含覆蓋率，門檻是語句、分支、函式、行都要 90% 以上。測試不打網路，也不連正式資料庫。

`npm run test:e2e` 用 Playwright 開開發伺服器，mock Supabase 與 API。其中一項會聽 console，確認首頁和 realtime 沒有 Content-Security-Policy 錯誤。

`npm run build` 在缺公開 Supabase 變數時，用指令環境帶假值即可。不要把假值寫進檔案。
