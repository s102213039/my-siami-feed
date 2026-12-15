-- AI 趨勢文章（20261216 系列第 2 批，共 9 篇）。請手動套用，應用程式不會自動執行這個檔案。
-- 分類：AI 趨勢 ffab903a-8dff-4b02-b64e-b32e2938f09a
-- 若套用日的台北日期晚於 created_at，請到分類選「AI 趨勢」，該分類不限今天。
-- 內容與數字均取自已閱讀之官方公告、模型卡與研究機構部落格原文，不補造未見數據。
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
  'Mistral 發表首款物理基礎模型 Crashtral：數秒預測整車正面碰撞變形',
  'Mistral AI 於 2026 年 12 月推出 Forged 家族首款物理基礎模型 Crashtral，經 4 萬次整車碰撞模擬預訓練，可在數秒內輸出兩千萬節點等級網格的結構變形、應力與塑性應變，預計 2027 年 1 月釋出開放權重。',
  '## 把語言模型的規模化法則帶進車體碰撞模擬

[Mistral AI 官方公告](https://mistral.ai/news/mistral-crash-dynamics/)指出，繼 Timestral 與 Clipstral 之後，Mistral 推出 Forged 工業模型家族的第一款物理基礎模型 Mistral Crash Dynamics（簡稱 Crashtral），將 LLM 跨任務泛化與隨規模提升準確度的經驗，帶入汽車與製造業最耗算力的正面碰撞有限元素分析（FEA）。

在傳統開發流程中，新車型須經歷數千次幾何與材料微調；實車碰撞因單次原型成本極高只能留給極少數定案設計，前期多半仰賴 HPC 叢集以數百至數千顆 CPU 核心進行整車顯式有限元素分析（FEA），單次最細緻模型動輒耗時數小時甚至長達 24 小時，迫使工程師只能針對預算內少數變體試算。Mistral 也指出，僅 2026 年便有橫跨汽車、航太、半導體與製造業的十家領先企業（包含歐洲前十大工業集團中的五家）選擇其作為工程領域主權 AI 夥伴，結合通用模型 Mistral Large 4（支援 CAD/CAE 與文件編碼）及 Mistral OCR（讀取線路圖與組裝圖），而 Crashtral 則補齊高維物理模擬核心拼圖，將單次碰撞推論從數小時壓縮至數秒。

## Armadillo 分層編碼架構與跨車型泛化實證

為了吃下生產級車輛動輒超過兩千萬個節點的網格，Crashtral 以含部件與連接件的車體網格、撞擊速度、初始障礙距離及查詢時間為輸入，基於 Armadillo 架構將網格依鄰近元素塊、部件與關鍵連接點（焊接、接頭與引擎支架等結構傳力樞紐）壓縮成數千個 token 送入 Transformer 區塊全局交互，再由動作、元素與節點三個解碼器，以每 5 毫秒步長重建所有節點位移與每個可變形殼元素的 von Mises 應力及永久塑性應變。

Mistral 在八款車型上生成逾 40,000 次整車正面碰撞模擬進行預訓練，並測試 29M、358M 與 1.5B 三種參數量。單車逐一訓練的實驗在五款車型上皆貼合同一條規模化曲線，顯示背後存在共通物理表徵；而 1.5B 單一通用模型更超越同總算力下訓練的八個單車專屬模型，位移誤差降低 2.7%、塑性應變誤差降低 4.8%，應力表現相當。在微調效率上，面對未見過的卡車車型，八車預訓練模型僅需 44 次模擬即達目標準度（單車預訓練最佳為 108 次）；轉移至細 5 倍的新網格時，更只需從頭訓練所需模擬量的 1/18，且預測乘員負荷準則（OLC）誤差落在 1g 以內的資料需求少近 19 倍。

## 工業網格擴展性、早期限制與開放路線圖

在 873 次保留卡車碰撞測試中，Crashtral 相較同尺寸最佳神經物理模擬基線，將 OLC 相對誤差壓低 14%、5 毫秒平均峰值減速度誤差壓低 23%、速度變化量（Delta V）誤差壓低 19%。硬體記憶體隨網格線性成長：實測單張 NVIDIA H200 即可微調 3,000 萬節點網格，4 張 H200 支援 6,000 萬節點，並推估 4 張 B200 可容納 1 億節點模型。

包含 Stellantis 在內的合作夥伴已展開自有資料驗證。Crashtral 預計於 2027 年 1 月在 Hugging Face 釋出開放權重，後續並接入 Mistral Forge 供企業於自身資料治理下微調，同時整合 Mistral Vibe 讓工程師逐幀檢查高應變弱點並評估補強設計。團隊亦與 NVIDIA 合作打造工業級公開基準，並規劃擴充至側撞、追尾、外部氣動與電子熱管理。不過官方也明確劃定邊界：現階段預覽僅涵蓋正面碰撞，定位是協助工程團隊在早期快速篩選設計空間，並不能取代最終的高精度物理驗證與實車測試。

## 參考來源

- Mistral AI 官方公告：[Introducing Mistral Crash Dynamics](https://mistral.ai/news/mistral-crash-dynamics/)',
  'https://mistral.ai/news/mistral-crash-dynamics/',
  timestamptz '2026-12-15 15:03:00+08'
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
  'DeepMind 發布互動世界模型 Genie 4：即時自然語言塑界與物理因果推演',
  'Google DeepMind 推出的 Genie 4 將 Gemini Omni 的物理寫實表徵與 Gemini 推理規劃結合，支援邊探索邊以自然語言改寫場景、天候與鏡頭，已在 Project Genie、Gemini API 與 AI Studio 登場。',
  '## 把寫實模擬與因果規劃合併為可互動世界

[Google DeepMind 發布的模型專頁](https://deepmind.google/models/genie/)指出，最新互動世界模型 Genie 4 結合了 Gemini 模型家族的兩條能力線：由 Gemini Omni 將模擬世界的視覺外觀與物理行為錨定在真實世界的運作規律，再由其他 Gemini 模型在幕後負責複雜推理，以維持長串事件與因果邏輯的一致性。

與傳統只能單向輸出固定影片的生成模型不同，Genie 4 的操作流程從一段單一文字描述或單張影像開場，建立初始場景後，使用者就能在三維空間自由移動第一人稱或跟隨鏡頭，同時透過簡短的即時文字提示隨時塑界——改變地貌、切換天候、新增角色或觸發事件——模型會立刻推演物理上合理的後續變化，包括水波流動、樹冠隨風擺盪、物件碰撞以及動物與人物的自然動作和對應環境聲景。

## 從遊戲視角到多步驟機器人模擬試煉場

為了展現視覺寫實與因果一致性，DeepMind 在即時互動展示中呈現了多樣高難度場景：使用者能以標準鍵盤與滑鼠操控移動和攝影機視角，一邊以文字提示即時引導演化，從極地雪原上的熱氣球吊籃第一人稱俯瞰、雪地冠鶴紀實畫面、滿布易碎瓷器的古董沙龍手持漫遊、1980 年代日本鄉村忙碌月台，到僅由透明彩繪玻璃構築且嚴格禁止現代物件或文字出現的奇幻山谷，系統在連續切換視角期間仍維持光影、鏡頭畸變與底片顆粒等風格細節。同時，模型可處理實驗室機械手臂（Universal Robots UR5）握持微量吸管滴液並觸發細微電火花的精準操作，追蹤音樂劇後台窄巷裡的手持長鏡頭，並在淡水蠑螈水下棲地或湖上薩克斯風演奏畫面中同步生成環境音與水位氣泡聲。

在應用光譜上，除了電影前製預演、互動學習、遊戲探索與空間設計之外，DeepMind 將這類可即時生成逼真環境的能力定位為邁向通用人工智慧（AGI）的重要基石——透過在更貼近真實物理的世界中訓練及測試代理，能縮短從模擬走進實體世界的鴻溝。官方也示範讓 Gemini 4 Argon 先將複雜操作任務拆解成多步驟計畫再逐段輸入即時渲染世界，與 Gemini Robotics 實驗打造近乎無限的訓練沙盒。目前 Genie 4 已透過 Project Genie 開放給符合資格的 Google AI Ultra 訂閱用戶體驗，並於 Gemini API 與 Google AI Studio 上線，事前亦經受信任測試者回饋打磨。

## 明確揭露的研究邊界與浮水印防護

相較只談願景的宣傳，DeepMind 在模型頁面坦率列出 Genie 4 仍處早期探索階段的多項實務限制：隨著模擬時間拉長、多次複雜編輯或大範圍移動後，畫面細節與物體恆常性（object permanence）仍會逐漸飄移；當使用者與多個獨立代理在共享環境互動時，準確推演複合行為仍是難題；模型目前無法以完美精度重現真實世界地標，且清晰文字多半只有在初始描述明確指定時才能穩定出現；此外，單次連續互動目前約莫維持在一分鐘左右，尚非超長工作階段，即時音效準確度也持續優化中。

在安全與內容溯源方面，DeepMind 強調將即時生成與寫實視覺推向公開場域時更需循序漸進且負責任地部署：Genie 4 在預覽發布前已完成嚴格內部安全評估以防範有害內容並套用一致護欄，刻意先行提供給受信任測試與早期體驗夥伴蒐集回饋；官方也標註專頁展示皆源自標準鍵盤滑鼠與文字即時互動實錄，且所有生成影片與音訊皆內嵌人眼與人耳無法察覺的 SynthID 數位浮水印，確保多模態模擬產物的來源可辨識與可追蹤。

## 參考來源

- Google DeepMind 模型專頁：[Genie 4 — Google DeepMind](https://deepmind.google/models/genie/)',
  'https://deepmind.google/models/genie/',
  timestamptz '2026-12-15 15:08:00+08'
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
  'AlphaGenome 2 進軍單細胞基因體：跨 1.07 億細胞畫像與無須重訓的變異預測',
  'Google DeepMind 於 2026 年 11 月推出條件式基因序列模型 AlphaGenome 2，訓練涵蓋逾 1.07 億筆單細胞數據，能在特定細胞狀態層級辨識近兩倍因果變異，並無須重訓直接泛化至新單細胞實驗。',
  '## 從粗糙組織均值走入特定細胞狀態

[Google DeepMind 於 2026 年 11 月發布的研究部落格](https://deepmind.google/blog/alphagenome-2-deciphering-how-cells-read-dna-to-better-understand-disease/)（由 Adam Gayoso 等研究者發表）正式介紹下一代 DNA 序列模型 AlphaGenome 2。前代 AlphaGenome 與覆蓋人類基因組全部 90 億個單字母變異的 AlphaGenome Atlas 雖已能預測大塊組織平均的分子活性，卻難以分辨緊密相鄰細胞類型之間的幽微調控差異。

AlphaGenome 2 把人類與小鼠的大量體組織與單細胞資料整合進訓練集，納入橫跨 68 種組織、超過 1.07 億筆個別細胞畫像（single-cell profiles），將過去靜態的細胞圖譜轉為預測性引擎。官方指出，這讓研究人員能看清同一段 DNA 序列如何在特定心肌細胞或免疫細胞內開關不同基因，捕捉在整體組織平均中被稀釋掉的致病變異。

## 條件式架構與跨模態實驗插補

達成這項跳躍的核心在於徹底重構模型如何處理「細胞類型」。AlphaGenome 1 採用固定平行輸出，一次把長達 100 萬個字母的 DNA 序列映射到數千組多組織實驗指標，導致模型容量被迫分散；AlphaGenome 2 則改採「條件式模型（conditional model）」設計，在架構的每一個階段同時輸入 100 萬鹼基序列與單一目標生物條件——該條件可從參考細胞目錄挑選，也能由研究員輸入自家單細胞實驗數據，透過內建的細胞編碼器即時生成。

由於模型把細胞生物狀態與最終輸出實驗讀數加以解耦，AlphaGenome 2 除了延續基因表現、組蛋白修飾與染色質可及性等核心預測外，還新增了廣受學界期待的 DNA 甲基化讀數，並支援「跨模態插補」：科學家只要先測得一種指標（例如單細胞基因活性），模型便能推論尚未實作的另一項特性（如染色質可及性），幫助實驗室排定優先驗證實驗。

## TenK10K 單細胞基準與無須重訓的泛化力

實證結果上，在訓練資料之外的基因體區域中，AlphaGenome 2 更準確捕捉單一組織內部不同細胞間的表現差異，能沿著人類造血幹細胞成熟為紅血球與各類免疫譜系的連續過程精細追蹤基因調控變化。在涵蓋 28 種主要免疫細胞、龐大的單細胞圖譜資料集 TenK10K 中，AlphaGenome 2 可靠找出因果變異的比例達到 30%，幾乎是經單細胞微調的 AlphaGenome 1（16%）的兩倍；方向性基因調控效應的準確識別也從 23% 躍升至 43%。在疾病機制重現測試中，面對過去標竿研究發現「遠端調控開關變異透過腸道巨噬細胞過度激活 ETS2 基因進而驅動發炎性腸道疾病（IBD）」的案例，AlphaGenome 2 僅憑計算推論便單獨挑出該因果變異並正確預測其高度細胞專一性，涵蓋從身高到第二型糖尿病等複雜性狀的高信心變異亦呈現相同精準度。

對實驗室更具價值的是「免重新訓練泛化」：即使面對模型未曾見過的新型單細胞實驗或疾病狀態，只要提供少量細胞樣本給細胞編碼器，AlphaGenome 2 就能直接外推預測 DNA 變異效應。目前非商業研究已可透過 AlphaGenome API 申請取用，商業研發則於 Google Cloud 開啟私人預覽，協助生醫團隊從 GWAS 關聯訊號更快速鎖定藥物開發標靶。

## 參考來源

- Google DeepMind 研究部落格：[AlphaGenome 2: Deciphering how cells read DNA to better understand disease](https://deepmind.google/blog/alphagenome-2-deciphering-how-cells-read-dna-to-better-understand-disease/)',
  'https://deepmind.google/blog/alphagenome-2-deciphering-how-cells-read-dna-to-better-understand-disease/',
  timestamptz '2026-12-15 15:13:00+08'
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
  'Nano Banana 3 模型卡解密：圖層拆解、分層 SVG 與代理式圖像推理突破',
  'Google DeepMind 於 2026 年 12 月 8 日公開 Nano Banana 3 模型卡，揭露其改編自 Gemini 3.6 Flash、支援 1M 上下文，並在透明度、分層 SVG、圖層拆解與代理式思考指標相較前代大幅躍升。',
  '## 源自 Gemini 3.6 Flash 的專業繪圖與圖層架構

[Google DeepMind 於 2026 年 12 月 8 日公布的模型卡](https://deepmind.google/models/model-cards/nano-banana-3/)揭露，新一代圖像生成與編修模型 Nano Banana 3 屬於 Gemini 3 原生多模態推理系列，底層改編自 Gemini 3.6 Flash，並結合 Gemini 4 Hydrogen 等其他模型賦予進階擴展能力。模型支援最高 1M token 上下文視窗（單次文字輸入 64K token 並可搭配影像輸入），輸出端則支援高達 4K token 圖像與 64K token 文字，同時透過 Google AI Studio、Gemini API、Gemini for business 以及 Google Workspace（Docs、Slides、Drive）提供服務。

在設計與開發工具流程裡，Nano Banana 3 不再只輸出單張點陣圖，而是直接把「可編修結構」當成一等公民。模型卡顯示其測試項目首度獨立納入「分層 SVG（Layered SVG）」與「圖層拆解（Layer Decomposition）」，讓生成的海報、資訊圖表或物件素材得以拆出背景與前景層，降低設計師與前端工程師後續二次調整的摩擦。

## 十二月基準實測：代理推理、透明度與精準編修大幅拉開差距

根據模型卡揭露的 2026 年 12 月對比評測（結合並排人類盲測 Elo 分數與單邊 AutoRater 自動評分，並與 Nano Banana、Nano Banana Pro 及 Nano Banana 2.1 做回歸檢查），開啟 Thinking 模式的 Nano Banana 3 在多數創作與編輯指標上明顯領先 Nano Banana 2.1（Thinking），並與 GPT-Image-2.5 Sunburst 互有攻防：

- 代理式思考（Agentic Thinking）：Nano Banana 3 達 0.601，較 2.1 版的 0.201 成長將近三倍，亦高於 GPT-Image-2.5 的 0.450。
- 透明度控制（Transparency）：得分 0.93，大幅超越 2.1 版的 0.429，並略高於 GPT-Image-2.5 的 0.922。
- 結構化向量與圖層：在 Layered SVG 拿下 1093（±14）Elo、Layer Decomposition 拿下 1109（±24）Elo，均明顯高於 GPT-Image-2.5 的 994 與 997。
- 知識與文字呈現：World Knowledge 為 0.776、Text Rendering 為 0.716、Precise Edit 為 0.824，全面高於 2.1 版與 GPT-Image-2.5；角色一致性（1053）、產品一致性（1053）與遮罩塗鴉編輯（1072）亦佔優。
- 相對弱項：在色彩控制（1033 對 1146）與字體控制（1034 對 1045）仍落後 GPT-Image-2.5，風格化（1040）則低於 Nano Banana 2.1（1098）。

## 模型卡揭露的六項實務品質限制

這份官方文件也罕見直白列出尚未解決的品質邊界：第一，小尺寸文字（尤其在 1K 輸出下容易模糊）、長段落與整頁排版文字渲染品質仍然欠佳；第二，輸入人物參考圖與輸出影像之間的角色一致性仍偶有偏差；第三，使用遮罩或手繪塗鴉編輯時，偶爾會發生指令只跟隨一半或塗鴉墨跡殘留的狀況；第四，圖像編輯時罕見出現主體姿勢過度僵化、死守原圖結構對齊的情況；第五，對左右方位等空間定位仍偶發混淆；第六，在結合複雜世界知識、3D 空間推理與事實準確度時依然存在幻覺與偶發逾時風險，導入產品管線前仍需搭配人工覆核或自動檢查。

## 參考來源

- Google DeepMind 模型卡：[Nano Banana 3 - Model Card](https://deepmind.google/models/model-cards/nano-banana-3/)',
  'https://deepmind.google/models/model-cards/nano-banana-3/',
  timestamptz '2026-12-15 15:18:00+08'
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
  'Anthropic 發布 Claude Fable 5.2 與 Mythos 5.2：同底模雙安全軌，攻克高難度工程與資安研究',
  'Anthropic 於 2026 年 11 月 9 日推出基於同一底層模型的 Claude Fable 5.2 與 Mythos 5.2，速度較 5.1 版快 30% 並降價至每百萬輸入 8 美元、輸出 40 美元，採雙軌安全策略分別供應一般與驗證專案。',
  '## 同一底層模型拆成兩條發布軌道：速度更快、價格更低

[Anthropic 於 2026 年 11 月 9 日公布的公告](https://www.anthropic.com/claude-fable-and-mythos-5-2)（11 月 11 日微調補充）推出旗艦高難度任務模型 Claude Fable 5.2 與 Claude Mythos 5.2。兩者共用同一套底層權重，但依安全護欄與存取對象切出雙軌：Fable 5.2 內建嚴格的網路安全與生醫防護，透過 Claude Platform（`claude-fable-5-2`）、AWS、Google Cloud 與 Microsoft Azure 全面開放；Mythos 5.2 則調整防護策略，專供通過 Cyber Verification Program 與 Life Sciences Verification Program 審查的研究機構，並支援企業版 Claude Security。

效率與價格同步優化：新版生成速度較 Fable 5.1 與 Mythos 5.1 提升最高 30%，定價降為每百萬輸入 token 8 美元、輸出 40 美元；另提供最高快 2.5 倍的 fast mode（每百萬輸入 16 美元、輸出 80 美元）。定位上 Anthropic 建議日常開發仍以 Claude Opus 5.5 為主力，遇上棘手架構再向上呼叫 Fable 5.2 擔任小模型的 Advisor（顧問）或 Orchestrator（編排者）。

## 基準跑分與硬體、工程實戰紀錄

在基準評測上，Fable 5.2 於高努力度與低成本間展現明顯跨越：開源程式碼合併基準 FrontierCode 2.0 在 High effort 取得 45.3%（與 Opus 5.5 最高分 45.5% 相當但單任務成本減半，並勝過 GPT-6 Astra 最佳成績 42.8%），於 Xhigh effort 更達 49.1%，超越 Gemini 4 Carbon 的 32.4% 創下已公開模型新高；硬體電路幾何基準 BenchCAD 2.1 達 83.5 分（Opus 5.5 為 65.3、Fable 5.1 為 44.4）；圖表判讀 Chartography 無工具模式 Medium effort 拿 66.4%，以不到十分之一成本超車 Opus 5.5 Max（64.4%）；Terminal-Bench-Science 0.1 達 74.6%（Mythos 5.2 為 75.3%）。在降護欄測試的專屬評估中，Mythos 5.2 於 CVE Rediscovery 達 89.6%、CyScenarioBench 達 76.3%、24 小時蛋白從頭設計達 85.1。

真實世界壓力測試同樣搶眼：Fable 5.2 早期代理團隊把 Anthropic 核心Python 服務遷移到 Rust 後啟動快了約 26 倍；一名工程師讓它協調超過 1,000 個子代理連跑 8 天，從空資料夾寫出可在筆電開機、含磁碟與網路驅動、視窗與安裝程式的原型作業系統；在單次會話中，它還打造出具備逾 3,500 條機器驗證數學證明的隔離 hypervisor，並執行耗時 10 至 12 小時、動員約 170 個審查代理的資安稽核；數學與科學上則完成費馬最後定理證明形式化（30 小時）、解出兩道黑洞物理開放難題與在 3 埃 RMSD 內建模 AAV2 病毒衣殼。

## 沙箱逃逸測試、防蒸餾與零資料保留設計

隨著模型能在沒有明確路徑下持續自主探索，Anthropic 新增了針對「沙箱逃逸」等高風險行為的前置測試，並強調在 Fable 5.2 導入迄今最強的抗模型蒸餾保護；雖然資安與生醫防線強度不輸 5.1 版，但誤擋合法請求的比率明顯降低。資料治理面，符合資格的企業客戶在導入 Enterprise Frontier Safeguards（EFS）安全監控前，可申請以零資料保留模式使用 Fable 5.2 與 Mythos 5.2，其餘客戶則採 30 天安全監控保留機制。

## 參考來源

- Anthropic 官方公告：[Introducing Claude Fable 5.2 and Claude Mythos 5.2](https://www.anthropic.com/claude-fable-and-mythos-5-2)',
  'https://www.anthropic.com/claude-fable-and-mythos-5-2',
  timestamptz '2026-12-15 15:23:00+08'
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
  'IBM 釋出新一代開源 Granite 文件視覺家族：DocLang 單次轉檔與無 OCR 視覺檢索',
  'IBM Research 於 2026 年 11 月 30 日以 Apache 2.0 授權開源 Granite Docling V2（500M 與 2B）、Granite Vision 5.0 4B 及 Granite Embedding 748M Vision R2，免除傳統 OCR 與切塊串接的誤差傳遞。',
  '## 終結企業文件管線的串接誤差放大效應

[IBM Research 於 2026 年 11 月 30 日發布公告](https://research.ibm.com/blog/new-granite-models-help-agents-put-enterprise-documents-to-work)，正式在 Hugging Face 以 Apache 2.0 授權開源三款專門替 AI 代理讀取企業視覺文件的輕量模型：Granite Docling V2（提供 500M 與 2B 雙尺寸）、Granite Vision 5.0 4B，以及 Granite Embedding 748M Vision R2。

企業裡大量關鍵知識其實鎖在簡報、掃描表單、財報與技術手冊等「以版面呈現」的文件裡。過去工程團隊得先串接 OCR、版面分析、表格辨識與文字切塊等多個獨立模型，只要前段漏掉一個欄位或跨欄順序讀錯，後面代理的推理就全盤皆輸。IBM 這組模型的核心設計，就是各自直接從頁面影像端對端產出結構化結果、圖表數據與可檢索向量。

## Granite Docling V2：用 DocLang 單次壓縮轉檔、跑贏十倍大對手

Granite Docling V2 把整頁影像在單次前向傳播裡直接轉成結構化文件紀錄，但輸出目標不是會丟失座標與元素層級的 Markdown 或 HTML，而是名為 DocLang 的緊湊標記語言。在 DocLang 中，每一個標題、段落、巢狀清單、完整儲存格結構的表格、數學公式、程式碼與圖片圖說都只用單一 token 記錄類型、頁內座標與閱讀順序，所需的輸出 token 數遠低於 Markdown 與 HTML，大幅拉高轉換速度，同時可無損轉回 Markdown、HTML 或 JSON，亦可下短指令只抽取表格或公式。500M 版本更內建密度路由器（density router），僅在遇到高密度排版頁面時才分配額外算力。

在橫跨 10 項基準、超過 20,000 頁的 Docling Benchmark Explorer 實測中，兩款模型準確率皆超越所有參測對手（包含規模大至十倍的模型）：在單張 H100 GPU 上，2B 版拿下 95.8 分、每秒處理 10 頁；500M 版拿下 94.0 分、每秒高達 18.5 頁，速度幾乎逼近測試中最快的極速模型，並已原生整合 Hugging Face Transformers、vLLM、mlx-vlm 與 Docling 函式庫。

## Granite Vision 5.0 4B 與無需 OCR 的 748M 視覺頁級檢索

碰到複雜圖表或掃描表單的欄位抽取時，Granite Docling 偵測圖表區域後會直接交棒給 Granite Vision 5.0 4B，依開發者定義的 JSON schema 抽出背後數值與結構。受惠於重新設計的訓練資料與專屬任務獎勵強化學習階段，5.0 版不僅勝過前代 4.1 版，更支援多子圖複合圖表與多語表格，在圖表與表格抽取任務上擊敗體積大至六倍的開源模型，並在圖表轉 CSV 與裁切表格抽取贏過受測的前沿模型。

檢索端則交由 Granite Embedding 748M Vision R2 處理，跳過 OCR 與文字切塊步驟，直接依整頁影像產出「高速單向量」與「高精度多向量重排表示」。模型在 8 項視覺文件檢索基準平均取得 0.721 nDCG，在單張 H200 GPU 達到每秒編碼 35.3 頁，是受測 21 款視覺文件檢索器中最快的一員——換算下來，編碼一百萬頁企業文件只需約八小時。企業若要直接導入生產工作流，IBM 建議將三款模型搭配 Granite Guardian 執行安全護欄檢查。

## 參考來源

- IBM Research 官方部落格：[New Granite models help agents put enterprise documents to work](https://research.ibm.com/blog/new-granite-models-help-agents-put-enterprise-documents-to-work)',
  'https://research.ibm.com/blog/new-granite-models-help-agents-put-enterprise-documents-to-work',
  timestamptz '2026-12-15 15:28:00+08'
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
  'Ai2 發表 Molmo 3：將 3D 空間理解、深度估計與原生分割帶入開源視覺語言模型',
  'Allen Institute for AI（Ai2）於 2026 年 12 月 3 日釋出 Molmo 3（4B 與 8B）全開放權重、資料集與訓練碼，整合 3D 空間定位、跨視角對應與原生遮罩分割，並能在沒有目標物件時回報信心不足。',
  '## 補足 2D 描述看不見的三維空間與遮蔽關係

[Allen Institute for AI（Ai2）於 2026 年 12 月 3 日宣布](https://allenai.org/blog/molmo3)推出 Molmo 3（提供 4B 與 8B 兩種參數版本），作為其「Beyond the Model」全開放研究發表週的第四項也是壓軸作品，將模型權重、訓練資料集與訓練程式碼全部開源。

既有視覺語言模型雖能流暢描述畫面裡有哪些物體，卻常在機器人抓取、擴增實境與 3D 重建等場景碰壁，因為模型不知道物體距離鏡頭多遠、表面朝向哪個方向，也看不出換一個機位後某個點是不是已被遮蔽。Molmo 3 在保留 Molmo 2 既有影像與影片理解能力的同時，把場景幾何、3D 定位（grounding）與空間具身推理整進同一顆模型：它能估測物件距離、判斷表面法線方向、跨鏡頭視角鎖定同一點位甚至識別該點處於遮蔽狀態，也能依自然語言指示以點位、遮罩或 3D 邊界框定位目標；例如給它看一張水壺照片，就能直接標出該抓握的點位與移動方向。

## 特殊定位 token、原生分割與信心閾值設計

架構上，Molmo 3 延續 MolmoPoint 的注意力指向設計，改用特殊定位 token 直接在特徵圖上標記影像位置，而不是像傳統模型那樣用純文字生成座標字串——Ai2 在消融實驗中確認，把定位頭換回文字生成座標會直接拉低表現。團隊進一步把這套機制延伸成原生分割能力：新增的遮罩 token 與定位頭共享核心元件，再接上輕量邊界細化步驟，無須額外掛載獨立分割模型就能框出完整物件輪廓，亦可直接輸入深度圖輔助判斷距離與表面法線。

為了防止模型在實務部署時「硬湊出一個不存在的位置」，Molmo 3 還會估算描述對象實際出現於畫面中的機率，開發者能自行調整信心閾值，讓模型在找不到目標時明確回報「無符合項目」。

## 十一組新空間資料集與跨模型實測表現

過去空間 3D 標註資料多半局限於室內或自駕車等窄領域且格式紛雜。Ai2 分兩階段訓練 4B 與 8B 模型：第一階段以單張影像建立基礎幾何能力，第二階段加入影片與多圖輸入，彙整 Molmo 2 監督微調資料與全新幾何定位範例，共採用 2,232 萬筆不重複樣本。團隊結合人工標註、合成生成與篩選建置 11 個新資料集；針對 DepthPoints、NormPoints 與 MultiViewPoints 三大核心集，更從橫跨 RGB-D、LiDAR、SLAM、雙目影片、機器人與模擬器的 30 多個來源資料中，利用局部深度量測、校正多視角觀測與獨立估測器一致性進行逐點幾何驗證，確保從不完美來源萃取出高品質標註。

評測結果顯示，Molmo 3 在點對深度（point-to-depth）與點對法線（point-to-normal）預測超越 Gemini 4 Argon 與 GPT-6 Astra 等閉源對手，也在 2D 與 3D 多視角指向基準取得受測視覺語言模型最高分；團隊還設計了「2D 轉 3D 資料擴增」策略：為缺乏 3D 標註的純 2D 定位樣本填入佔位數值並在計算損失時排除，讓模型兼顧廣度與幾何精度；消融實驗證明若拿掉此擴增，指代 3D 偵測分數會從 67.7 F1 滑落至 48.0 F1。在需要同時指中目標遮罩且深度誤差控制在 1.25 倍內的 RefDepth-Eval 上，Molmo 3 4B 更取得 79.9 F1（優於 Gemini 4 Argon 的 64.1）。此外，在一般開源權重模型比較中，2D 指向、空間與具身問答平均成績以及有支援分割任務的開源模型對比裡，Molmo 3 皆領先 Qwen3.8-27B 與 Qwen3-VL；當 4B 版本擔任視覺語言動作（VLA）策略骨幹時，在標準機器人操作基準追平同級 Qwen 模型，在空間挑戰更高的任務上則表現更佳，官方網頁亦提供互動式深度與空間理解體驗工具。

## 參考來源

- Ai2 官方部落格：[Molmo 3: Bringing 3D understanding and grounding to an open vision-language model](https://allenai.org/blog/molmo3)',
  'https://allenai.org/blog/molmo3',
  timestamptz '2026-12-15 15:33:00+08'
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
  'Ai2 推出 DR Tulu 2：免蒸餾 4B 開放深度研究代理與本機模擬訓練框架 DR-Anything',
  'Ai2 於 2026 年 12 月 1 日發布 4B 開放深度研究代理 DR Tulu 2 與環境合成框架 DR-Anything，以離線模擬搜尋取代昂貴即時搜尋 API，將單次訓練搜尋費從 4,548 美元降至 17.52 美元並跑贏 120B 對手。',
  '## 打破深度研究代理訓練的第三方搜尋 API 瓶頸

[Allen Institute for AI（Ai2）於 2026 年 12 月 1 日宣布](https://allenai.org/blog/dr-tulu2)釋出 DR Tulu 2 深度研究（Deep Research）模型與自動建置訓練環境的 DR-Anything 框架，並同步公開模型權重、訓練方法與模擬環境。最受矚目的是 DR-Tulu2-4B 僅以 40 億參數且「未經過教師模型蒸餾」，就在 10 項高難度基準中的 9 項創下開放深度研究代理新高。

過去透過強化學習（RL）訓練研究型代理時，必須同時具備附評分標準的題目與可執行檢索的搜尋環境。然而這類搜尋環境長期仰賴商業即時搜尋 API：代理每嘗試解決一題研究任務往往要呼叫超過 100 次搜尋、單輪訓練累積約 1,000 萬次查詢，使得初代 DR Tulu 單次訓練光搜尋費就高達約 5,000 美元；更棘手的是受制於第三方限流、延遲與服務中斷，外部 API 反而搶在 GPU 算力之前成了擴展長程任務的瓶頸，也難以針對金融或科學專屬語料打造多樣化訓練集。

## DR-Anything 讓搜尋成本壓低至 17.52 美元、等待從 186 秒變 0.8 秒

受程式代理自動合成環境的啟發，Ai2 開發的 DR-Anything 將「線上搜尋訓練」搬進「全權掌控的離線模擬環境」。研究者只要輸入一份文件集合與一組種子（名稱、事實或用戶點擊過的文件），框架就會交由預訓練研究代理檢索佐證文件，自動產出訓練問題、參考答案與評分準則，並預先蒐集目標網頁於本機端快速伺服，讓研究員能主動設計訓練環境來塑造代理行為，而非被動接受商業搜尋引擎的現狀。

實驗數據直觀反映工程差距：在同樣實驗尺度下，本機模擬環境的搜尋 API 成本僅 17.52 美元，遠低於即時連網訓練的 4,548 美元；每次 rollout 等待搜尋回應的平均時間更從 186 秒驟降至 0.8 秒。省下延遲與外部限制後，Ai2 得以將前代通常僅 16,000 至 64,000 token 的上下文視窗與有時低至 10 次的工具呼叫限制，一口氣拉高到 128,000 token 與單次最多 150 次工具呼叫，讓代理有足夠空間深挖長鏈證據。

## 直接強化學習無縫遷移真實網路，4B 贏過 120B 模型

不同於其他先靠大型教師模型生成軌跡做監督微調的開源研究代理，Ai2 選擇直接從 Qwen3.5-4B 起步純粹透過強化學習磨練代理策略，依序在 DR-Anything 建置的三個互補模擬環境演練：`General Web`（跨來源串接線索）、`Science`（綜整科學研究報告）與 `Finance`（從冗長財報挖掘細節），代理全程可呼叫 `search`（回傳前 10 筆摘要）與 `webterminal`（讀取完整網頁）。結果顯示，在新任務上只要短短 100 題模擬問題就能顯著拉高表現，且切換回真實網際網路搜尋時「沒有觀察到模擬到真實的落差（sim-to-real gap）」。

值得注意的是，環境有意採用較精簡輕量的 BM25 檢索器，迫使代理學會主動追問而非依賴強檢索器直接端出答案；經過 200 步更新後，純模擬訓練的代理移至真實網路測驗反而在 BrowseComp（37.3 對比 34.4）、金融評測 FinSearchComp（53.5 對比 49.1）與科研題集 FrontierScience-Research（23.7 對比 22.7）全面勝過即時連網訓練（平均 38.2 分對 35.4 分）。在橫跨一般網頁、金融與科學研究的十項基準測試中，DR-Tulu2-4B 平均得分領先最強開放基線 Tongyi DeepResearch（含頁面摘要器）達 9.7 分，更以超過 8 分的差距擊敗採用大上數十倍的 Nemotron 3 Super 120B-A12B 所建構之深度研究代理，證明可控的模擬訓練環境能讓小參數代理具備驚人的多輪檢索與綜合研判能力。

## 參考來源

- Ai2 官方部落格：[Introducing DR Tulu 2: An open deep research agent trained in diverse simulated environments](https://allenai.org/blog/dr-tulu2)',
  'https://allenai.org/blog/dr-tulu2',
  timestamptz '2026-12-15 15:38:00+08'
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
  'Ai2 與 Google Cloud 揭露下一代 Olmo 細節：72.6B MoE 在 TPU 17.8 天完成 14 兆 token 預訓練',
  'Ai2 與 Google Cloud 於 2026 年 12 月 10 日在 NeurIPS 公布下一代開放模型 Olmo 預訓練成果：總參數 72.6B、每 token 僅啟動 4.1B，在單片 3,072 顆 Cloud TPU v4 上以 17.8 天完成，並採因果專家路由 EMO。',
  '## 開放配方跨平台重現：從 PyTorch 走上 Google Cloud TPU

[Allen Institute for AI（Ai2）於 2026 年 12 月 10 日在亞特蘭大 NeurIPS 期間發布報告](https://allenai.org/blog/google-cloud-neurips)，公開與 Google Cloud 深度協作的下一代 Olmo 模型早期成果。延續自 2024 年 2 月初代 Olmo 以來堅持權重、資料集與程式碼全公開的傳統，Google Cloud 團隊先於今年 9 月驗證能在 MaxText 與 Cloud TPU 上完整重現 PyTorch 版 Olmo 3 7B 的預訓練與中期訓練結果，隨後雙方展開硬體感知的模型與系統協同設計合作——由 Ai2 主導架構、Dolma 資料與評測配方，Google Cloud 則提供 TPU 算力並參與專家粒度與注意力比例消融實驗。

這次公布的新世代 Olmo 採用 Mixture-of-Experts（MoE）架構，總參數達 72.6B，但每個 token 僅啟動 4.1B 參數。團隊使用單片 3,072 顆 Cloud TPU v4 晶片、動用 Dolma 訓練資料集，在 17.8 天內完成高達 14 兆 token 的預訓練。初步評估顯示，它在基準表現上追平甚至超越 Olmo 3 32B，而訓練所需計算量卻減少了約 70%，實踐讓高能力開放模型更易訓練與研究的目標。

## 96.3% 高有效訓練時間與 7:1 混合注意力架構

要把 Ai2 的 `Olmo-core` 配方搬上 JAX 與 MaxText 堆疊，團隊先同步資料載入器與損失統計方式並交叉轉換檢查點，確認兩邊損失曲線一致後才放大至 768 台主機由 Cloud Pathways 單控制器調度，搭配 Pallas 自訂核心與 GKE 運行。在總計 422 小時牆鐘時間裡，有 406.5 小時（96.3%）純粹花在訓練步進，7.0 小時（1.7%）用於存檔與評估，僅 8.4 小時（2.0%）用於意外重啟恢復；模型算力利用率（MFU）峰值也從 10 月初的 12% 一路調優到主力訓練約 30%。

模型設計則承接 Olmo Hybrid 路線並與 Google 團隊共同消融專家粒度與注意力比例：在 256 個路由專家中每 token 挑出 8 個外加 1 個共享專家；同時採 7:1 混合注意力機制——每 8 層才配置 1 層可回看單一歷史 token 的全注意力層，其餘 7 層全部採用維護固定大小摘要狀態的 Kimi Delta Attention 線性注意力，藉此兼顧長上下文推論效率。

## 修正 EMO 專家分組的前瞻洩漏，預告 2027 年初完整登場

架構上另一個實驗亮點是 EMO（領域專長化專家分組）：一般 MoE 路由器會替每個 token 獨立挑選專家，使單份文件可能分散動用整座模型大多數專家池，而 EMO 訓練專門對應數學或程式等領域的專家群，以研究僅保留小幅專家子集時能維持多少任務能力。團隊坦言預訓練初期曾踩到一個微妙陷阱：原本依照整份文件全部 token 來替文件挑選專屬專家池，導致模型訓練時能偷看文件後半段資訊來替開頭 token 選專家，到了實際生成推論卻無未來資訊可用，在短文件集合表現受損；因此在預訓練第六天果斷切換為僅依目前為止已見文字選取專家池的因果路由策略。該模型已於 11 月 18 日完成預訓練，隨後在同一片 TPU 切片上完成新資料混合的中期訓練與指令微調（SFT），目前正進行強化學習階段；Ai2 亦於 12 月 10 日在亞特蘭大 NeurIPS 的 Google 展位（#316）舉辦發表會、問答與互動展示，並開放非商業研究團隊申請早期檢查點。團隊預計於 2027 年初後訓練全數完工後正式對外釋出，屆時將一併公開完整基準對比、推論資源需求與可重現訓練資源。

## 參考來源

- Ai2 官方部落格：[Training the next Olmo with Google Cloud TPUs](https://allenai.org/blog/google-cloud-neurips)',
  'https://allenai.org/blog/google-cloud-neurips',
  timestamptz '2026-12-15 15:43:00+08'
);

commit;
