-- AI 趨勢文章（20261216 系列第 1 批，共 10 篇）。請手動套用，應用程式不會自動執行這個檔案。
-- 分類：AI 趨勢 ffab903a-8dff-4b02-b64e-b32e2938f09a
-- 若套用日的台北日期晚於 created_at，請到分類選「AI 趨勢」，該分類不限今天。
-- 內容與數字均取自已閱讀之官方公告、報告與政府新聞稿，不補造未見之分數或引述。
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
  'GPT-6.3 Astra 登場：原生影音感知、Persistent Mode 與工程能力升級',
  'OpenAI 於 2026 年 12 月 11 日推出旗艦模型 GPT-6.3 Astra，首度將聲音與多幀影片直接編碼進模型，在 Codex 與 API 新增可持續運作逾一天的 Persistent mode，並於 API 維持與前代相同的每百萬 token 價格。',
  '## 定位與定價變化

[OpenAI 官方公告](https://openai.com/index/introducing-gpt-6-3-astra/)與[產品更新日誌](https://openai.com/products/release-notes/)指出，旗艦模型 GPT-6.3 Astra 於 2026 年 12 月 11 日上線 ChatGPT 與 Codex（Plus、Pro、Business、Edu、Enterprise），API 模型名為 `gpt-6.3-astra`。API 定價與 GPT-6.2 Astra 相同，維持每百萬輸入 8 美元、快取輸入 0.40 美元、輸出 40 美元；但 Plus、Pro 與 Business 用量上限增為 6.2 Astra 的 3 倍，API standard 與 fast 模式服務速度皆加快 25%，在日常 medium effort 設定下於多項關鍵基準達成最高分與最低單任務成本。

## 程式遷移、工程設計與專業表現

OpenAI 指出，GPT-6.3 Astra 在代理編碼基準 Terminal-Bench 4.1 得分高於 Gemini 4 Neon 與 Claude Fable 5.2，且單任務成本僅為 Fable 5.2 的十分之一；在測量跨語言重寫並維持行為不變的 Vals AI Code Migration v1.1 創 89.6% 新高（早測者以單一提示作出將 DirectX 與 Vulkan 著色器轉為 Apple Metal 的工具）。855 個網站提示詞盲測中，評審近五分之四偏好 6.3 Astra 勝過前代。公告亦列舉評測涵蓋 Vals Index v2.3、AA Intelligence Index v5.0.2、FrontierCode-AA 2.0、Terminal-Bench-Science 0.1、Harvey Legal Agent Benchmark-AA v1.1、Julius DeepFinance 與內部 Data Science 基準，但頁面文字未展開原始分數。

工程實務是此次焦點：AMD 工程師已用於日常硬體流程；模型能把 3D 模型轉為 2D 工程圖、佈局複雜電路板、處理密集裝配體並依模擬結果反覆調優（如 Mazda 合作案）；專業場景支援投行財務建模與 Astra for Law，合作方 Ramp Inspect 測試亦稱其排名第一且 token 效率達競品 5 倍。

## 原生影音感知與 Persistent mode

過去模型靠外部轉錄或抽樣影格處理影音，容易遺漏語氣、停頓與細微動作。GPT-6.3 Astra 在 ChatGPT、Codex、Responses API 與 Agents API 直接把聲音編碼為 token，並聯合編碼多幀影片以節省 token，分析如 LVBench 的一小時長片時可自主決定重聽片段或提高關鍵秒數影格率。官方示範以單機位網球影片結合擊球聲重建 3D 球路與落點；Fin Voice 二選一發音測試中 215 段符合人類判斷達 204 段、30 段電話壓縮音訊全對。

針對高難度長程任務，Codex 與 Responses API 推出 Persistent mode，讓單一請求自主運行數小時甚至逾一天，反覆質疑假設並依前次失敗修正。每題上限 24 小時的內部評測顯示，原屬開放難題的數學研究題組由 max effort 的 67.3% 升至 78.5%，撰寫自訂 AI 硬體 kernel 的 KernelGen 1P 由 60.8% 升至 76.5%。安全上維持與 6.2 Astra 同級的 Preparedness Framework 門檻（資安 Critical，生化與 AI 自我改進 High），並擴及影音轉錄與抽樣影格檢查；誤拒率雖降，但公告坦言部分低嚴重度測試中較易忽視警告或超出用戶要求行動，資安領域仍可能誤擋合法工作，研究者可申請 Daybreak Blue alpha。

## 參考來源

- OpenAI 官方公告：[Introducing GPT-6.3 Astra](https://openai.com/index/introducing-gpt-6-3-astra/)
- OpenAI 產品更新日誌：[OpenAI Release Notes](https://openai.com/products/release-notes/)',
  'https://openai.com/index/introducing-gpt-6-3-astra/',
  timestamptz '2026-12-15 13:10:00+08'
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
  'OpenAI 推出 Skydive：即時影像串流讓 macOS 電腦操作代理提速逾十倍',
  'OpenAI 於 2026 年 12 月 14 日為 macOS 版 ChatGPT 推出即時桌面操作介面 Skydive，以連續螢幕視訊與語音串流取代傳統截圖輪詢，反應速度提升 17 至 26 倍，先向非歐洲與英國地區的 Pro 及全球 Business Premium 用戶開放。',
  '## 從截圖輪詢走向即時螢幕串流

[OpenAI 於 2026 年 12 月 14 日公布的公告](https://openai.com/index/meet-skydive/)顯示，ChatGPT macOS 桌面應用程式新增名為 Skydive 的即時電腦操作介面。使用者可以打字或直接開口指揮，讓模型即時查看整個桌面畫面並點擊、輸入文字、切換視窗與執行跨軟體流程。相較早期需要模型主動要求截圖、等待回傳、再發出單一滑鼠點擊的輪詢迴圈，Skydive 改為底層持續串流整個桌面畫面與即時語音 token，讓模型在操作進行中就能看見變化並掌握時間流逝。

這種即時雙向互動改變了傳統非同步代理的使用習慣。使用者不必等任務跑完才看結果，可以在過程中隨時切換語音或文字插話修正方向，甚至尚未講完完整需求時，Skydive 就已經著手執行第一步。除了代為點擊之外，Skydive 也能直接在畫面上方疊加文字方塊、手繪圈選與標註，例如指導用戶在影像編修軟體裡該點擊哪個位置開啟圖層遮罩，成為兼具協作與教學能力的桌面介面。

## 實測速度、OSWorld 2.1 與方案配額

為了驗證重構後的推論與桌面連接層效益，OpenAI 以同一套底層模型 GPT-6.1 Terra 的 Fast 等級進行對照測試。在「看見新畫面資訊並完成點擊」的反應時間上，Skydive 在 Default 模式比既有 ChatGPT 電腦操作快 17 倍，在 Fastest 模式則快達 26 倍。在桌面軟體任務基準 OSWorld 2.1 上，Skydive 的任務成功率與既有方案相近，但每題平均耗時從原本約 11 分鐘縮短至約 2 分鐘，整體完成速度超過 5 倍；官方並列舉該基準報告的人類完成中位時間約為 1.6 小時。

資源計費方面，Skydive 會從用戶既有的 ChatGPT 與 Codex 額度中扣除用量，適用對象現階段為歐洲經濟區、英國與瑞士以外的全部 Pro 用戶，以及全球 Business Premium 用戶，Windows 版與其餘地區 Pro 用戶尚在規劃跟進。若將全部每週配額投入 Skydive，各方案可使用的總時數分別為：Pro 100 每週 5 小時、Pro 200 每週 10 小時、Pro 500 的 Default 速度每週 25 小時、Pro 500 的 Fastest 速度每週 2.7 小時，Business Premium 則為每週 5 小時。

## 即時安全護欄、隱私承諾與實務限制

當電腦操作速度加快一個數量級，事後審查已不足以阻止誤操作。OpenAI 表示已為 Skydive 重寫即時安全堆疊，能在模型說出回覆或點擊按鍵前同步檢查，一旦偵測異常即在執行前攔截。介面設計上也保留人類最高控制權：只要移動滑鼠即可搶回游標主導權，使用者能自訂游標移動速度方便追蹤，亦能點擊停止鈕、連按兩次 Esc 或按啟動快捷鍵立刻中止；遇上寄送訊息或永久刪除檔案等高風險操作時，Skydive 會停頓數秒要求人工檢視確認。

在企業最關心的螢幕隱私方面，公告承諾 Skydive 應用程式在任何情況下都不會儲存或保留螢幕影像、視訊畫面或麥克風音訊；只有在安全系統觸發警示時，才可能保留文字提示逐字稿、螢幕內容文字摘要以及代理操作紀錄。相關細節收錄於 GPT-6.1 Terra 系統卡的 Skydive 附錄。

不過從工程現實來看，Skydive 依然受制於被操作軟體與網頁的響應速度：若網站載入緩慢、設計軟體渲染預覽費時，或特定應用程式本身設有操作頻率上限，代理的實際推進速度仍會被外部系統拖慢。整體而言，Skydive 象徵桌面代理正從「後台代跑腳本」轉向「前台低延遲共駕」，也考驗各軟體生態對即時自動化輸入的相容與防護界線。

## 參考來源

- OpenAI 官方公告：[Meet Skydive](https://openai.com/index/meet-skydive/)',
  'https://openai.com/index/meet-skydive/',
  timestamptz '2026-12-15 13:20:00+08'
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
  'Google 推出 Gemini 4 Live 與 Live Translate：延遲降逾三倍、主動視訊走入即時場景',
  'Google 於 2026 年 12 月 2 日發布 Gemini 4 Live 與 Live Translate，將首字語音延遲壓低至 0.39 秒、支援逾 70 種語言即時口譯，並為開發者開放主動視訊串流與超過兩千款預設聲線。',
  '## 打破語音代理的速度與推理取捨

[Google 官方部落格於 2026 年 12 月 2 日宣布](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/)推出 Gemini 4 Live 與 Gemini 4 Live Translate，分別承接先前的 Gemini 3.8 Live 與 Gemini 3.5 Live Translate。過去即時語音代理常面臨兩難：回應夠快的模型容易在複雜規則或跨系統查詢出錯，而具備深層推理的模型則會讓通話者陷入尷尬的等待靜默或反覆聽到無意義的填充詞。

Gemini 4 Live 把首字語音延遲（time to first audio）從前代逾 1 秒壓縮至 0.39 秒，速度提升超過 3 倍，並首度加入可調整的思考層級（thinking levels）。在簡單寒暄與直覺問答時維持極低延遲，遇上需查詢訂單或核對政策的多步驟任務時，模型會先即時口頭回應保持對話流暢，同時在背景平行呼叫工具。在高思考層級設定下，Gemini 4 Live 在 Tau Voice v2 基準測試達到 79.6%，較 Gemini 3.8 Live 的 65.1% 明顯躍升。

## 逾七十語即時口譯與兩千款開發者聲線

同步登場的 Gemini 4 Live Translate 專注於跨語口譯節奏，支援超過 70 種語言，並將初始翻譯啟動延遲從 3 秒以上砍半至 2 秒以內。為了解決擴音通話與穿戴裝置容易把自身翻譯聲音錄回去重複翻譯的問題，模型內建自動回音抑制機制。在涵蓋 FLORAS、ACL 60/60 與 MCIF 共 1,500 段語音、12 組語言對（包含語序差異極大的英文與印地語）測試中，Google 採用 S2S AutoMQM 衡量準確流暢度、UTMOSv2 與 WavLM 評估音質與聲紋一致性，並以 Start Offset 與 S2S YAAL 量測延遲，結果顯示該模型在品質與延遲權衡上均處於 Pareto 前緣。

針對開發者生態，Google AI Studio 與 Gemini Live API 一次導入超過 2,000 種可上線使用的預設聲音；消費端 Gemini App 也新增美國、英國、印度、印尼、南韓與巴西等地口音選項。對於需要品牌專屬聲線的企業，Gemini API Tier 3 專案開放客製化聲音複製功能，但強制搭配口頭同意驗證與安全護欄以防濫用；同時所有由這兩款模型輸出的音訊串流，都會嵌入人耳無法察覺的 SynthID 浮水印。

## 主動視訊與跨產品硬體落地

這次最值得開發者關注的新能力，是於 Google AI Studio 與 Gemini Live API 預覽開放的「主動視訊（proactive video）」。模型可以持續讀取即時鏡頭或螢幕畫面，平常保持安靜不打擾，只在環境出現需要提醒的變化時主動開口。協助視障與低視能人士的服務 Aira 正與人類團隊並肩測試原型，在即時視訊串流中不用反覆下指令即可主動說出眼前掉落的布料、衣物顏色與周遭細節。Google 也在 OmniInteract 與 ProactiveVideoQA（評測涵蓋佔全部回合 82.7% 的 WEB 與 EGO 子集，其餘子集因合規限制略過，並以合成語音模擬影音串流）取得已公布串流系統中的領先成績。

產品端已經全面串起生態鏈：Search Live 將在全球陸續推出語音搭配即時視覺比較卡片與步驟指南；Antigravity 桌面版與 CLI 引入原生語音模式，讓工程師雙手不離鍵盤或免持插話修正多檔案任務，常規步驟可口頭批准，但高風險動作仍須滑鼠點擊確認；Google Translate App 於 Android 與 iOS 支援搭配任意耳機進行即時口譯，Google Meet 也納入符合資格的訂閱與企業方案；此外，兩款模型更搭上於 12 月 10 日開賣的內建 Gemini 智慧眼鏡（口譯功能首波支援美國與南韓），開發者亦可透過 LiveKit、Agora 與 Stream 直接對接既有電話線與即時影音平台。

## 參考來源

- Google 官方部落格：[Introducing Gemini 4 Live and Gemini 4 Live Translate](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/)',
  'https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/',
  timestamptz '2026-12-15 13:30:00+08'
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
  'Google Workspace 邁向代理化工作區：Gemini Agent 與具獨立帳號的 Minis 協作架構',
  'Google Workspace 於 2026 年 12 月推出由 Gemini 4 Neon 最佳化的 Gemini agent 與專職協作代理 minis，在導入 MCP 企業串接與持久雲端執行的同時，以雙代理身分邊界隔離私人信件與團隊資料權限。',
  '## 從應用內輔助轉向跨應用目標委派

[Google Workspace 官方部落格於 2026 年 12 月宣布](https://workspace.google.com/blog/product-announcements/introducing-the-gemini-agent-and-minis-in-google-workspace)推出「代理化工作區（agentic workspace）」，帶來針對 Gemini 4 Neon 最佳化的 Gemini agent 與專職代理 minis，同時擴大 Workspace Business 方案的獨立版 Gemini agent 存取權，並提供 IT 與資安統一管理主控台。

相較過去只能在單一檔案內幫忙寫段落、或透過獨立視窗反覆複製貼上而丟失團隊脈絡的輔助模式，新架構改為直接交辦目標：Gmail 與 Google Chat 負責任務編排與對外行動前確認；Docs、Sheets 與 Slides 是即時共編畫布；Drive 作為個人與組織記憶庫；透過開放標準 Model Context Protocol（MCP），代理更能跨系統串接 Jira、Microsoft 365、Salesforce、ServiceNow 與 Slack。藉由持久雲端執行，排程與長程任務就算闔上筆電仍會推進，團隊也可把成熟流程用自然語言封裝成可重用技能（skill），在各自權限下呼叫。

## 一鍵委派與跨公司排程的人審關卡

日常任務多半始於急件。Gmail 的 AI Inbox 會置頂優先郵件並支援一鍵委派，例如叫 Gemini 依 Drive 時程草擬回覆、把一個月的供應商往來彙整成 Sheets 預算追蹤表，或將兩週討論串濃縮為 Slides 主管摘要。涉及外部聯絡時則設有明確確認關卡：請代理安排跨公司客戶拜訪，它會從歷史信件找出人員並擬妥草稿，等使用者點擊核准後才以本人名義寄出，後續追蹤回信並在發送日曆邀請前再次請人把關。獨立版 Gemini agent 已開始於網頁與行動版推出，原生桌面版稍後跟進。

## 雙代理權限隔離解決企業外洩疑慮

為避免同時看得到私人信件又能對外發訊的代理發生資料外洩，Google Workspace 設計了切分身分與權限邊界的雙代理模型。個人代理（Gemini agent 與 personal minis）在個人帳號下幕後運作，僅存取授權檔案與工具，未獲明確核准不得對外發訊；團隊協作代理 team minis 則擁有獨立認證的 Workspace 帳號、信箱（`name@agents.yourcompany.com`）、Drive、日曆與雲端電腦。

剛建置的 team mini 預設對個人私密資料保持零存取權限，必須像指導新人般透過分享資料夾、轉寄信件或邀請加入特定 Chat 群組授予脈絡；在 Chat 與 Docs 的代理即時共現介面中，團隊能直接 `@mention` 它協助整理清單或共編。預覽將由 team minis 先行展開，personal minis 與多人協作隨後分波推送；Inveniv 與羅技（Logitech）已率先試用，羅技首席 AI 長 Eric Porres 指出，團隊已比照給新同事配發信箱與群組席位的方式審查與回饋代理。

## 參考來源

- Google Workspace 官方部落格：[Welcome to the agentic workspace: introducing the Gemini agent and minis in Google Workspace](https://workspace.google.com/blog/product-announcements/introducing-the-gemini-agent-and-minis-in-google-workspace)',
  'https://workspace.google.com/blog/product-announcements/introducing-the-gemini-agent-and-minis-in-google-workspace',
  timestamptz '2026-12-15 13:40:00+08'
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
  'Anthropic 經濟指數報告《Undercurrents》：AI 生產力加速，但失業率與薪資還沒動',
  'Anthropic 於 2026 年 12 月 15 日發表《Undercurrents》經濟指數報告，發現高 AI 暴露產業每小時產出已較 2022 年底增逾兩成，但總體失業率與實質時薪尚未分歧，而大學資訊科系就讀人數正明顯下滑。',
  '## 生產力數據走高，但官方歸因相當克制

[Anthropic 於 2026 年 12 月 15 日發布的《Undercurrents》報告](https://www.anthropic.com/research/economic-index-december-2026-report)（由 Russell Legate-Yang 等五位研究者撰寫），整合美國公開總體經濟指標、Claude 匿名工作對話與月度用戶追蹤調查，試圖檢驗生成式 AI 究竟對勞動市場造成了多少實質改變。

總體數據確實顯示生產力正在加快。美國整體勞動生產力自 2023 年以來年增 2.8%，超過 2012 至 2019 年間 1.3% 增速的兩倍；美國普查局估計已有 25% 的企業在工作中使用 AI（一年前為 17%），資訊產業更高達 46%。若以 Claude 實測任務暴露度劃分產業，資料處理、保險、電腦系統、銀行與含軟體在內的出版業等高暴露產業，自 2022 年 11 月 ChatGPT 問世以來每小時產出累計成長超過 20%，低暴露產業僅成長 3%。自 2025 年起，暴露度最高前四分之一產業的年化生產力增速更比其餘產業多加速 6 個百分點。

不過報告沒有把功勞全數歸給 AI。若單純線性外推暴露度與增速的關係，會得出每年推升美國生產力 4.4 個百分點，這與受訪員工回報節省時間推算出的 0.4 個百分點差距過大；此外，剔除資本與技能投入後的全要素生產力（TFP）及利用率調整後 TFP 也未在 2025 年同步陡升。綜合各項證據後，Anthropic 保守估計 2025 年以來 AI 對美國年化勞動生產力的額外貢獻約在 0.3 至 1 個百分點之間。

## 總體失業率與時薪平穩，但所得分配開始傾斜

與生產力曲線形成對比的是就業與薪資。美國當前人口調查（CPS）顯示整體失業率維持在 4.0%（較 2026 年 1 月微幅下降），高暴露與低暴露職業的失業率差距自疫情結束以來幾乎固定；兩組族群的實質時薪自 2012 年幾乎同步變動，2025 年起更雙雙趨於停滯。這很大程度反映 AI 應用仍高度集中於少數運算任務：在 2025 下半年回報導入 AI 的 28% 企業中，有 57% 僅在三個以下業務功能使用，人類員工依然卡在關鍵瓶頸任務上。

然而生產力走快而薪資不動，使勞動所得份額在 2025 年再度下滑。Anthropic 調查顯示，雖然受僱員工（70%）、自僱者（77%）與雇主（78%）回報 AI 帶來大幅生產力提升的比例相當接近，但只有 49% 的受僱員工認為 AI 會對自己的薪資有利，遠低於自僱者的 69% 與雇主的 78%。

## 水面下的結構變化：跨職能滲透與科系轉向

透過自 2026 年 4 月起每月追蹤個人方案（Free、Pro、Max）用戶，報告看見總體平均數掩蓋的微觀變化。在 4 月與 10 月皆受訪的用戶中，高暴露職業認為 AI 大幅或極大提升生產力的比例從 73% 升至 84%（低暴露組由 61% 升至 67%）；受訪者估計 AI 可完全自主執行的工作任務比例也從 4 月的 36% 提高到 10 月的 44%。把調查與 10 至 11 月匿名對話對應後發現，除了資訊運算（49%）與法律、教育（約 30%）外，多數職業竟更常拿 Claude 處理程式或運算事務而非本業任務，例如業務人員有 34% 的工作對話屬運算類、只有 6% 是直接銷售工作，其餘常見跨職能用途包括辦公行政（12%）、媒體藝術寫作（10%）與教育（8%）。

真正明顯的預警落在年輕世代與市場信心。由於 22 至 24 歲大學畢業生僅占全體勞動力約 2%，初階職缺收縮不會顯現在總體失業率，但美國國家學生資訊中心（NSC）數據顯示，四年制大學資訊科系就讀人數在 2017 至 2024 年大增 54% 後，自 2024 年高點已滑落近 20%；北卡羅來納大學系統 16 所公立大學在 2024 至 2026 年間，資訊系大一大二生人數更萎縮 26%（同期健康科系大一大二生反增 35%）。在紐約聯準銀行 2026 年 11 月消費者預期調查中，受訪者預期一年後失業率上升的機率升至 42%，並評估失業後三個月內找到新工作的機率降至 47%，較 2023 年減少約 10 個百分點，顯示水面下的職涯預期正在重寫。

## 參考來源

- Anthropic 研究報告：[Anthropic Economic Index report: Undercurrents](https://www.anthropic.com/research/economic-index-december-2026-report)',
  'https://www.anthropic.com/research/economic-index-december-2026-report',
  timestamptz '2026-12-15 13:50:00+08'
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
  'Anthropic 揭露內部代理規模化數據：四萬三千個代理同跑，團隊規模成為新加速軸',
  'Anthropic Institute 於 2026 年 12 月 15 日發表內部代理規模化實證報告，揭露 10 月同時運行的內部代理已達約 43,000 個（員工約 5,300 人），超過七成在十個以上團隊協作，並提出 team scaling factor 量化多代理加速效應。',
  '## 四萬三千個代理在公司內部同時運轉

[Anthropic Institute 於 2026 年 12 月 15 日發布的報告《Evidence from scaling agents at Anthropic》](https://www.anthropic.com/institute/scaling-agents)，少見地用大量內部營運數據揭露前沿實驗室如何以 AI 代理團隊推動日常研發。截至 2026 年 10 月，Anthropic 最主要內部平台上同一時間活躍運行的代理高達約 43,000 個（8 月約 30,000 個），相較全公司約 5,300 名員工，代理數量已是人類員工的八倍以上。

研究團隊人員對代理的調度密度也在半年內翻倍躍升：3 月至 10 月之間，研究團隊中位員工單日同時運行的代理峰值從約 3 個增至約 10 個；前 10% 重度使用者更從 7 個拉高到至少 50 個。更顯著的結構轉變在於協作形式——投入十個以上代理組成團隊共同解題的比例，從 3 月的 1% 一路飆升至 10 月的 72%。

代理接手的工作難度同步抬升。相當於人類一週以上工時的長程任務，佔代理整體產出比例從 3 月的 4% 跳升至 10 月的約 70%；在人類與代理成功協作的場次中，事先沒有明確規格書的開放式探索工作也從 5% 增加到 41%。報告甚至舉例，部分長駐代理在多組團隊間扮演類似航空管制員的角色，替共用中央資料庫排程錯峰讀取請求，只將超大規模的資料拉取交給人類資料庫負責人核准。

## 程式碼合併、研發佔比與專屬頻道文化

這波代理規模化直接反映在工程與研究產出上。在對外公開頻道的通訊比例上，3 月仍有 97% 訊息往來涉及人類，但到 10 月已有超過 99% 的公開訊息包含代理參與；不過代理多數在專屬工作頻道內互相談論與分派子任務，人類彼此的公開對話量基本維持平穩。

在軟體交付層面，Anthropic 重申此前數據：合併進入主程式碼庫的變更已有超過 90% 由代理撰寫，2026 年第二季每位貢獻者每日合併的程式碼量約為 2025 年前平均的 8 倍。啟動與上手速度差距同樣驚人：3 月至 10 月間，程式代理中位數只需約 40 秒就能開始作業、約 3 天合併第一個變更，對照 2025 年新進技術人員使用當時工具約需 16 天才能合併首次變更。

此外，由 Claude 主導的內部 AI 研發比例在 8 月達到 26%（2 月尚低於 1%）；在綜合多項科學、程式與電腦操作基準的 Anthropic Epoch Capabilities Index（AECI）上，2025 年底以來模型能力進步速率超過過去兩倍，同期間內部代理工時暴增 500 倍，而員工人數僅維持原本趨勢成長。公司亦曾派遣 1,000 個代理組成的團隊，在 30 小時內推進費馬最後定理證明的形式化工作。

## 團隊規模化係數的真實收益與限制

為了系統化評估擴編代理團隊的價值，報告提出「團隊規模化係數（team scaling factor）」，用以衡量大團隊比小團隊快多少倍達到同一表現水準。在模擬 AI 研發、工程、數學與科學問題的多項受控測試中，增加團隊人數確實能以相對有限的額外算力把達標時間壓縮數倍。

在跨出 AI 本業的生命科學早期藥物研發模擬中，研究團隊與合作夥伴測試抗體設計任務，結果 100 個代理組成的團隊僅花約一半時間，就達到 10 個代理團隊的預測抗體設計品質。然而報告也明確劃出界線：較大團隊的核心紅利是「縮短等待時間」，只要時間給得夠長，規模較小的代理團隊最終仍能追平大團隊的品質表現；換言之，擴編代理團隊買到的是研發週期與平行探索速度，而非單靠人海就能無限突破模型本身的能力天花板。

## 參考來源

- Anthropic 研究報告：[Evidence from scaling agents at Anthropic](https://www.anthropic.com/institute/scaling-agents)',
  'https://www.anthropic.com/institute/scaling-agents',
  timestamptz '2026-12-15 14:00:00+08'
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
  'Anthropic 與 OpenAI 罕見聯合聲明：未釋出模型發現網路密碼弱點，加速遷移後量子標準',
  'Anthropic 與 OpenAI 於 2026 年 12 月 5 日罕見發表聯合聲明，揭露雙方在測試未釋出前沿模型時分別發現現行網際網路密碼學的底層數學弱點；該發現不影響 NIST 後量子標準，兩家實驗室宣布提前至 2027 年上半年完成遷移。',
  '## 競爭對手聯手預警：前沿模型在釋出前發現密碼弱點

[Anthropic 與 OpenAI 於 2026 年 12 月 5 日發布罕見的聯合聲明](https://www.anthropic.com/news/joint-statement-cryptography)，揭露兩家實驗室過去幾個月在針對「尚未公開釋出」的內部模型進行能力與安全測試時，各自獨立在部分保護現行網際網路通訊與系統的密碼學機制中發現弱點。

兩家公司在聲明中刻意把邊界說清楚，避免引發過度恐慌：這批弱點存在於既有的底層數學結構之中，原本就一直存在，只是過去未被發掘；更重要的是，它們並未影響美國國家標準暨技術研究院（NIST）已經頒布的後量子密碼（PQC）標準，現階段也不會對一般大眾構成立即威脅。同時，聲明也特別澄清這批發現與 Anthropic 近期發表的格密碼（lattice cryptography）相關數學論文無關。

## 從政府通報到九大科技巨頭共同呼籲遷移

面對可能動搖網路基礎信任的研究發現，Anthropic 與 OpenAI 表示在確認問題後便迅速通報美國政府，並就揭露內容與時程展開密切協商，美國政府隨後在 12 月 2 日的官方公告中提及這項發現。

同一天，包括 Amazon、Anthropic、Apple、Cloudflare、Google、Meta、Microsoft、OpenAI 與 Oracle 在內的九家科技公司，也同步發表[支持遷移至後量子密碼的聯合聲明](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography)，表態力挺美國政府敦促各機構儘速導入 NIST 後量子標準演算法並加速汰換時程的指引。

由於後量子密碼標準建基於截然不同的數學難題，不會共享這次發現的結構弱點，Anthropic 與 OpenAI 在 12 月 5 日的聯合聲明中呼籲全體產業依循美國國家安全局（NSA）既有的技術指引進行防護升級。兩家實驗室更以身作則，宣布將自家內部系統遷移至後量子加密的目標時程，從原先規劃的「數年後」大幅提前至 2027 年上半年，核心關鍵系統還會更早完成切換。

## 為什麼要測試模型破解密碼，又為什麼不公開細節

這份聯合聲明也觸及 AI 安全圈長期爭論的核心問題：讓前沿模型測試密碼破解能力究竟是在保護網路，還是增加外洩風險。Anthropic 與 OpenAI 給出的立場非常明確——在模型釋出前先行測試密碼學能力，才能搶在惡意行為者之前替防禦方爭取修補與遷移窗口，這也是密碼學界歷來透過反覆攻防檢驗來建立系統信任的標準做法。

聲明特別引用圖靈獎得主、密碼學家 Shafi Goldwasser 當週發表的觀點強調，單方面放慢合法研究並不會阻止對手做出同樣的發現。而為了避免能力在準備就緒前外流，兩家公司同時採取了數項收緊措施：嚴格限制內部取得這批弱點發現的權限、調高最先進內部模型的資安防護等級，並明確決定不公開具體發現時間軸與數學攻擊方法；此外，雙方也已加強商用與內部模型的安全護欄，防止模型協助任何人開發針對主流密碼系統的新型攻擊工具。對企業資安團隊而言，這起事件釋出的訊號相當直接：後量子密碼遷移已不再只是防範未來量子電腦的長期議程，前沿 AI 加速數學與程式碼分析的能力正迫使整個網路基礎設施把換代時程往前拉近。

## 參考來源

- Anthropic 與 OpenAI 聯合聲明：[Joint statement from Anthropic and OpenAI on recent advances in cryptography](https://www.anthropic.com/news/joint-statement-cryptography)
- 九家科技企業聯合聲明：[Joint statement on transition to post-quantum cryptography](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography)',
  'https://www.anthropic.com/news/joint-statement-cryptography',
  timestamptz '2026-12-15 14:10:00+08'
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
  'Mistral 釋出多模態嵌入模型 Clipstral：1.24B 統一原生解析度影像、影片與長文檢索',
  'Mistral AI 於 2026 年 11 月 30 日以 Apache 2.0 授權釋出 1.24B 參數多模態嵌入模型 Clipstral，將原生解析度影像、影片與不限長度的 36 語文字映射到 1,024 維共享空間，拿下 4B 以下開源最強檢索成績。',
  '## 用一個 1.24B 模型解決開源多模態檢索的三大缺口

[Mistral AI 於 2026 年 11 月 30 日宣布](https://mistral.ai/news/mistral-multimodal-embed/)推出 Mistral Multimodal Embed（簡稱 Clipstral），並以 Apache 2.0 授權在 Hugging Face 公開模型權重、推論程式碼與技術報告，開發文件亦同步上線 [Mistral Docs](https://docs.mistral.ai/models/mistral-multimodal-embed)。這款模型將影像、影片與多語文字共同投射到一個 1,024 維共享向量空間，讓跨模態搜尋、零樣本分類與重複樣本篩選都能簡化成高速最近鄰查找。

過去開源嵌入模型在真實媒體庫裡常遇到三個瓶頸：第一，輸入圖片一旦放大或長寬比特殊便容易失真；第二，文字編碼器常把輸入截斷在 32 到 77 個 token 且幾乎只對英語有效，遇到整段商品規格、事故報告或非英語查詢就大幅退化；第三，許多模型根本不支援影片。Clipstral 就是為了把這三件事收進單一緊湊模型而設計。

## 原生解析度視覺塔與兩階段對比訓練

Clipstral 總計 1.24B 參數，由三個主要模組構成。影像端採用 409M 參數的視覺 Transformer（ViT），引入 2D 旋轉位置編碼（2D RoPE），能以任意原生尺寸與長寬比讀圖，並透過 max-pooling 聚合成單一向量；因訓練時涵蓋低到高原生解析度，模型沒有偏廢特定尺寸，實測在 224 至 1036 像素區間都能維持一致準確度。

影片端則加入 50M 參數的輕量時空編碼器：每一幀先各自經過同一顆 ViT 抽取特徵，再交由帶有 3D 旋轉位置編碼的 4 層 Transformer 聯合注意所有影格的所有 patch，讓跨幀空間位置互動，算力開銷遠低於在整條網路貫穿全時空注意力。文字端採用 783M 參數的因果式 Transformer，搭配 131k 詞彙表的多語分詞器且不設固定上下文截斷上限，從最後一個 token 擷取語意表示後線性映射至 1,024 維共享空間。訓練採兩階段對比學習：先以圖文配對訓練視覺與文字塔，再從頭對齊影片時空編碼器並以圖文、影音混合微調全模型；Mistral 指出影片訓練階段不僅未傷害影像成績，反而進一步拉高影像任務表現。

## 基準成績、延遲與地端落地方式

在統一協議下，團隊將 Clipstral 與 PE-Core L/G、MetaCLIP 2 H/bigG、SigLIP2、TIPSv2、VideoPrism、EmbeddingGemma 2、C-RADIOv4 及 Qwen3-VL-Embedding 2B/8B 等共 14 款開源編碼器對比，涵蓋 37 項影像與影片檢索及分類基準。Clipstral 在 4B 以下開放模型拿下最強影像與影片檢索成績，沒有更小模型能同時在兩者之檢索和分類勝出；更大模型僅 8B 的 Qwen3-VL-Embedding（檢索）與 2B/8B 版本（影片分類）及 PE-Core-G（影像分類）更高。

針對長描述與多語查詢，Clipstral 在 DOCCI、ActivityNet、PVD 與 DiDeMo 長文檢索組合居 4B 以下第一；於 36 語 XM3600 基準達全語言 59.7 R@1，35 種非英語平均與英語相當（59.7 對 57.8），數款英語導向基線在非英語則跌破 15 R@1。在單張 NVIDIA H200、bfloat16 搭 `torch.compile`、448 px（影片 16 幀）batch-1 實測中，四組任務均處於準確度與延遲的 Pareto 前緣；企業只需單張 H100 或 H200 即可在地端或 VPC 部署，並可透過 Mistral Forge 微調專屬資料。

## 參考來源

- Mistral AI 官方部落格：[Introducing Mistral Multimodal Embed](https://mistral.ai/news/mistral-multimodal-embed/)
- Mistral 官方模型文件：[Clipstral | Mistral documentation](https://docs.mistral.ai/models/mistral-multimodal-embed)',
  'https://mistral.ai/news/mistral-multimodal-embed/',
  timestamptz '2026-12-15 14:20:00+08'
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
  'NVIDIA GTC 華府大會擴大開源版圖：Nemotron 4 家族、8B 決策路由與企業風險評測',
  'NVIDIA 於 2026 年 12 月 1 日 GTC 華府大會發布 Nemotron 4 開放模型家族藍圖與 8B 決策路由模型 Nemotron 3.5 Decision，同步推出 Model Risk Bench 及橫跨生技、金融、機器人與自主移動的垂直產業模型。',
  '## Nemotron 4 家族鎖定長程代理吞吐瓶頸

[NVIDIA 於 2026 年 12 月 1 日 GTC Washington, D.C. 發布的新聞稿](https://nvidianews.nvidia.com/news/nvidia-open-models-advance-frontier-for-enterprises-and-industries)擴大企業級開放模型布局，核心訴求是讓組織能在自有基礎設施地端部署與後訓練模型，兼顧敏感資料主權與代理效率。

旗艦主軸為開放權重多模態家族 Nemotron 4，專為長程寫程式與企業知識代理設計，採新架構於上下文拉長時維持高吞吐並讓單 GPU 服務更多用戶。系列首發 Nemotron 4 Super 預定 2027 年初推出，隨後為 Ultra 與 Lightning，Super 在程式、數學與多語基準可達同級最高 5 倍吞吐效率；CrowdStrike、Microsoft、Rockwell Automation 與 Salesforce 以內部資料後訓練 Nemotron 模型，回報準確率最高升 60%、推論最快 3 倍。Nemotron Coalition 除原有 Baseten、H Company、Mistral、NAVER、Nous Research 與 Perplexity，新增資安夥伴 ReversingLabs 與 Veracode，以及 Applied Compute、Cartesia、Cognition、Databricks、Inferact、RadixArk 共同貢獻軌跡與訓練資源。

## 8B 決策模型與 Model Risk Bench 補齊治理

NVIDIA 同時發表預定 12 月中釋出的 80 億參數（8B）後訓練決策模型 Nemotron 3.5 Decision，負責在多模型系統前端執行工單分類、工具／模型選擇、合規檢查與升級決策，兼顧速度與成本。治理面則聯合 Microsoft、Cisco、Hugging Face、MITRE、Alice、Gray Swan、Reflection、Scale AI 與 Open Secure AI Alliance 推出 Model Risk Bench，涵蓋資安、資料保護、內容安全、人機互動與偏見評測，供企業後訓練緩解後重測，Artificial Analysis 亦將 Safety Index 對齊企業風險分類架構；客製模型可封裝為 NIM 微服務上線 Red Hat AI Factory with NVIDIA 等平台。

## 生技、金融、機器人與自主移動模型齊發

NVIDIA 並更新四條垂直開放模型線，於 Hugging Face 與 OpenRouter 等平台提供：

- CodonFM 5B：與 Arc Institute 於 BioNeMo 合作釋出，規模較前代 1B 擴大五倍，解析驅動癌症與疾病的 RNA 同義突變，Therna Biosciences 用於設計個人化藥物與 CAR-T、抗體及疫苗。
- Kumo Structured 與 Kumo Transaction：把結構化交易與業務資料轉為可自訓預測模型，DoorDash、Expedia Group 與 PayPal 用於支付失敗、第一方詐欺偵測及需求預測。
- GR00T 2：建基於 NVIDIA Cosmos 的世界動作模型，從人類影片與手持示範跨機體遷移操作技能，結合 API 推理代理做步驟拆解與異常恢復後，三款玩具組裝成功率達 97% 以上（未接為 71%–84%），正由 Nexuni、Foxconn 與 Siemens 測試。
- Alpamayo 2 Edge：20 億參數模型結合學習式路由器的 MoE 配方擴至越野與停車，Caterpillar、Windmill AI、Serve Robotics、PORT 與 Quantum Systems 正評估導入。

## 參考來源

- NVIDIA 官方新聞稿：[NVIDIA Open Models Advance Frontier for Enterprises and Industries](https://nvidianews.nvidia.com/news/nvidia-open-models-advance-frontier-for-enterprises-and-industries)',
  'https://nvidianews.nvidia.com/news/nvidia-open-models-advance-frontier-for-enterprises-and-industries',
  timestamptz '2026-12-15 14:30:00+08'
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
  '英國 CMA 下達臨時禁令：要求 Meta 開放 WhatsApp 讓競爭對手 AI 代理繼續運作',
  '英國競爭與市場管理局（CMA）於 2026 年 12 月 14 日依競爭法對 Meta 下達具約束力的臨時措施指令，要求 Meta 在反壟斷調查期間維持競爭對手 AI 助理與代理在英國 WhatsApp 的接取與既定商業條款。',
  '## 正式立案五天即動用臨時措施急踩煞車

[英國競爭與市場管理局（CMA）於 2026 年 12 月 14 日發布新聞稿](https://www.gov.uk/government/news/cma-orders-meta-to-allow-rival-ai-agents-access-to-whatsapp)並更新[案件專頁](https://www.gov.uk/cma-cases/suspected-abuse-of-a-dominant-position-by-meta-in-relation-to-its-treatment-of-third-party-ai-assistants-and-agents-on-its-whatsapp-platform-in-the-uk)，依據《1998 年競爭法》第 35 條向 Meta 下達具約束力的臨時措施指令（interim measures directions），要求 Meta 在反壟斷調查期間維持第三方 AI 助理與代理在英國 WhatsApp 的接取。

CMA 先於 12 月 9 日依《1998 年競爭法》第二章（禁止濫用支配地位）立案並告知擬採臨時措施，僅五天後即正式落槌。CMA 關切 Meta 疑似禁止第三方 AI 助理與代理透過 WhatsApp 與用戶互動（包含既有已運作服務），同時在平台上讓自家 Meta AI 與 AI 代理 Meta Muse 享有顯著位置；執行長 Sarah Cardell 表示，面對 Meta 即將移除競爭對手的迫切威脅，CMA 必須迅速介入以防 AI 代理剛進入市場時便失去競爭與用戶選擇。

## 條款鎖定立案前一日，違規最高罰全球營收 5%

依臨時措施指令，Meta 必須讓競爭對手的 AI 助理與代理繼續向英國 WhatsApp 用戶傳訊，且條款、條件及收費不得遜於 2026 年 12 月 8 日（立案通知前一日）WhatsApp Business Platform 適用於其他企業的條件。依該法第 35A 與 35B 條，若無合理理由違反指令，可處高達全球總營業額 5% 的固定罰款、每日全球營業額 5% 的按日罰款或兩者併罰；措施將在調查期間持續檢視，必要時可變更或撤銷。

## 監管布局與無罪推定程序界線

此案屬於 CMA 推動英國 AI 代理市場競爭與消費者保護計畫的一環。CMA 已於 2026 年 11 月說明消費者保護法如何適用於 AI 產品，並與英國資訊專員辦公室（ICO）聯合向考慮使用 AI 代理或聊天機器人（點名 Meta Muse）的民眾發布提醒。CMA 亦明確重申：正式調查才正評估 Meta 是否具支配地位以及行為是否構成第二章濫用，此次臨時措施旨在保全市場競爭狀態，並不預斷最終違法結論。對 AI 開發團隊而言，這道命令也為通訊平台守門人與自有代理的界線立下了明確的監管先例。

## 參考來源

- 英國政府官方新聞稿：[CMA orders Meta to allow rival AI agents access to WhatsApp](https://www.gov.uk/government/news/cma-orders-meta-to-allow-rival-ai-agents-access-to-whatsapp)
- 英國 CMA 案件公開頁：[Suspected abuse of a dominant position by Meta in relation to its treatment of third-party AI assistants and agents on its WhatsApp platform in the UK](https://www.gov.uk/cma-cases/suspected-abuse-of-a-dominant-position-by-meta-in-relation-to-its-treatment-of-third-party-ai-assistants-and-agents-on-its-whatsapp-platform-in-the-uk)',
  'https://www.gov.uk/government/news/cma-orders-meta-to-allow-rival-ai-agents-access-to-whatsapp',
  timestamptz '2026-12-15 14:40:00+08'
);

commit;
