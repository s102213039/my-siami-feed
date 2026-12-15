-- AI 趨勢文章。請手動套用，應用程式不會自動執行這個檔案。
-- 分類：AI 趨勢 ffab903a-8dff-4b02-b64e-b32e2938f09a
-- 若套用日的台北日期晚於 created_at，請到分類選「AI 趨勢」，該分類不限今天。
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
  'Qwen4-35B-A3B 開放權重：小啟動量、百萬上下文',
  'Hugging Face 於 12 月 4 日公布阿里巴巴 Qwen 團隊的 Qwen4-35B-A3B。它是原生多模態 MoE，約 3.8B 參數會在每個 token 啟動，上下文達 100 萬，授權為 Apache-2.0。',
  '## 這次放出的是什麼

[Hugging Face 的公告](https://huggingface.co/blog/qwen4)寫於 2026 年 12 月 4 日，說明阿里巴巴 Qwen 團隊的 Qwen4-35B-A3B 已經放上 Hugging Face。它接在 Qwen3.8-Flash-Next 的架構預覽之後，把下一代理混合設計做成可下載的權重。

公告把它描述成原生多模態的 Mixture-of-Experts。主體約 350 億參數，每個 token 約啟動 38 億；另外還有約 205 億的逐層 n-gram 嵌入（PLE），合計約 560 億。輸入可以是文字、影像或影片，輸出是文字，原生上下文是 100 萬 token，授權為 Apache-2.0。

## 架構上和常見模型不一樣的地方

文字解碼器把同一組四層模式重複十次。前三層用 Gated DeltaNet，讀每個 token 時更新一塊固定大小的記憶。第四層是 Qwen Sparse Attention，可以回頭看上下文裡的個別 token。索引器把 token 每四個合成一組並平均它們的 key，每個查詢最多選 512 組，再加上尚未結束的那一組，因此最多約 2048 個被選中的 token，末端最多再加三個。

每個 token 一開始有四份 2048 維嵌入，形成四條殘差流。進入注意力或 MoE 區塊前，學習到的閘門會把它們混成一份輸入。八個被選中的專家加上一個共享專家產生一份輸出，再依各流自己的閘門加回去。路由專家共 256 個。第二層解碼器裡的 PLE 表有 205 億參數，但每個 token 只讀 16 列。

影像由 vision transformer 讀成 16 乘 16 的 patch，再把每 2 乘 2 的空間 patch 合成一個視覺 token。影片每秒取 2 幀，連續幀兩兩一組，組內的 patch 彼此注意。

## 怎麼跑、推理力度怎麼調

同一天就接上 transformers、llama.cpp、Llama App、vLLM、SGLang、MLX、Inference Providers 與 Inference Endpoints。檢查點有 BF16、FP8、OMLX 與 GGUF。GGUF 與 OMLX 帶 Multi-Token Prediction 起草器。推理力度可設為 `xhigh`、`high`、`low` 或 `off`，公告裡的 transformers 範例說，沒有指定時預設是 high。

這篇只採用公告寫明的規模與接法，不把別處流傳的跑分補進來。權重頁在 [Qwen/Qwen4-35B-A3B](https://huggingface.co/Qwen/Qwen4-35B-A3B)。',
  'https://huggingface.co/blog/qwen4',
  timestamptz '2026-12-15 08:10:00+08'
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
  'Cohere Transcribe 2：開放權重語音辨識往前一截',
  'Cohere 於 12 月 7 日以 Apache-2.0 釋出 20 億參數的 Transcribe 2，以及 4.5 億參數的 Nano。英文 Open ASR 平均字錯率 4.39%，並內建詞級時間戳與自動語言判斷。',
  '## 兩種尺寸，同一套授權

[Cohere 的公告](https://cohere.com/blog/transcribe-2)日期是 2026 年 12 月 7 日。Transcribe 2 約 20 億參數，Transcribe 2 Nano 約 4.5 億。兩者都是 Apache-2.0，權重在 Hugging Face，也可以在自己的機器、自有雲端或 Model Vault 跑。OpenRouter 上的標價是 Transcribe 2 每秒音訊 0.000025 美元、Nano 每秒 0.00000833 美元。

架構是以 Conformer 為基礎的編碼器—解碼器，公告稱為新的 FastConformer 變體，加上 RoPE、RMSNorm、SwiGLU，解碼端用 GQA。輸入是波形轉成的 log-Mel，輸出是文字與時間戳，訓練目標包含輸出 token 的監督交叉熵，以及給時間戳用的 Bayes Risk CTC，並且是從頭訓練。

## 數字要看是哪一張表

Cohere 說 Transcribe 2 在 Hugging Face Open ASR Leaderboard 的開放權重模型裡排最前面。七個公開英文資料集的平均字錯率是 4.39%，比自家 2026 年 3 月的 Transcribe 低 1.87 個百分點，比 Whisper large-v3 低 3.45 個百分點。六種歐洲語言平均是 2.55%。Nano 的英文字錯率是 5.22%，公告說它在英文上勝過 ElevenLabs Scribe v3 與 Mistral Voxtral Mini Transcribe 3。

這不表示每一張表都是第一。同一篇文章的六語表裡，Scribe v3 平均 2.45%，略低於 Transcribe 2 的 2.55%。FLEURS 上，Transcribe 2 在 14 種語言的平均字錯率是 2.99%。阿拉伯語的 Open Universal Arabic ASR Leaderboard 上，Transcribe 2 是 19.96%，Nano 是 22.29%。遠距多麥克風的 CHiME-6 上，Transcribe 2 是 13.26%。

## 實際會用到的開關

訓練語言共 14 種：英、法、德、義、西、葡、希臘、荷、波，以及中文普通話、日文、韓文、越南文、阿拉伯文。`language` 設成 `auto` 可自動判斷語言。`transcript_mode` 可選逐字稿，或拿掉填充詞與重複的乾淨稿。詞的開始與結束時間由模型直接給出，不必另接對齊器。

公告也點名 Superwhisper、Handy、Spokenly 等聽寫軟體已能使用。若你在意的是嘈雜、遠場或中途換語言，文中把這些條件分開列表，讀的時候不要把英文平均和多語平均混成一個數字。',
  'https://cohere.com/blog/transcribe-2',
  timestamptz '2026-12-15 08:40:00+08'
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
  'Kyutai MIRAGE：串流影片自己決定何時開口',
  'Kyutai 於 12 月 8 日公開 MIRAGE，七個 0.8B 到 9B 的串流影片模型。畫面用交叉注意力讀取，不進 KV cache，快取約每分鐘 21 MiB，並放出權重、程式與合成資料流程。',
  '## 串流助手的兩個難處

[Kyutai 的文章](https://kyutai.org/blog/2026-12-08-mirage)發表於 2026 年 12 月 8 日，作者是 Moritz Böhle、Hedi Ben Younes、Hala Chafik 與 Amélie Royer。離線影片模型可以先看完整段再回答。串流模型必須在每一幀決定要說話還是沉默，還得記住先前畫面，而且記憶不能隨著片長一直變大。

MIRAGE 是七個模型，參數從 8 億到 90 億。名稱展開是 Multimodal Interactive Real-time Assistants from Generated Episodes。他們用合成串流來訓練「該在哪一幀回答」，並用交叉注意力讀畫面，讓過去的影像 token 不必留在快取裡。權重、訓練與推論程式、合成資料流程、評測協議和線上示範都有公開。示範把畫面以每秒 1 幀送到 GPU 上的模型；模型本身只吃文字與影像，聲音另接他們的 Unmute。

## 記憶為什麼不會跟著片長爆掉

多數做法是把每一幀的影像 token 插進文字序列，KV cache 就會隨秒數增加。MIRAGE 沿用 CASA 的想法，文字 token 只對最新一幀做交叉注意力，影像 token 不進自注意力，也不進 KV cache。文章寫，快取大約每分鐘影片增加 21 MiB；把影像 token 插進去的 MMDuet2 約 570 MiB，對所有過去幀做交叉注意力的 MOSS-VL 約 650 MiB。

過去畫面仍可能被記住，但是經由文字：時間戳、幀標記、說或不說的決定，以及先前的回答。文章舉例，若 40 秒時要問 9 秒時見過的車，模型依賴的是當時看過那一幀的 `img`、時間與 speak 這類 token。把過去幀的標記遮掉，時間定位會明顯變差。

## 資料與評測怎麼設

MIRAPIX 把 FineVision、COCO、OpenImages 等影像資料做成約 300 幀的串流，用平移、縮放、修改與交溶。因為產生器知道每張圖和每個問題放在哪一幀，回答該出現的時間是確定的。有些主動請求永遠不會被滿足，避免模型學會逢問必答。

MIRAVID 用真實影片。一個 VLM 先寫旁白，另外兩個 VLM 分飾使用者和助手。它涵蓋 17.6 萬支影片、約 2700 小時，多數來自 LLaVA-Video-178K，標註模型是 Gemma-4-31B。

訓練分三階段：靜態影像上的交叉注意力適應；55% MIRAPIX、30% MIRAVID 對話、15% MIRAVID 旁白的串流預訓練；再用真實影片微調。沉默遠多於開口，所以損失有做再加權。評測固定一個檢查點、一個系統提示、每秒 1 幀、448 平方像素，不按基準另外換提示。他們也把 10% 的基礎模型權重混回去，探針上的世界知識正確率從 57% 升到 86%，串流分數變動不大。',
  'https://kyutai.org/blog/2026-12-08-mirage',
  timestamptz '2026-12-15 09:10:00+08'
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
  'Ideogram 4.6 Dev：單張 24GB 顯卡上的開放圖像編輯',
  'Ideogram 於 12 月 9 日放出 4.6 Dev，93 億參數的 flow-matching 模型，可文字生圖，也可依一句話改圖。fp8 權重 21GB，官方說整模可放進一張 24GB 顯卡。',
  '## 開放的是權重，不是無限制商用

[Ideogram 4.6 Dev 的模型頁](https://ideogram.ai/models/4.6-dev/)寫明發布日是 2026 年 12 月 9 日。它是 Ideogram 4.6 的開放權重版，93 億參數，34 層單流 transformer，用 flow matching。你可以下一句話改圖，也可以從文字生圖，最高 4096 乘 4096。邊長可從 256 到 8192，須為 16 的倍數，長寬比最高 6 比 1。

權重授權是 Ideogram 4.6 Non-Commercial Model Agreement，程式是 Apache-2.0。非商業可以用；商業使用要求你和關係企業的年營收合計低於 100 萬美元。若是幫雇主或客戶做，對方的營收也要低於這條線。把模型做成 API 或代管服務需要另外協議。頁面同時說明，App 與 API 裡的 4.6，其 Precise Edit 模式還有開放權重版沒有的系統，所以兩邊結果可以不一樣。

## 硬體與檔案大小

bf16 完整權重下載約 38GB，畫質最好，也是唯一能配 Diffusers 的版本。fp8 約 21GB，nf4 約 14GB。量化版可以把整個模型放進一張 24GB 顯卡，畫質會有一點損失。nf4 需要 NVIDIA 或 AMD。每次下載都包含文字編碼器、VAE，以及約 2.9GB 的 magic-prompt 模型。magic prompt 預設會在本機改寫提示，不必 API 金鑰，加上 `--no-magic-prompt` 就送出原文。

ComfyUI 有兩個官方範本：文字生圖，以及圖像編輯。int8 的擴散權重約 9.6GB，Qwen3-VL-8B 的 int8 文字編碼器約 9.4GB，magic prompt LoRA 約 0.8GB，VAE 用的是 flux2-vae，約 0.3GB。同一倉庫也有給 80GB 顯卡的 bf16 檔。

## 一次前向裡，提示、參考圖和輸出共用序列

文字編碼器是 Qwen3-VL-8B-Instruct。模型從文字編碼器的 13 個中間層取出隱藏狀態再接起來。參考圖和輸出用同一個 VAE，每張參考圖變成 4 乘 4、512 通道的 latent token，多張合計最多 20480 個參考 token。輸出從雜訊出發，12 步走完，不做 classifier-free guidance。

頁面引用 Rapidata 在 12 月 8 日的多步圖像編輯榜：代管版 Ideogram 4.6 分數 1818，領先第二名 4.5 的 1799，以及 Seedream 5.5 的 1729。Ideogram 特別寫，第一名是 Precise Edit，含開放版沒有的系統，所以不能把這個分數直接當成 4.6 Dev 的成績。

LoRA 範例從 Diffusers 的 DreamBooth 訓練器改來，起始配方是 rank 256、學習率 1e-5、2500 步。記憶不夠就降低 rank，或改在 fp8、nf4 上訓練。社群量化與下載數，頁面標的是 2026 年 12 月 14 日從 Hugging Face 讀到的數字，會隨時間變。',
  'https://ideogram.ai/models/4.6-dev/',
  timestamptz '2026-12-15 09:40:00+08'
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
  'ZAYA1.5：同一組權重，一次前向裡起草又驗證',
  'Zyphra 於 12 月 10 日發布 ZAYA1.5-8B-Diffusion。總參數 88 億、每 token 啟動 13 億，用同一組權重做遮罩擴散起草與自迴歸驗證，Apache-2.0，並在 vLLM 首日支援。',
  '## 為什麼不是另掛一個小模型來起草

[Zyphra 的說明](https://www.zyphra.com/our-work/zaya1.5-8b-diffusion)日期是 2026 年 12 月 10 日，地點寫舊金山。ZAYA1.5-8B-Diffusion 總參數 88 億，每個 token 啟動 13 億。同一組權重先用遮罩擴散起草一塊 token，再在同一次前向傳遞裡用自迴歸方式驗證，所以輸出分布和純自迴歸解碼相同。他們量到，這種解法最快可以比同一組權重的純自迴歸快 2.1 倍。

新的部分是共用的草稿畫布：一塊遮罩 token 服務每一種接受長度，而不是為每種長度各準備一份草稿。一個小的 Markov head 再依前一個 token 修正 logits。文章說，在他們的提示包上，7 個草稿平均接受 2.2 個，因此每次傳遞約提交 3.2 個 token。新文字大約每次 2.6 個，重複文字大約 5 個，長重複大約 7 個，上限是 8。

## 訓練改了什麼

ZAYA1 的架構和預訓練檢查點留著，後面的訓練改掉。他們用 TiDAR 的訓練設置繼續預訓練：除了下一個 token，也對接在序列後面的完全遮罩區塊做交叉熵，前綴是因果注意力，區塊內部是雙向。接著是代理中期訓練，涵蓋倉庫級程式、不同的代理過程與長上下文，強調 harness 多樣和軌跡品質。強化學習拉到數小時的 SWE 與終端機會話。

資料是他們自行篩過、擴充的開源資料，加上自己產生的合成資料，沒有用資料商的任務。強化學習跑在自迴歸模式，因為部署時真正提交的 token 仍要通過自迴歸驗證。RL 先做全領域的 MixRL，再分出推理與代理專家，合併蒸餾回單一模組後再一輪 MixRL。壓縮卷積注意力的參數和 MoE 路由器在 RL 期間凍結。

## 他們自己報的成績與速度

16 項程式、代理與推理評測平均 49.5%，文中說與 Nemotron 3.5 Lightning 同一級，而參數不到對方三分之一。SWE-bench Verified 61.1%，WorkBuddy Coding 54.6%，WorkBuddy Office 60.4%。SWE-bench Pro v2 是 58.3%，Terminal-Bench 2.1 是 27.7%。

一張 NVIDIA B200 上，單一請求約每秒 1200 token；128 個並行請求時，解碼吞吐超過每秒 25000 token。這組 478 則提示最長 32k，放在 [Zyphra/prompt-packet](https://huggingface.co/datasets/Zyphra/prompt-packet)。三個批次示範：100 個模擬解出 87 個，171 個真實 bug 重現 132 個並在 18 分鐘內跑完所有嘗試，20 次月結完成 17 次。

權重以 Apache-2.0 放在 [Zyphra/ZAYA1.5-8B-Diffusion](https://huggingface.co/Zyphra/ZAYA1.5-8B-Diffusion)。vLLM 首日支援 NVIDIA Blackwell、H200、DGX Spark，以及 AMD Instinct MI355X。完整技術報告文章說會再補上。這些分數都是 Zyphra 自己的實驗設定，拿去和別的榜單直接比之前，要先看 harness 是否相同。',
  'https://www.zyphra.com/our-work/zaya1.5-8b-diffusion',
  timestamptz '2026-12-15 10:10:00+08'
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
  'Inkling 2 Mini Base：給對齊研究的預訓練檢查點',
  'Thinking Machines 於 12 月 11 日放出 Inkling 2 Mini Base。這是 264 億參數的迴圈 MoE 基礎模型，三輪啟動 54 億，Apache-2.0，供研究與微調，不是聊天助手。',
  '## 基礎模型和助手不是同一件事

[Thinking Machines Lab 的公告](https://thinkingmachines.ai/news/inkling-2-mini-base/)寫於 2026 年 12 月 11 日。Inkling 2 Mini Base 是 Inkling 2 Mini 做後訓練之前的那個檢查點。助手會輪流對話、跟指示、完成任務；基礎模型只是把你給的文字往下接，一次一個 token。

他們用「法國首都是什麼」當例子。後訓練過的 Inkling 2 Mini 會在思考後回答巴黎。Base 沒有聊天範本，三次取樣分別接成國家問句清單、選擇題考卷，以及一篇看起來像問答文的開頭。這不是故障，而是預訓練下一步預測的樣子：它在猜這段文字後面通常會出現什麼，而不是在當助理。

公告把訓練分成三段。預訓練在大量文字、程式與影像上預測下一個 token，產物是基礎模型。監督微調或中期訓練改在對話、推理軌跡與代理過程上學習，才變成會跟指示的助手。之後的強化學習再用模型自己的長軌跡，訓練目標導向的推理與行為對齊。

## 規模、剪枝，以及為什麼行為還很散

Base 與 Inkling 2 Mini 共用 264 億參數的迴圈 Mixture-of-Experts。每個 token 每一輪啟動 34 億，三輪合計 54 億。預訓練一段時間後，他們剪掉三分之二的專家，再用更大的內部基礎模型蒸餾，把容量補回來。Base 是這段修復結束時的檢查點。

因為多了剪枝與蒸餾，token 的機率分布有一部分像那位較大的老師，不只是預訓練資料本身。但它還沒做後訓練，所以同一句提示重複取樣，回答仍然會散開，不會收成單一固定風格。

## 他們希望別人拿它做什麼

公告寫得很直接：這不是開箱即用的聊天模型，而是微調與實驗的起點。三個方向是自訂角色與非助手人格、中期訓練與後訓練方法的對照實驗，以及直接探基礎模型的先驗，例如分支生成、多種續寫。從已經後訓練的檢查點接著練，會繼承原廠放進去的人格與回答格式；從 Base 開始才看得到後訓練本身改變了什麼。

權重以 Apache-2.0 放在 Hugging Face。Tinker 上可以抽原始補完，或做 LoRA。更大的 Inkling 2 Small Base 不在這次公開範圍，公告只留了信箱。模型卡寫，它吃文字與影像、輸出文字，訓練上下文到 512K token，權重是約 20GB 的 NVFP4 與 MXFP8 混合檢查點，建議 32GB 以上顯示記憶體，並點名單張 DGX Spark。模型卡也說，Base 本身不另附一套助手評測，後訓練後的數字要看 Inkling 2 Mini 的模型卡。細節在[模型卡](https://thinkingmachines.ai/model-card/inkling-2-mini-base/)。',
  'https://thinkingmachines.ai/news/inkling-2-mini-base/',
  timestamptz '2026-12-15 10:40:00+08'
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
  'Nanbeige4.3-3B：3B 非嵌入參數的迴圈代理模型',
  'Nanbeige4.3-3B 以 Nanbeige4.2-3B 為底，非嵌入參數約 30 億，上下文最高 512K。模型卡說它在 SFT 與 RL 之間，用 330 億老師做 on-policy distillation。',
  '## 小模型怎麼接下長任務

[Nanbeige4.3-3B 的模型卡](https://huggingface.co/Nanbeige/Nanbeige4.3-3B)把它定義成蓋在 Nanbeige4.2-3B 上的精簡代理模型，架構是 Looped Transformer，非嵌入參數只有 30 億。範圍涵蓋寫程式、使用工具、辦公室工作、深度研究與推理。上下文最高 524288 token，也就是 512K。

他們在監督微調與強化學習之間加了一段 On-Policy Distillation，老師是 Nanbeige4.3-33B。資料會在助手回合的邊界切開，混合思考與不思考的上下文，並提高工具出錯、重複打轉，以及規劃、摘要、收尾這類回合的比例。學生依這段歷史重新產生一個回合，同時學兩種訊號：凍結的 33B 老師給的 token 級 reverse-KL，以及和老師參考答案兩兩比較之後的回應權重。

## 模型卡上的對照，要連註腳一起讀

主表在思考模式、聊天範本 `preserve_thinking=true` 下評估。41 項裡 YC-Bench 是美元而不是百分比，所以平均把它排除。Nanbeige4.3-3B 的平均是 50.67。對照組裡，Spark X2.6-4B 是 39.25，Qwen3.5 9B 是 30.72，MiniCPM5 15B-A2.5B 是 39.19。模型卡因此說，30 億非嵌入參數的成績超過表上所有不大於 40 億的基線，也高過表上的 9B 與 15B。

幾個他們點名、基線接近零的長程項目：Terminal-Bench 4.1 是 12.15，表上多數對照是 0 或 1.52；DeepSWE 是 21.24，多個基線是 0 或 0.88；OfficeQA-Pro v2 是 25.56，多個基線是 0 到 3.33。這些是模型卡自己的表，不是第三方復現。

另一張表把同一個模型放進 CodeBuddy Code、DeepSeek Harness 與 Claude Code。JobBench、BrowseComp、DRACO 的每一格，模型卡都把 Nanbeige4.3-3B 標成該列第一。

## 關掉思考之後還剩多少

`enable_thinking=False` 時不寫推理軌跡，直接產生工具呼叫或回答。專業工作與深度研究共 19 項，不思考模式平均 32.96。同一張表裡，思考中的 Spark-X2.6-4B 平均 31.89，LFM3-1.7B 是 13.54，MiniCPM5-2B 是 17.33。模型卡的結論是：不思考仍高過這些不大於 4B、而且開著思考的基線平均。

他們建議代理與工具任務用 temperature 1.0、top_p 0.95、最長新 token 65536；推理與聊天用 0.6、0.95 與 131072。工具格式建議 XML，也接受 JSON。推論路徑寫了 Transformers、SGLang 與 vLLM。量化檔在另一個倉庫，GGUF 的 Q4_K_M 約 2.60 GiB。模型卡這份說明沒有把授權條款寫在介紹段，使用前要另看倉庫裡的授權檔。',
  'https://huggingface.co/Nanbeige/Nanbeige4.3-3B',
  timestamptz '2026-12-15 11:10:00+08'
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
  'Amazon Ergo：1.1 兆參數裡，每個 token 只用 550 億',
  'Amazon 於 12 月 1 日推出開放權重模型 Ergo，總參數 1.1 兆、每 token 啟動 550 億，上下文 100 萬。Bedrock 上每秒逾 400 輸出 token，輸入 1 美元、輸出 3 美元（每百萬 token）。',
  '## 開放權重，但授權不是 Apache

[Amazon 的介紹](https://www.aboutamazon.com/amazon-ergo)發布於 2026 年 12 月 1 日，作者單位寫 Amazon Frontier Model Research。Ergo 被定位成做企業代理與軟體開發的推理模型，同時把速度和價錢放在設計目標裡。權重可以下載，在自己的硬體上跑，或用自己的資料改。

它是 mixture-of-experts transformer。每個 token 只經過網路的一小部分，所以總參數是 1.1 兆，每個 token 實際用到 550 億。上下文 100 萬 token，單次回應最長 12.8 萬 token。

授權是 Amazon Ergo Open-Weights License，不另收費。可以執行、微調、修改、再散布，也可以放進商業產品，但要遵守可接受使用政策。產品頁另寫，若把 Ergo 或改過的版本做成模型即服務，而且你和關係企業連續 12 個月的合計毛收入超過 2000 萬美元，才需要另外的書面協議。這和「下載自己用」不是同一條線。

## 速度與價錢是 Bedrock 上的數字

在 Amazon Bedrock，Ergo 跑在 AWS Trainium3 上，輸出超過每秒 400 token。公告說這比他們拿來對照的同類模型快一倍以上。價錢是每百萬輸入 token 1 美元、快取輸入 0.03 美元、每百萬輸出 token 3 美元。Bedrock 上的說法還包括不保留提示與輸出、不用這些資料訓練模型，並跑在 AWS Nitro System 上。

Turbo 模式走 Trainium3SR：Trainium3 再配一顆 SRAM 晶片，分擔 token 產生階段。兩邊一起跑時，輸出達到每秒 2200 token，約為標準速度的五倍。目前是有限預覽，價錢稍後再公布。自架從第一天支援 SGLang 與 vLLM。程式工具方面，公告點名 Claude Code、Codex、OpenCode 與 Kiro。微調與代管可走 SageMaker AI。

## 他們怎麼描述訓練與榜單

基礎建設是 11 個月內做出來的。預訓練在 AWS 上的大型 GPU 叢集，後訓練混用包含 Trainium 的加速器。預訓練基礎設施可容錯、逐位元確定，全程 goodput 96%。Amazon 估計，若把 Kimi K2 Base 的計算效率當成 1，Ergo 基礎模型在程式上是 19.6 倍、在文件上是 5.9 倍。這是他們自己的估計方式。

能力敘述同樣要當成當事人的報告：Ergo 在他們列出的七個程式基準上，於美國開放權重模型中排名第一，並在 DeepSWE、AutomationBench-AA、Terminal-Bench Science 0.1 這類代理基準上表現強。公告沒有在這段把每一項原始分數逐條展開，所以這裡不補未寫出的數字。

自架或自行微調的人，要自己評估部署、保護執行時的資料並加上控制。Bedrock 上的零資料保留，不會自動跟著權重檔一起出現。',
  'https://www.aboutamazon.com/amazon-ergo',
  timestamptz '2026-12-15 11:40:00+08'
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
  'DeepSeek-V4.1-Flash-1214：並行呼叫工具，縮短等待',
  'DeepSeek 於 12 月 14 日把 V4.1 Flash 更新為 1214。API 仍用 deepseek-flash，價格與呼叫方式不變。官方更新日誌列出多項基準分數，並說明並行工具呼叫縮短了端到端時間。',
  '## 模型換了，呼叫名稱沒換

[DeepSeek API 更新日誌](https://api-docs.deepseek.com/updates.md)在 2026 年 12 月 14 日寫道：DeepSeek V4.1 Flash 由 NVIDIA GPU 與昇騰 950DT 聯合訓練，現已更新為 DeepSeek-V4.1-Flash-1214。網頁、App 與 API 都已換上這個版本。呼叫方式和價格不變，繼續使用模型名 `deepseek-flash` 就會拿到最新版。

和 10 月 17 日的 V4.1-Flash-1017 相比，日誌說新版在總輸出長度相近時，改以並行工具呼叫減少等待工具結果的次數，從而縮短端到端任務時間。這是這次更新被強調的使用方式差異，不是只改了一個基準分數。

## 日誌裡的分數，各自有註解

相對 1017，日誌列出的成績是：

- Terminal Bench 4.1：61.1
- Terminal Bench Science 0.1：46.5
- SWE-sweep：13.1
- OSWorld V2.1：83.3，旁有星號
- THU-ResearchMath：65.7

註解要一起看。程式代理分數是用 Claude Code 這個 harness 測的。OSWorld V2.1 星號表示官方離線子集，共 82 題、沒有網路，避免模型上網找答案。THU-ResearchMath 是清華大學的私有試題，65 道研究級數學題，不是公開榜。把這些數字拿去和別家「完整 OSWorld」或公開數學榜並排時，條件並不相同。

## 電腦操作與從零做專案

日誌說 1214 加強了長程的電腦操作。在代理框架裡，使用者給出權限和清楚指示後，模型可以在背景操作電腦、讀取畫面並連續完成步驟。寫明支援的框架有 DeepSeek Harness、Codex、Claude Code、OpenCode；電腦操作後端例子有 DSH CUA、Trycua、Codex CUA。

另一段寫，用較少提示和參考材料從零做出完整專案的能力繼續提升，例子包括 3D 建模，以及從影片重建動態場景。與模型自我訓練有關的能力，例如編寫 kernel、設計基礎設施與框架，也被列為變強的部分。日誌這一段沒有附上可核對的公開分數表，因此這裡只轉述他們點名的方向。

繁中說明見[中文更新日誌](https://api-docs.deepseek.com/zh-cn/updates/)。若你已經在用 `deepseek-flash`，依官方說法不必改呼叫；若你在比速度，要比的是等待工具往返的牆鐘時間，而不只是輸出 token 總長。',
  'https://api-docs.deepseek.com/updates.md',
  timestamptz '2026-12-15 12:10:00+08'
);

commit;
