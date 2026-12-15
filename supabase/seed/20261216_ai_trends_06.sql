-- AI 趨勢文章（20261216 系列第 6 批，共 9 篇）。請手動套用，應用程式不會自動執行這個檔案。
-- 分類：AI 趨勢 ffab903a-8dff-4b02-b64e-b32e2938f09a
-- 若套用日的台北日期晚於 created_at，請到分類選「AI 趨勢」，該分類不限今天。
-- 內容與數字均取自已閱讀之 GitHub 官方儲存庫文件、發布說明與提交紀錄原文，不補造未見數據。
begin;

insert into public.posts (
  category_id,
  type,
  title,
  summary,
  content,
  source_url,
  created_at
) values (
  'ffab903a-8dff-4b02-b64e-b32e2938f09a',
  'news',
  'Vercel AI SDK ai@7.1.5 深化串流容錯與代理編排：統一百家模型存取並整合編碼代理技能',
  '累積 28,569 顆星標的 TypeScript 開發工具庫 Vercel AI SDK 推進至 ai@7.1.5，強化首字輸出前串流異常重試機制，並以 ToolLoopAgent、Output.object 與 MockLanguageModelV4 貫穿多模態全端開發。',
  '## 擺脫供應商介面鎖定：從文字串流延伸至影音與測試模擬

[Vercel 維護的免費開源 TypeScript 開發工具庫 AI SDK](https://github.com/vercel/ai)（GitHub 已累計 28,569 顆星標與 5,924 次分支，環境要求 Node.js 22 以上）旨在為 Node.js 腳本、後端 API、多步驟代理與全端網頁提供一致且具備完整型別安全的開發層。開發者預設透過 `Vercel AI Gateway` 僅以單一金鑰（`AI_GATEWAY_API_KEY` 或於 Vercel 平台自動完成 OIDC 驗證），就能直接以字串切換存取超過百款模型——例如官方文件示範的 `anthropic/claude-opus-5.5`、`openai/gpt-6-astra` 或 `google/gemini-3.8-flash`——亦可依需求改裝 `@ai-sdk/openai`、`@ai-sdk/anthropic` 或 `@ai-sdk/google` 直連。

在應用功能廣度上，核心套件 `ai` 不只包辦透過標準非同步可迭代物件消費的 `textStream` 與 `fullStream`，更將嵌入向量（`embed`/`embedMany`）、重排序（`rerank`）、影像生成（`generateImage`）、語音合成（`generateSpeech`）、語音轉錄（`transcribe` 與串流版 `streamTranscription`）、實驗性影片生成（`experimental_generateVideo`）與即時音訊會話統一進同一套介面，徹底免除為不同模態分別引入各家零散 SDK 的麻煩。

## ToolLoopAgent 與型別安全結構化輸出：讓多步驟迴圈可預測、可測試

針對現代代理開發核心的結構化資料與工具調用，AI SDK 提供兩項關鍵抽象：其一是透過 `Output.object()` 直接配合 `Zod`、`Valibot` 或標準 JSON Schema 驗證模型吐出的複雜巢狀物件（例如完整食譜步驟陣列），確保下游程式邏輯取得強型別回傳值；其二是以 `tool()` 定義帶描述與驗證結構的工具，並交給 `ToolLoopAgent`（或 `generateText`、`streamText`）自動包辦多回合工具執行迴圈與訊息狀態流轉。

在跨介面呈現與品管上，開發團隊可在後端路由透過 `createAgentUIStreamResponse` 把 `ToolLoopAgent` 直接接上 React、Next.js、Svelte、Vue、Angular 或終端介面 `@ai-sdk/tui`（如用戶端 `useChat` 鉤子），並於測試流程呼叫 `ai/test` 內的 `MockLanguageModelV4` 完全零網路請求驗證工具邏輯；套件同時內建 MCP 用戶端、OpenTelemetry 追蹤、中介軟體、批次與檔案 API、本機除錯 `DevTools`，並鼓勵開發者以 `npx skills add vercel/ai` 為 Claude Code、Codex 或 Cursor 等編碼助手載入專用開發技能。

## ai@7.1.5 關鍵修補：涵蓋「交出串流後、吐字前」的瞬斷重試預算

檢視 2026 年 12 月 12 日同步維護三條版本線（`ai@7.1.5` 主線與 `ai@6.0.347`、`ai@5.0.299` 的閘道相依更新）的發布紀錄，團隊特別修補了一項線上高併發串流系統極易忽視的邊緣故障。過去許多模型供應商會在吐出第一個輸出詞元之前就把回應串流交給呼叫端，若在 `response.in_progress` 之後才送來暫時性異常事件（例如 OpenAI 的 `server_is_overloaded`），舊版 `streamText` 往往直接結算並表面上回傳空結果。

自 `ai@7.1.5` 起，只要當次失敗嘗試尚未產出任何實質輸出、該錯誤屬於可重試類型且仍在 `maxRetries` 預算額度內，`streamText` 就會自動重新發起請求；而且開頭連線失敗與「吐字前串流錯誤」共用同一份 `maxRetries` 次數上限與退避排程，確保單次模型呼叫至多發出 `maxRetries + 1` 次請求，在維持總體延遲可控下明顯拉高多模態代理的線上海報穩定度。

## 參考來源

- GitHub 官方儲存庫與版本發布說明：[vercel/ai](https://github.com/vercel/ai)',
  'https://github.com/vercel/ai',
  timestamptz '2026-12-15 19:03:00+08'
);

insert into public.posts (
  category_id,
  type,
  title,
  summary,
  content,
  source_url,
  created_at
) values (
  'ffab903a-8dff-4b02-b64e-b32e2938f09a',
  'news',
  'Rust 打造 AI 搜尋底座 Chroma 持續演進至 1.6.0：鞏固分片重建與本機 HNSW 完整性檢查',
  '累積近三萬星標的開源 AI 檢索基礎設施 Chroma 主體轉向 Rust 實作，主線近期跨入 1.6.0 並精簡 BYOC 與實驗端點，同步導入寫前 HNSW 校驗、日誌壓縮背壓修正與自動化混沌故障測試。',
  '## 僅憑四個核心函式入門，背後已重鑄為 Rust 高效檢索引擎

[主打開源 AI 搜尋與資料基礎設施的 Chroma](https://github.com/chroma-core/chroma)（GitHub 已累積 29,883 顆星標與 2,669 次分支，採 Apache-2.0 授權，主體開發語言已由早年純 Python 轉向高比重的 `Rust`）依然把「極低開發摩擦力」奉為最高準則。開發者無論透過 Python 的 `pip install chromadb` 或 JavaScript 的 `npm install chromadb`，僅需掌握建立用戶端（`Client()`）、建立集合（`create_collection`）、寫入資料（`add`）與查詢（`query`）四項核心 API，就能在同一套介面完成自動分詞、向量嵌入、建立索引，並於查詢時搭配 `where` 中繼資料條件或 `where_document` 文件字串過濾。

除了本機記憶體原型與 `chroma run --path` 單機伺服器模式之外，專案亦提供全託管的無伺服器服務 `Chroma Cloud`——支援向量、混合式與全文檢索，並以每名新用戶 5 美元免費額度讓團隊在數十秒內開通線上索引；而隨著 2026 年主線快速推進，Chroma 也把早期與雲端架構逐步收斂為更聚焦的核心製品。

## 分片集合重建、依賴群組查詢與 Tilt 故障注入硬化叢集

從專案官方發布紀錄（2026 年 5 月釋出的正式標籤 `1.5.9` 與同年 10 月 22 日建置發行的預覽快照 `1.5.10.dev326`）觀察，Chroma 過去一年著重打磨分散式叢集的擴展性與極端條件下的自我驗證能力。在 `1.5.9` 版本中，開發團隊替已分片（sharded）的集合正式開放索引重建功能、補齊配合分片運作的 `Group by` 查詢支援，並將 `tenant` 與 `database` 識別欄位反正規化進 `collection_compaction_cursors` 資料表及補入變更流，大幅簡化跨節點追蹤資料壓縮進度的狀態一致性管理。

更值得一提的是工程團隊對可靠性工程的投資：`1.5.9` 納入基於 Tilt 的故障注入命令列工具（`Tilt fault injection CLI`），能在內部叢集測試期間主動模擬節點異常並除錯 `test_add.py` 逾時問題；同時在拓撲資料庫上明確阻擋不安全操作並統一建置服務容器映像，讓分散式部署更可預期。

## 主線邁入 1.6.0：聚焦本機 HNSW 寫入校驗，同步卸載試驗性端點

進一步檢視持續更新至 2026 年 12 月 11 日的 `main` 分支最新提交，專案已納入 `[RELEASE] 1.6.0` 釋出準備並落實多項關鍵穩定性修復。針對單機持久化場景，工程團隊新增本機 `HNSW` 索引與 `SQLite` 水位線的無副作用檢查指令（#7768），同時修改寫入邏輯，只要偵測到既有的持久化 `HNSW` 設定無效就會直接拒絕追加寫入（#7770），從源頭防止無聲損壞。在分散式日誌端，團隊也解決了集合在日誌主機之間遷移後舊主機殘留過時壓縮游標的缺陷，並重新驗證壓縮背壓機制（#7905、#7914）。

與此同時，Chroma 對雲端與實驗邊界做出清晰瘦身：先於文件移除已退役的自備雲端部署選項 `BYOC`（#7945）、停用 `/api/v2/collections/{crn}` 路由（#8032），並依既定下線規劃從 `foundation-api` 正式卸載試驗性的 MCP 路由器（#8031），反映專案在穩定邁入 `1.6` 時代後對主線介面精準收斂的決心。

## 參考來源

- GitHub 官方儲存庫、發布紀錄與主線提交：[chroma-core/chroma](https://github.com/chroma-core/chroma)',
  'https://github.com/chroma-core/chroma',
  timestamptz '2026-12-15 19:08:00+08'
);

insert into public.posts (
  category_id,
  type,
  title,
  summary,
  content,
  source_url,
  created_at
) values (
  'ffab903a-8dff-4b02-b64e-b32e2938f09a',
  'news',
  'Weaviate 釋出 v1.41.3 向量庫更新：百萬租戶重建卡頓降至 58 微秒，強化引用聚合與多租戶隔離',
  '以 Go 語言打造的雲原生向量資料庫 Weaviate 推進至 v1.41.3，帶來最高 70% 關聯條件聚合加速與 Namespace 控制平面隔離，並導入百萬租戶重新索引與保留特殊網段封鎖。',
  '## 物件與向量共儲的 Go 雲原生底座：一站整合混合搜尋與 RAG

[以 Go 語言打造並廣泛用於企業檢索增強生成系統的開源向量資料庫 Weaviate](https://github.com/weaviate/weaviate)（GitHub 已累計 16,999 顆星標與 1,455 次分支）核心設計理念在於「同時儲存原始物件與向量表徵」，讓開發者能透過單一查詢呼叫把向量語意相似度、傳統 BM25 關鍵字檢索、影像搜尋與複雜結構化條件過濾結合起來，甚至內建生成式搜尋（RAG）與重排序模組而不必外掛額外管線。

資料庫透過 `REST`、`gRPC` 與 `GraphQL` 三種標準介面提供服務，並官方維護 Python、TypeScript/JavaScript、Java、Go 與 C#/.NET 用戶端及給定編碼代理使用的 `Weaviate Agent Skills`。在本地開發與向量化彈性上，開發者既可匯入事前算好的自訂向量，亦可直接在匯入時由整合供應商（OpenAI、Cohere、Hugging Face、Google 或透過 Docker 啟動輕量本機嵌入模組 `text2vec-model2vec` 搭配 `minishlab-potion-base-32M`）自動產生向量，配合集合層級物件存留時間（Object TTL）、向量壓縮量化與多節點複寫正式上線。

## v1.41 家族與 v1.39.18 連續出擊：引用過濾聚合作業飆快七成

觀察 2026 年 12 月 9 日至 10 日緊密推出的三條維護線更新——`v1.41.3`、`v1.40.12` 與 `v1.39.18`——團隊在高併發穩定度與極端規模運作上交出極具體的量化突破。針對長期痛點之一「在百萬級多租戶叢集執行大規模重新索引（reindex）期間導致租戶與結構異動停頓」，工程師將單次卡頓時間從原本的 **8.7 秒一口氣壓低至 58 微秒（於百萬租戶基準下）**，同時修復在重建過濾索引當下的排序與聚合結果偏差。

此外，`v1.41.3` 與 `v1.40.12` 雙雙修補跨物件引用（references）上的條件過濾聚合路徑，將執行效率一口氣提升最高 **70%**；在權限與節點維運面上，`RBAC` 角色存取控制正式正確匹配帶 `"group:"` 前綴的群組設定，別名切換則強制要求具備目標別名既有對象的 `update_aliases` 權限，節點關停日誌亦新增階段耗時與心跳紀錄，協助維運人員精確診斷平滑退場進度。

## Namespaces 三副本控制隔離、負載過載保護與內網位址封鎖

檢視作為主線基石的 `v1.41.0`（2026 年 11 月 23 日發布）更可見到面向多團隊共用叢集的重大架構新增：**Namespaces（採 RF=3 與暫停機制）**。該功能在共享叢集內部建立明確的控制平面與資料隔離邊界：當某個命名空間處於非啟用或暫停狀態時，系統透過 `DB.UnloadShard` 等介面管理本地分片卸載，明確拒絕任何集合屬性與索引結構變更、並於物件端點統一回傳 `422` 而非伺服器錯誤 `500`，同時允許營運商自訂暫停提示文字。

這批年底更新也同步補強邊界防護與過載治理：`v1.40.12` 與先前修補強化了模組基礎網址（base URL）檢核，明確拒絕連向 `CGNAT` 與其他保留特殊網段，藉以防範向內網或保留位址的非預期請求；REST 搜尋路徑改將呼叫端向量化失敗精確回報為 `422`，遇到系統過載則明確以 `429` 主動卸載流量（load shedding）；而在擴展生態上，`v1.39.18` 亦正式納入新的 `DigitalOcean` 重排序模組整合，持續擴大生產環境的適配範圍。

## 參考來源

- GitHub 官方儲存庫與版本發布說明：[weaviate/weaviate](https://github.com/weaviate/weaviate)',
  'https://github.com/weaviate/weaviate',
  timestamptz '2026-12-15 19:13:00+08'
);
insert into public.posts (
  category_id,
  type,
  title,
  summary,
  content,
  source_url,
  created_at
) values (
  'ffab903a-8dff-4b02-b64e-b32e2938f09a',
  'news',
  '向量資料庫 Milvus 推進 v3.0.7 與 Go SDK v3.0.1：導入 FMINDEX 正則加速與列級權限控制',
  '累積逾 4.68 萬星標的開源向量庫 Milvus 推出 v3.0.7 與 Go SDK v3.0.1，新增 REST v2 Base64 編碼、Linux x86-64 預設 SVS 索引、資源感知排程與完整列級安全（RLS）介面。',
  '## 存算分離微服務與單檔 Milvus Lite：兼顧原型與百億級叢集

[由 Zilliz 擔任主要貢獻者並託管於 LF AI & Data 基金會的開源向量資料庫 Milvus](https://github.com/milvus-io/milvus)（GitHub 已累積 46,878 顆星標與 4,375 次分支，以 `Go` 與 `C++` 打造，採 Apache-2.0 授權）長期以「計算與儲存分離」及 Kubernetes 原生無狀態微服務著稱：讀取重負載可獨立擴展 QueryNode、寫入重負載則橫向增配 DataNode，並藉多副本實作高可用性。

針對不同落地階段，開發者可先以 `pip install -U pymilvus` 搭配 Python `MilvusClient` 在三種形態無縫切換：只需加裝 `pymilvus[milvus-lite]` 即能以單一本機檔案（如 `milvus_demo.db`）啟動輕量 `Milvus Lite`，或進一步銜接 Docker Standalone 單機與全分散式叢集；底層核心搜尋引擎則與系統控制層解耦，原生涵蓋 `HNSW`、`IVF`、`FLAT`、`SCANN`、`DiskANN` 與量化變體、`mmap`，以至對接 NVIDIA `CAGRA` GPU 加速索引。

## v3.0.7 效能與排程升級：FMINDEX 正則過濾與崩潰秒級接管

2026 年 11 月 30 日發布的 `Milvus v3.0.7`（同步搭配 Python `3.0.4`、Node.js `3.0.11`、Java `3.0.13` 與 Go `3.0.1` 用戶端，同時另於 12 月 9 日維持 `v2.6.28` 分支更新）帶來多項生產環境關鍵強化。檢索面上，新版針對 `VARCHAR` 字串欄位導入基於 `FMINDEX` 的正則表達式過濾加速——先由索引篩出候選列再交由 RE2 驗證——並在 Linux x86-64 建置中預設啟用可擴展向量搜尋 `SVS` 與內建執行期函式庫；同時新增 REST v2 透過請求標頭選用 `Base64` 回傳浮點向量，並開放外部資料表讀取與展開 Arrow `Struct` 及 `List<Struct>` 動態子欄位。

在內部執行調度與高可用性方面，DataNode 不再僅按固定純量插槽派工，改以預估 CPU 與記憶體用量進行資源感知排程，避免剩餘記憶體的工作節點閒置；預設啟用第三版匯入（Import V3）、管線化索引建置、物件儲存預設併發讀取，並在監督器偵測 `StreamingNode` 異常退出時立即清除會期而不必苦等 `etcd` 租約過期，同步提供切換訊息佇列後的唯讀舊 WAL 追趕讀取器。

## Go SDK v3.0.1 落地：完整列級安全（RLS）、巢狀陣列元素空值與部分更新

緊扣 3.0 核心能力的 Go SDK `client/v3.0.1`（於 2026 年 11 月 23 日釋出，升級至 Go 1.25.0 與修補 `CVE-2026-84304` 的 gRPC `v1.84.0`，並註明不保證向下相容 2.6 伺服器）進一步補齊企業多租戶與複雜資料建模介面。其焦點包含推出完整的「列級安全（Row-Level Security, RLS）」用戶端 API（支援列策略建立修改、主體標籤 `SetRLSPrincipalTags` 並貫穿搜尋與批次匯入路徑）、陣列與向量陣列的元素級 `NULL` 空值與結構子欄增刪、透過 `WithPathReplace` 執行 JSON/陣列/結構局部更新，以及行級插入支援 `Timestamptz` 與 `Geometry` 幾何型別和大型切片範本參數的零拷貝最佳化。

## 參考來源

- GitHub 官方儲存庫與版本發布說明：[milvus-io/milvus](https://github.com/milvus-io/milvus)',
  'https://github.com/milvus-io/milvus',
  timestamptz '2026-12-15 19:18:00+08'
);

insert into public.posts (
  category_id,
  type,
  title,
  summary,
  content,
  source_url,
  created_at
) values (
  'ffab903a-8dff-4b02-b64e-b32e2938f09a',
  'news',
  '程式代理基準 SWE-bench 開源 Multimodal v2（480 題）與 v5 CLI：容器快取與本機建置流程全面進化',
  '累計逾 6,300 星標的軟體工程基準 SWE-bench 於 2026 年 9 月開源包含 480 項任務的 Multimodal v2，主線亦更新 v5 CLI 報告目錄與 Docker exec 串流關閉修復。',
  '## 從單純純文字修補走向多模態軟體工程考驗

[評估大語言模型解決真實世界 GitHub 議題能力的基準專案 SWE-bench](https://github.com/SWE-bench/SWE-bench)（GitHub 已累積 6,338 顆星標與 1,084 次分支，採 MIT 授權，論文分別入選 ICLR 2024 口頭報告與 ICLR 2025）長期檢驗模型根據真實程式碼庫與問題描述產出有效修補檔（patch）的實戰力。2026 年 9 月 1 日，專案宣布將 `SWE-bench Multimodal v2` 全面開源，一次釋出 **480 項任務** 開放社群於本機直接評測（包含網站與 Hugging Face 資料集），把考題從純後端程式碼延伸至仰賴截圖與視覺軟體情境的前端與介面除錯。

回顧專案從 2024 年至今的基礎建設里程碑，團隊先後打造 `SWE-agent`（創下當年全測試集最佳表現）、於 2024 年 6 月與 OpenAI Preparedness 團隊合作遷移至全面 Docker 容器化的可重現評測環境，並於同年 8 月推出經真實軟體工程師人工確認皆可解出的 500 題子集 `SWE-bench Verified`。2025 年 1 月起，社群更可借助 `sb-cli` 與 Modal 雲端無伺服器整合，在免本機建置龐大環境下將跑分提交至官方排行榜。

## v5 CLI 工作流全面盤點：從預建映像到 mini-SWE-agent 推論

針對在本機端自測代理或新模型的團隊，現行 `v5` 版本命令列介面（`swebench`）已將過去繁瑣的模組呼叫做徹底重整，串起資料檢查、推論、容器建置、評分與提交五道標準管線：研究員可先透過 `swebench dataset check` 驗證本機任務庫，呼叫 `swebench infer verified -m gpt-5 -o preds -w 8` 驅動官方預設搭配的 `mini-SWE-agent` 平行產生預測修補檔，再用 `swebench images build` 與 `swebench images check multilingual` 確認映像就緒，接著執行 `swebench eval` 執行對照評測或以 `--gold` 核對標準答案（別名涵蓋 `full`、`verified`、`multimodal`、`multilingual` 與 `SWE-bench_Lite`）。

評分完成後會產出各 `run_id` 目錄下的 `results.json` 摘要；若僅須針對已存日誌調整評比口徑，還可直接執行 `swebench report` 免啟動 Docker 容器極速重算成績，並透過 `swebench submit hf` 將成果發佈至 Hugging Face 儲存空間。

## 主線提交強化報告隔離、ARM 本地建置與「結果快取」地雷提示

檢視截至 2026 年 9 月中旬主線儲存庫的最近工程提交，開發者進一步收斂檔案輸出與容器生命週期管理：包括將評估報告嚴格寫入對應執行目錄而非根目錄、依執行路徑自動推導提交參數、推論輸出預設改存於 `logs/inference`，以及確保妥善關閉 Docker `exec` 串流以免長時間大批評測殘留句柄洩漏。

針對實機門檻，官方提醒 `x86_64` 主機至少備妥 **120 GB** 可用空間（若用 Docker Desktop 亦建議將虛擬磁碟調整至約 120 GB）、16 GB 記憶體與 8 CPU 核心，且併發參數 `--max_workers` 應小於 `min(0.75 * os.cpu_count(), 24)`；在 M 系列 Mac 等 ARM 架構上（目前屬實驗性支援）則須搭配 `--task-repo` 參數透過 Docker Buildx 於本機編譯映像。團隊更特別標註關鍵陷阱：評測系統僅依 `run_id` 與 `instance_id` 兩欄快取結果，若換了新版修補預測卻沿用同一組 `run_id`，系統將直接重用舊分數而不會重跑驗證。

## 參考來源

- GitHub 官方儲存庫與使用說明：[SWE-bench/SWE-bench](https://github.com/SWE-bench/SWE-bench)',
  'https://github.com/SWE-bench/SWE-bench',
  timestamptz '2026-12-15 19:23:00+08'
);

insert into public.posts (
  category_id,
  type,
  title,
  summary,
  content,
  source_url,
  created_at
) values (
  'ffab903a-8dff-4b02-b64e-b32e2938f09a',
  'news',
  'Ai2 開放後訓練引擎 Open Instruct 2026 演化實錄：打通 Olmo Hybrid 7B GDN 與沙盒 RLVR',
  'Allen Institute for AI 開源後訓練程式碼庫 open-instruct 2026 年連續推進 v0.1 至 v0.3 並維持活躍更新，涵蓋 OLMo-core DPO、線性注意力支援與可控並發 MCP 工具強化學習環境。',
  '## 支撐 Tülu 與 Olmo 系列的雙引擎後訓練基座

[Allen Institute for AI（Ai2）開源維持的語言模型後訓練程式碼庫 `open-instruct`](https://github.com/allenai/open-instruct)（GitHub 已累積 3,966 顆星標與 625 次分支，採 Apache-2.0 授權，主線截至 2026 年 12 月 15 日持續更新）將公開預訓練模型轉化為高能力指令遵循與推理模型的完整配方攤在陽光下。儲存庫覆蓋三大核心訓練範式：監督微調（SFT）、直接偏好最佳化（DPO）以及具備可驗證獎勵的強化學習（RLVR），同時一併釋出檢查訓練集與評測集重疊率的 `./decontamination` 去污染檢核腳本。

在系統實作與依賴管理上，專案全面改採 `uv sync`（搭配 Git LFS 與 Beaker 叢集建置腳本），在框架選擇上則分層併行：除保留適用於稠密模型的 DeepSpeed 搭 vLLM 版 `grpo_fast.py` 強化學習與多數基準評估推薦移轉至 `OLMES` 外，團隊積極將 SFT、DPO（`open_instruct/dpo.py`）以及針對 Olmo MoE 模型的 GRPO（透過 `MILES + OLMo-core` 整合）遷移至 GPU 利用率更高的 `OLMo-core` 引擎——文件亦直接追蹤論文中 `Olmo 3 Think 32B`（BBH）與 `Olmo 3.1 Think 32B`（MATH）的官方基準表現。

## v0.1 至 v0.2：打通訓練期間 MCP 工具、修正 ZeRO-2 梯度遺失並穩定 GRPO 節奏

檢視 2026 年 1 月至 3 月釋出的 `v0.1.0` 與 `v0.2.0` 兩次里程碑，可見團隊全力解決可驗證強化學習代理在長鏈訓練時的工程痛點。`v0.1.0` 先為外部工具 API 加上含指數退避的重試邏輯、導入供 `Ray` 角色控制各工具並發上限的 `max_concurrency` 參數，並首度允許訓練迴圈直接調用通用 MCP 工具（支援依單一樣本動態開關啟用工具，惟訓練過程中工具目錄保持靜態）與 SLURM 斷點續訓。

緊接於 3 月 2 日推出的 `v0.2.0` 則修復一項隱蔽且致命的嚴重錯誤：手動梯度累積搭配 `ZeRO-2` 時原先會誤丟棄累積梯度，團隊改用 `set_gradient_accumulation_boundary()` 徹底止血；同一版亦引入含安全程式碼執行沙盒的 `RLEnvironment` 抽象介面、大幅提速的 OLMo-core DPO（支援張量平行、`packing` 與 `torch.compile`），並替 GRPO 加上演員進度限制，防止產生 rollouts 速度過快的節點超前學習器過多導致策略失真。

## v0.3.0 支援線性注意力 Olmo Hybrid 7B 偏好微調與最新成本追蹤

2026 年 6 月 11 日釋出的 `v0.3.0`（也是前主要維護者在 Ai2 離任前的壓軸大更新）正式跨出標準 Transformer 注意力範疇，納入基於門控三角網路（`GDN`）線性注意力的 `Olmo Hybrid 7B` DPO 最小完整支援：不僅將 `flash-linear-attention` 升上 `0.5.0` 並引入 `tilelang` 以保證 Hopper 硬體上的 GDN 梯度算術正確，更延伸 `ModelDims` 自動核算 GDN 浮點運算量與參數量，甚至透過將 `determinism_check` 設為 `none` 讓 `torch.compile` 與 `fla` 核心能和選擇性模組啟動檢查點和平共存；評測裁判成本模組 `judge_utils.py` 亦同步新增 `minimax-m3` 的百萬詞元定價項目，展現高度實用的開源工程細膩度。

## 參考來源

- GitHub 官方儲存庫與版本發布說明：[allenai/open-instruct](https://github.com/allenai/open-instruct)',
  'https://github.com/allenai/open-instruct',
  timestamptz '2026-12-15 19:28:00+08'
);
insert into public.posts (
  category_id,
  type,
  title,
  summary,
  content,
  source_url,
  created_at
) values (
  'ffab903a-8dff-4b02-b64e-b32e2938f09a',
  'news',
  '反應式筆記本 marimo 發表 0.26.1：大筆記開啟快五倍，marimo pair 正式接入 Antigravity 與 Coding Agents',
  '累計近 2.4 萬星標的純 Python 反應式筆記本 marimo 連續推出 0.26.0 與 0.26.1，以統一 Host 協定將單元錯誤即時回傳給編碼代理，支援 Python 3.15 並大幅削減開啟延遲。',
  '## 告別 Jupyter 隱藏狀態：存成純 .py 的 DAG 反應式環境

[累積 23,979 顆星標與 1,469 次分支、採 Apache-2.0 授權的開源工具 marimo](https://github.com/marimo-team/marimo)定位為取代傳統 `jupyter`、`streamlit`、`jupytext`、`ipywidgets` 與 `papermill` 的次世代 Python 反應式筆記本，官方文件亦原生提供包含繁體中文、簡體中文、日文、英文與西班牙文在內的多語系版本。與容易因亂序執行殘留隱藏變數的傳統筆記本截然不同，marimo 以相依圖自動觸發連動儲存格更新，一旦刪除儲存格就會立刻從記憶體清除該變數；若逢昂貴運算，也能將執行期設為惰性模式（只將受影響儲存格標記為過期而不誤跑）。

整個筆記本直接儲存為對 Git 極度友善的純 `.py` 程式碼，同時具備多重形態與內建套件管理：可當成帶 CLI 參數的確定性腳本執行、跨筆記本直接 `import` 函式與類別、執行 `pytest` 單元測試、原生下 SQL 查詢 DataFrame 與資料湖倉；開發者更可在不寫回呼函式的情況下綁定滑桿、下拉選單、互動聊天介面與資料表轉換器，直接在介面分頁、搜尋、過濾與排序資料框，還能一鍵部署成網頁應用、投影片或透過 WASM 直接於瀏覽器內運行（並備有免費線上環境 `molab`），同時在 VS Code、Cursor、PyCharm、neovim 與 Zed 搭配 GitHub Copilot 或編輯器內建 AI 助手協作。

## 0.26.0 重鑄 Host 協定：把儲存格報錯即時交回給 AI 代理除錯

隨著開發者日益依賴 AI 編碼助手協作資料科學實驗，marimo 在 2026 年 11 月 24 日的 `0.26.0` 版徹底重構了「代理配對（`marimo-pair`）」基礎設施：相關配對技能工具直接納入 `marimo CLI` 隨主程式版本升級，並全面改建於統一的用戶端—伺服器 `host protocol` 規格之上（定義於 `protocols/host/spec.md`），淘汰過去分散的配對與協作舊機制以集中火力演進單一協定。

在新協定下，編輯器能清楚辨識目前連線中的外部編碼代理，一旦某個筆記本儲存格執行出錯，可即時將錯誤內容送回進行中的代理對話串協助除錯；同時 10 月中旬的 `0.25.2` 版已搶先納入對 `Python 3.15` 的完整相容，並開放 `mo.ui.table` 與 `mo.ui.dataframe` 為 GeoPandas、Arrow 與 DuckDB 空間資料集直接匯出 `GeoJSON` 與 `GeoParquet` 格式。

## 0.26.1 五百格大筆記開啟快五倍，marimo pair 正式對接 Antigravity

僅九天後的 2026 年 12 月 3 日，`0.26.1` 更將效能優化與多代理支援推上高峰。受惠於橫跨儲存格執行、輸入、儲存、搜尋與捲動逾四十項細部最佳化，大型筆記本整體開啟速度約比 `0.26.0` 快上一倍，包含 **500 個儲存格** 的大型筆記本在 `marimo edit` 下的開啟耗時更足足 **提速 5 倍**。

同一版最受矚目的新整合，則是 `marimo pair connect` 正式納入 **Antigravity**：除了原本已支援的 `Codex`、`Claude Code` 與 `OpenCode` 之外，現在亦能將筆記本訊息以系統訊息形式直接送達 `agy CLI`、桌面版應用與 IDE 內的 Antigravity 對話（官方亦貼心提醒，同一行程內若切換對話須重新執行連線指令），讓 AI 原生探索開發體驗更臻無縫。

## 參考來源

- GitHub 官方儲存庫與版本發布說明：[marimo-team/marimo](https://github.com/marimo-team/marimo)',
  'https://github.com/marimo-team/marimo',
  timestamptz '2026-12-15 19:33:00+08'
);

insert into public.posts (
  category_id,
  type,
  title,
  summary,
  content,
  source_url,
  created_at
) values (
  'ffab903a-8dff-4b02-b64e-b32e2938f09a',
  'news',
  'Gradio 推出 gradio@6.33 與工作流畫布 0.16：內建自然語言 Vibe 模式，補強權限隔離與 SSR 驗證',
  '累積 44,320 顆星標的機器學習介面框架 Gradio 於 2026 年 12 月中升級至 gradio@6.33.1，除提供瀏覽器即時編碼的 vibe mode 與可調工作流畫布外，亦全面強化掛載路徑隔離與 meteorjson 安全相依。',
  '## 三行 Python 建置機器學習展示，熱重載納入自然語言 Vibe Mode

[累計 44,320 顆星標與 3,711 次分支、採 Apache-2.0 授權的開源框架 Gradio](https://github.com/gradio-app/gradio)（環境要求 Python 3.10 以上，官方建議於虛擬環境搭配 `pip install --upgrade gradio` 安裝）長期是研究者分享 AI 模型與任一 Python 函式的首選工具。不需任何前端 HTML、CSS 或 JavaScript 基礎，透過核心類別 `gr.Interface` 配合 `fn`、`inputs` 與 `outputs` 三個參數（可傳入 `"textbox"` 字串簡稱或 `gr.Textbox()` 類別實例，涵蓋 `gr.Image()` 與 `gr.HTML()` 等逾 30 種機器學習專屬元件，並可一次接收或回傳多個引數清單），無論包裝音樂產生器、稅務試算器或預訓練模型，幾行程式即可於本機 `7860` 埠或筆記本內嵌開啟介面並對外提供 `api_name="predict"` 端點；若在 `launch()` 傳入 `share=True`，數秒內就能生成公開分享網址（`gradio.live`），同時模型運算完全留在本地執行。

在本機開發流程上，除了以 `gradio app.py` 取代 `python app.py` 享受存檔即刷新的熱重載，最新版本還直接將 `vibe mode` 帶入開發流程——開發者只要下達 `gradio --vibe app.py`，便可在瀏覽器內的對話介面直接透過自然語言即時撰寫或修改眼前的 Gradio 應用程式。

## gradio@6.33.0 與 WorkflowCanvas 0.16：從安全掛載、時區到代理推論畫布

觀察 2026 年 12 月 1 日釋出的 `gradio@6.33.0` 及其伴隨子套件 `@gradio/workflowcanvas@0.16.0` 與 `@gradio/upload@0.19.2`（相依 `@gradio/client@2.9.0`），框架既擴展節點式工作流畫布體驗，也針對多租戶掛載與認證邊界展開深度補強。在工作流畫布面，新版改善整體響應式排版、新增內嵌推論權杖（embedded inference token）支援、套用主題字體字重，並妥善處理超出畫布 token 上限的最大上下文長度；另在執行歷史紀錄主動遮罩密碼欄位避免機敏輸入殘留，並修復把新圖片拖放至既有 `Image` 元件時誤清空而非替換的異常。

對透過 `mount_gradio_app` 將 Gradio 掛載至既有後端應用的部署者而言，`gradio@6.33.0` 的安全預設值大幅收緊：來自其他網站頁面的跨站請求現在一律視作未登入，並提供 `trusted_origins` 白名單配置；`mount_gradio_app` 掛載應用也同步落實檔案存取權限檢核及路徑環境變數限制，而 `gr.DateTime` 則正式依設定時區正確解析 `"now"` 時間值。

## gradio@6.33.1 安全與隧道穩定更新：全面替換 orjson 並校驗 Node SSR 埠口

緊接於 2026 年 12 月 15 日當天最新釋出的修補版 `gradio@6.33.1` 著重於執行期健全性與安全相依維護：首先是跟進業界近期漏洞修復，將高風險的 `orjson` 相依全面替換為經修補的 `meteorjson` 分支。

此外，團隊解決了極具潛在風險的本機埠口檢查細節——確認回報埠號上的 Node SSR 伺服器確屬目前這個應用程式本身，防止誤連同機殘留服務；同時確保分享隧道 `frpc` 在公開網址啟動後持續讀取輸出串流維持穩定，並修復 `gr.Header` 與 `gr.EventData` 並排時輸入參數落錯欄位的對應問題。

## 參考來源

- GitHub 官方儲存庫與版本發布說明：[gradio-app/gradio](https://github.com/gradio-app/gradio)',
  'https://github.com/gradio-app/gradio',
  timestamptz '2026-12-15 19:38:00+08'
);

insert into public.posts (
  category_id,
  type,
  title,
  summary,
  content,
  source_url,
  created_at
) values (
  'ffab903a-8dff-4b02-b64e-b32e2938f09a',
  'news',
  '工作流引擎 n8n 同步推進 n8n@2.50.12 與 n8n@3.7.0 測試版：AI 助手預設切換代理引擎並接軌 MCP',
  'GitHub 累積 214,230 顆星標的開源自動化工坊 n8n 於 2026 年 12 月中雙線推進：n8n@3.7.0 讓 AI Builder 預設以代理引擎運作並匯總工具輪次追蹤，n8n@2.50 主線則全面加固認證與子工作流防呆。',
  '## 21 萬星標的 Fair-Code AI 編排龍頭：視覺畫布結合原生程式碼

[突破 214,230 顆星標與 61,873 次分支的 AI 工作流與代理自動化平台 n8n](https://github.com/n8n-io/n8n)（核心以 TypeScript 建置，採兼顧原始碼公開與自託管的 Fair-Code 模式，授權涵蓋 `Sustainable Use License` 與企業授權 `n8n Enterprise License`）早已走出純系統串接工具的定位。團隊在主文件中直接將其定位為「Prototype to Production」的 AI 原生自動化平台：從創辦人 Jan Oberhauser 當初結合 `node` 節點畫布與 `automation` 命名的「nodemation（n8n）」出發，如今已累積超過 1,500 項系統整合與 9,000 組工作流範本；團隊除提供託管版 `n8n.cloud` 外，亦支援透過一鍵安裝腳本或 Docker 建立 `n8n_data` 持久磁碟掛載 `/home/node/.n8n` 於本機 `5678` 埠快速自架啟動。

在 AI 模型策略上，n8n 刻意維持零供應商鎖定，開發者能在視覺畫布上任意混搭 OpenAI、Anthropic、Google 或地端開源模型，穿插 JavaScript、Python 與外部 npm 套件，並內建人工審核關卡、角色權限控管（role-based access）、稽核軌跡與 MCP 客戶端／伺服器整合能力。

## n8n@3.7.0 前瞻進展：AI Builder 轉進代理引擎與 MCP 續跑

從 2026 年 12 月 15 日最新發布的 `n8n@3.7.0`（同步標註於 `beta` 標籤）可清楚看見下一代產品演進主軸：官方的 `ai-builder` 助手在開啟新對話時已全面預設啟用全新的「代理執行引擎（agents runtime）」，取代傳統單次生成腳本邏輯；更實用的是，當使用者在輔助建置過程停下來連接新的 MCP 伺服器後，助手現在能從斷點無縫繼續執行並將對話標題同步顯示於瀏覽器分頁。

在開發者可觀測性與介面整合面上，AI Agent Node 正式解決了多輪工具呼叫期間追蹤指標只算最後一次的盲點，改為跨輪次累加所有 `ai.agent` 追蹤計數；公開 API 亦新增查詢工作流發布狀態的專屬端點，並完整記錄 OAuth2 供應商錯誤細節且升級 `mysql2`、`alasql`、`brace-expansion` 與 `domutils` 等底層相依修正安全弱點。

## n8n@2.50.10 至 2.50.12 穩定版連續強固：嚴密隔離憑證標頭與子工作流中止

面向現有生產叢集的 `v2` / `n8n@2.50.12` 主線（12 月 11 至 15 日連續發布 `.10`、`.11`、`.12`，同時為舊用戶維持 `n8n@1.123.109` 維護線）則將重心全面壓在資安防漏與長時間代理生命週期控制。針對先前外部套件相依變動，`.12` 修復了官方驗證的 Brave Search 套件安裝機制，強制拒絕「HTTP 200 回應體卻夾帶 OAuth2 錯誤」的偽成功權杖，並允許專案檢視者查看對應憑證的執行紀錄。

此外，`.11` 與 `.10` 更連手解決了長久存在的機敏洩露與孤兒進程痛點：Wait、Webhook 與表單觸發節點現在一律隱藏內建認證所使用的 HTTP 標頭，OAuth2 權杖請求亦強制傳入明確 HTTP 與 HTTPS 代理；一旦等待中或受監視的父工作流遭到手動終止，其下游子工作流也會連動停止以免持續燒錢，編輯器則在保留 `QuickJS` 原生表達式評估下移除舊版降級路徑，同時將 `cron-parser` 升至 `5.10.7` 限制排程表達式，並升級 SQL 節點的 `mssql`（`12.8.4`）與 `tedious`（`20.4.4`）驅動套件。

## 參考來源

- GitHub 官方儲存庫與版本發布說明：[n8n-io/n8n](https://github.com/n8n-io/n8n)',
  'https://github.com/n8n-io/n8n',
  timestamptz '2026-12-15 19:43:00+08'
);

commit;