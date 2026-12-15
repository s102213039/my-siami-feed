-- AI 趨勢文章（20261216 系列第 5 批，共 9 篇）。請手動套用，應用程式不會自動執行這個檔案。
-- 分類：AI 趨勢 ffab903a-8dff-4b02-b64e-b32e2938f09a
-- 若套用日的台北日期晚於 created_at，請到分類選「AI 趨勢」，該分類不限今天。
-- 內容與數字均取自已閱讀之 GitHub 官方儲存庫文件與發布說明原文，不補造未見數據。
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
  'Hugging Face LeRobot 推 v0.7 重大改版：PyTorch 機器人訓練轉向 FSDP2 與 Trackio，收緊遠端程式執行權限',
  '累計近三萬星標的開源具身智能框架 LeRobot 於 2026 年底釋出 v0.7.0 與 v0.7.1，全面改採 CUDA 13 輪檔與 FSDP2 分散訓練、預設接軌 Trackio 實驗追蹤，並針對 VLA 自訂編碼器強制顯式授權。',
  '## 近三萬星標物理 AI 底座：從統一硬體介面到多模態資料格式

[Hugging Face 主導的開源專案 LeRobot](https://github.com/huggingface/lerobot)（GitHub 已累積 29,491 顆星標與 6,275 次分支，採 Apache-2.0 授權）致力於把真實世界機器人學習帶進純 PyTorch 生態，降低研究人員與自造者踏入具身智能（Physical AI）的門檻。專案的核心設計是以硬體無關的 `Robot` 抽象類別將機械手臂或人型機器人的底層通訊與控制解耦，原生相容低成本教育型機械臂 SO-100 與 SO101、OpenARM、LeKiwi 移動底座、宇樹 Unitree G1、Koch、HopeJR 以及遊戲手把與手機遙控等多樣設備。

在長期困擾機器人社群的資料碎片化問題上，專案制定了公開託管於 Hub 的 `LeRobotDataset` 第三版標準格式：以同步 MP4 影像搭配儲存狀態與動作張量的 Parquet 表格檔案，讓數千組開源機器人軌跡可直接串流載入訓練，並內建劇集刪除、索引切割、特徵增減與多資料集合併工具。

## 囊括五大機器人策略家族，指令列一站訓練 VLA 與強化學習

在演算法與模型庫（SoTA Models）層面，LeRobot 直接提供純 PyTorch 實作，橫跨五大機器人策略家族：模仿學習包含 `ACT`、`Diffusion`、`VQ-BeT` 與多任務 `DiT Policy`；強化學習涵蓋人機協同的 `HIL-SERL` 與基於潛在動力學的 `TDMPC`；視覺語言動作（VLA）模型納入了 `Pi0`、`Pi05` 與 `PI0-FAST` 等熱門基座；另同時涵蓋世界模型與獎勵模型（如 `RoboMeter` 與 `TOPReward`）。

開發者透過 `pip install lerobot` 安裝輕量核心並搭配 `dataset`、`training` 或 `feetech` 等模組標籤後，只需執行單一 `lerobot-train` 指令指定策略類型與資料集識別碼即可啟動訓練與視覺化儀表檢查，大幅縮短從採集遙操作示範到實機推理部署的研發週期。

## v0.7.0 重建訓練與推論棧：CUDA 13、FSDP2 與預設 Trackio 同步

觀察專案在 2026 年 11 月至 12 月釋出的 `v0.7.0` 與 `v0.7.1` 版本，可見其底層工程正快速走向現代分散式擴展與模組化。在環境建置上，Linux PyPI 預編譯 `torch` 與 `torchvision` 已預設轉為 CUDA 13 建置（須搭配 580.65 以上版號驅動），同時取消原有的 `cu128` 索引並同步跟進 `transformers 5.22`。

訓練框架改動更為深遠：過去依賴的 Weights & Biases 介面全面被取代為 `Trackio`（`--trackio.*`），且 `v0.7.1` 起已將實驗同步至私人 `lerobot-trackio` Space 設為登入者預設開啟；分散式訓練則捨棄第一代 FSDP，正式遷徙至支援二維混合分片的 `FSDP2 / HSDP`，且僅需設定 `--policy.use_peft=true` 便能正確啟動 LoRA 微調而不致誤觸全參數更新。推論層亦淘汰舊版 `async_inference`，整合為清晰的 `lerobot[remote]` 與 `lerobot-policy-server` 遠端伺服器架構。

## v0.7.1 安全與相容性治理：強制驗證自訂編碼器與環境來源

隨著社群大量上傳帶自訂程式的第三方模型與模擬環境，`v0.7.1` 於 2026 年 12 月 10 日顯著收緊了執行安全護欄：`PI0-FAST`、`FineART`、`WALL-X` 分詞器以及附帶自訂編碼器的獎勵模型，如今都必須明確傳入 `--policy.trust_remote_code=true` 才允許載入；`EnvHub` 也改為僅限從 Hugging Face Spaces 載入環境並強制確認 `--env.trust_remote_code=true`。此外，`lerobot-score` 取代舊版 RA-BC 權重腳本，`pygame` 切換至 `pygame-ce`，並從主線移除了舊版 `Reachy2` 支援，反映專案在高速膨脹下積極維持核心潔淨度的治理方向。

## 參考來源

- GitHub 官方儲存庫與版本發布說明：[huggingface/lerobot](https://github.com/huggingface/lerobot)',
  'https://github.com/huggingface/lerobot',
  timestamptz '2026-12-15 18:03:00+08'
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
  'GPU 編譯器 Triton 發表 v3.9.0：新增原子輪詢原語，深層巢狀迴圈編譯提速十倍',
  '突破兩萬星標的開源類神經網路語言與編譯器 Triton 於 2026 年秋推進至 v3.9.0，引入原子載入儲存與近似除法等語言特性，並解決深度巢狀迴圈編譯瓶頸，橫跨 NVIDIA 與 AMD 後端持續演化。',
  '## 打破 CUDA 手寫高牆，基於 MLIR 的區塊化張量編譯器

[OpenAI 起源並已獨立治理由社群維護的 Triton 語言與編譯器](https://github.com/triton-lang/triton)（GitHub 累計 20,755 顆星標、3,510 次分支，MIT 授權，主體以 MLIR 構築），目標是讓研究員與系統工程師能用遠高於手寫 CUDA 的生產力、卻又不失底層張量控制彈性的方式開發高效能深度學習算子。其理論基礎源自 2019 年 MAPL 論文〈Triton：用於區塊化類神經網路運算的中間語言與編譯器〉，將運算抽象為以程式區塊（tile）為單位的張量操作，把複雜的共享記憶體與執行緒協調交由編譯器排程。

社群至今仍維持高頻率技術交流，團隊於 2026 年 10 月 19 日在聖荷西會議中心舉辦年度 Triton 開發者大會，透過主題演講、閃電短講與海報呈現 Dialect 演進與各地硬體廠實踐經驗；而對於沒有獨立 GPU 機台的學習者，官方也推薦配合開源專案 Triton Puzzles 在純直譯器環境中練習算子設計邏輯。

## v3.9.0 語言層全面強化：原子操作語義與貼近 Python 的表達力

檢視專案於 2026 年 10 月 27 日發布的 `v3.9.0`（緊接 8 月底 `v3.8.0`）更新紀錄，Frontend 與 Dialect 層帶來多項對實戰極具價值的底層能力。首先是加入期待已久的原子記憶體原語 `tl.atomic_load` 與 `tl.atomic_store`（預設分別採用 `acquire` 與 `release` 記憶體序，且同步在 Gluon 與直譯器中可用），同時補齊 `tl.atomic_poll` 原語，讓核心能直接輪詢指標位置是否出現預期值並於逾時傳回 `False`，大幅簡化分散式自旋鎖與跨核心非同步訊號同步實作。

針對算術與語法體驗，`v3.9.0` 引入快速 FP32 近似除法 `tl.fdiv(..., approx=True)`，開放整數張量直接傳入 `tl.clamp`，並擴充前端語法支援諸如 `0 <= x <= 8` 的串聯比較、僅限關鍵字參數（keyword-only）、列表推導式元組解構以及聚合型別上的運算子方法，使核心程式碼比往常更貼近標準 Python 風格。

## 深層巢狀迴圈編譯快十倍，同步堵住編譯期錯誤與精度瑕疵

編譯器回饋速度與正確性亦是此次核心重點。團隊修復了一項關鍵效能問題：當核心內含高達第 8 層的深層巢狀迴圈時，新版編譯速度一口氣提升約 10 倍；同時讓來自內聯輔助函式（inlined helpers）回傳數值的記憶體對齊與連續性（alignment/contiguity）提示完整保留，不因模組化拆寫而遺失編譯優化機會。

在除錯體驗上，原本會在執行階段才爆發的錯誤——包括不對稱的元組解構、非法 `tl.topk` 的 `k` 值、`tl.cat` 形狀不合，以及傳給 `tl.histogram` 非 32 位元輸入——如今一律提前至編譯期立即報錯；開發者也修補了非零維度 `tl.softmax`、布林指標整數寫入與負零常數造成的錯誤結果，並校正了 E8M0 縮放因子對 `0x00`（`2^-127`）的解碼行為。

## 跨足 NVIDIA 與 AMD HIP 後端，納入 Gluon 佈局與 Proton 剖析

整體架構上，新版發布說明揭示 Triton 已不僅限於單一晶片商生態，除持續打磨 NVIDIA 與 AMD/HIP 雙後端外，更同步推進 `Gluon` 佈局系統改善與 `Proton` 效能剖析工具鏈。目前 PyPI 已直接提供對應 CPython 3.10 至 3.14 的二進位預編譯輪檔，若研究者需實驗未合併的客製 LLVM 補丁，也可依 `cmake/llvm-info.json` 鎖定版本號並以 `make dev-install-llvm` 統一建置核心與 AMD 後端，展現其作為跨平台 AI 編譯器共主的核心地位。

## 參考來源

- GitHub 官方儲存庫與發布說明：[triton-lang/triton](https://github.com/triton-lang/triton)',
  'https://github.com/triton-lang/triton',
  timestamptz '2026-12-15 18:08:00+08'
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
  '開源強化學習框架 verl 釋出 v0.10.0：原生打通 FP4 與 MXFP8 訓練側推論量化',
  '源自字節跳動 Seed HybridFlow 論文的 verl 累計逾 2.4 萬星標，2026 年底正式全面轉向 V1 PPO 架構，在 v0.10.0 統一 QAT 與低精度 rollout 量化並把版圖擴及具身代理與投機採樣。',
  '## 混合控制器與 3D-HybridEngine：解耦大規模後訓練瓶頸

[源自字節跳動 Seed 團隊 HybridFlow 論文的開源架構 verl](https://github.com/verl-project/verl)（現已運作於獨立組織 `verl-project`，GitHub 累積 24,588 顆星標、5,076 次分支，Apache-2.0 授權），是目前大型語言模型後訓練最具代表性的生產級強化學習函式庫之一。其核心競爭力在於以「混合控制器（hybrid-controller）」程式設計模型表達 GRPO、PPO 等複雜多階段訓練資料流，將運算邏輯與跨節點資料依賴徹底解耦。

為消除強化學習中「訓練器」與「生成引擎（rollout）」切換時的冗餘記憶體佔用，verl 採用 `3D-HybridEngine` 在不重起進程的情況下高效完成 Actor 模型跨卡重分片（resharding），並與 FSDP、Megatron-LM 訓練端以及 vLLM、SGLang 推論引擎深度對接，實現極高的端到端吞吐率。

## v0.10.0 全面統一低精度量化感知訓練，FP4 權重線上直推 SGLang

2026 年 12 月 3 日釋出的 `v0.10.0` 重大更新將低精度強化學習的工程整合推向新高度：團隊以單一訓練端 `compressed-tensors` 匯出邊界全面重構了量化感知訓練（QAT）與生成側量化流程，完整涵蓋 `FP8_BLOCK`、`MXFP8`、`MXFP4` 與 `NVFP4` 四種現代低位元格式，並建立清晰的組態層級設定哪些線性層或 MoE 模組納入量化。

更關鍵的是打通訓練權重即時下發至生成引擎的最後一哩路——新版不僅替 `SGLang` 新增支援 `MXFP8`、`MXFP4` 與 `NVFP4` 的線上權重熱更新（weight refit），也同步標準化 `vLLM` 的 FP8 量化路徑，使超大型推論模型得以在不爆顯存與不丟準度的前提下用低精度加速 rollout 採樣。

## V1 成為唯一主線：閒置 GPU 動態借調加速非同步採樣

在調度引擎的演化上，專案自 2026 年 11 月起正式宣布主線 PPO 訓練全面且唯一採用新一代 `V1` 引擎，徹底移除歷史包袱 `V0`（原有全非同步與一步落後策略則抽離維護於 `verl-recipe` 並錨定於 `v0.9.1`）。

回顧 9 月底推出的 `v0.9.1`，其中亮點機制 `separate_async` 已展現資源擠壓極限的能力：當單步 prompt 派發完畢後，原本在旁等待的閒置訓練端 GPU 可以透過彈性切換開關，暫時切換為 rollout 副本協助產出樣本，並依據重播緩衝區（replay buffer）內可採樣群組的飢餓閾值自動調節何時歸還算力，大幅消弭大規模非同步訓練常見的硬體氣泡。

## 2026 生態系全面爆發：跨足具身 VLA、全模態與位元級一致採樣

沿著 2026 年下半的專案里程碑觀察，verl 已從純文字 RLHF 平台長成橫跨多領域的家族矩陣：5 至 8 月間陸續釋出主打強化學習在線遙測追蹤的 `RL-Insight`、把投機解碼草稿模型與主模型共同訓練的 `verl-SpeCo`、實現 HuggingFace 與 FSDP 之間批次不變核心零落差採樣的 `vexact`，以及同時支援擴散與 `Qwen3-Omni` 多模態 DPO/GSPO 訓練的 `VeRL-Omni v0.2.0`。此外，`verl-vla` 切入模擬器與實體機器人的視覺語言動作人機協作後訓練，`VeRL-Tinker` 與 `uni-agent` 則把可控 GPU 工作節點與大規模代理訓練納入同一座技術棧，顯示後訓練基礎設施正向全模態與代理化快速擴張。

## 參考來源

- GitHub 官方儲存庫與版本發布說明：[verl-project/verl](https://github.com/verl-project/verl)',
  'https://github.com/verl-project/verl',
  timestamptz '2026-12-15 18:13:00+08'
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
  'PyTorch 原生大模訓練平台 TorchTitan 推 v0.4.0：統一 TitanRL 引擎，支援 DeepSeek V4 與 Muse Spark Open',
  'PyTorch 團隊開發的 TorchTitan 於 v0.4.0 對齊 PyTorch 2.15，把預訓練、SFT 與強化學習整併至統一引擎，新增 Muse Spark Open 816B、Kimi K3 與 Blackwell 低精度 MoE 訓練實作。',
  '## 從預訓練一路打通到強化學習：零改寫模型定義的一體化棧

[PyTorch 官方開發的大規模生成式模型訓練平台 TorchTitan](https://github.com/pytorch/torchtitan)（GitHub 已獲 6,087 顆星標與 1,150 次分支，採 BSD-3-Clause 授權）最初於 ICLR 2025 論文奠基，主打「乾淨易讀的純 PyTorch 原生實作」，讓研究員不必為了切換階段重寫模型定義。從大規模預訓練、監督微調（SFT）到強化學習後訓練，開發者只要在單一程式碼庫中宣告張量分片策略，即可透過 `DeviceMesh` 與 `DTensor` 任意堆疊組合五維平行策略：`FSDP2`/HSDP 資料平行、包含非同步 TP 在內的張量平行、支援 `1F1B`/`Interleaved 1F1B` 與 GPipe 的管線平行、兼顧全收集 KV 與 Ulysses 的上下文平行，以及結合 `DeepEP` 與 `HybridEP` 的專家平行。

平台亦在組態哲學上與傳統冗長命令列參數分道揚鑣：自 `v0.3.0` 導入強型別 Python 繼承配方與外部覆寫登錄表後，調整平行度或換模型只需撰寫簡短回傳組態物件的 Python 函式即可，並支援選擇性針對 SwiGLU、RoPE 或閘控 RMSNorm 開啟 `model.local_compile_regions` 局部編譯融合，維持極高的研究可改造性。

## v0.4.0 囊括多款 2026 前沿大模與 TitanRL 位元級重現引擎

在 2026 年 10 月 28 日發布的 `v0.4.0` 版本中，TorchTitan 正式對齊 `PyTorch 2.15`，將核心訓練與原於 8 月亮相的 `TitanRL` 統一於共用引擎之上。`TitanRL` 讓強化學習訓練端與 `vLLM` 生成推論端直接共享同一份模型定義與底層算子，並內建位元級可重現（bitwise-reproducible）的批次不變模式（batch-invariant mode），專門用來徹底排查大規模強化學習常出現的數值漂移臭蟲。

支援模型矩陣亦擴張至橫跨超大規模與多模態前沿：除了參數達 816B（啟動 42B）的 `Muse Spark Open` 與 `Muse Glimmer 30B`、具備 KDA/MLA 混合注意力與 `LatentMoE` 加上注意力殘差管線的 `Kimi K3`，以及附稀疏注意力與多 token 預測除錯配方的初代 `DeepSeek V4` Flash/Pro 實作外，還正式納入高達 2.4T 總參數（啟動 95B）的 `Qwen3.8`、`Qwen4 35B-A3B`、`Qwen3.8-Flash-Next 125B-A6B`、Llama 3 1B–405B、gpt-oss 120B 與擴散模型 FLUX。

## Blackwell 低精度 MXFP8/NVFP4 與彈性確定性資料管線落地

針對大規模稀疏混合專家（MoE）訓練瓶頸，`v0.4.0` 深度整合 `Dist-MoE`，把專家分派（dispatch）、計算與結果合併（combine）融合成高效管線，並替 NVIDIA SM100 以上架構提供融合 MLA 與 SwiGLU 的 `DeepSeek V3` BF16/MXFP8 配方。在硬體精度前沿，Blackwell 架構上的 `MXFP8` 已支援由 FSDP 託管預處理權重並融合微批次梯度累積，同時把實驗性的 `NVFP4` 低位元支援延伸進分組 MoE 線性層。

生態系外圍擴展同樣活躍：2026 年 10 月 DatologyAI 釋出針對 TorchTitan 的 `Zephon` 資料載入器整合——即便中途動態增減 GPU 數量仍能維持完全相同的訓練批次順序（彈性確定性）；此外 AMD 亦持續維護專用分支，展現該架構在異質算力上的可移植性。

## 參考來源

- GitHub 官方儲存庫與發布說明：[pytorch/torchtitan](https://github.com/pytorch/torchtitan)',
  'https://github.com/pytorch/torchtitan',
  timestamptz '2026-12-15 18:18:00+08'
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
  'DeepSeek 釋出 DeepGEMM 2026 多波更新：DeepJIT 運行時編譯免裝載 CUDA，推進 Mega MoE 與昇騰移植',
  '累計 9,279 星標的簡潔 GPU 張量核心算子庫 DeepGEMM，2026 年陸續加入 Mega MoE 通訊融合、FP8 隨機捨入與 Sparse Indexer，並在 H800 衝上 1,550 TFLOPS 後衍生 Ascend 版本。',
  '## 擺脫繁重 CUTLASS 樣板，以 DeepJIT 打造可讀與極速兼備的核心庫

[DeepSeek 開源的 CUDA 張量核心運算庫 DeepGEMM](https://github.com/deepseek-ai/DeepGEMM)（GitHub 累計 9,279 顆星標、1,599 次分支，MIT 授權）定位相當鮮明：把現代大型語言模型最關鍵的運算原語——涵蓋 `FP8`、`FP4`、`BF16` 矩陣乘法（GEMM）、將專家通訊與計算重疊的融合 MoE（Mega MoE）、閃電索引器多查詢注意力計分（MQA scoring）與超連接（HyperConnection）——收斂進單一簡潔的高效 CUDA 程式碼庫。

不同於傳統動輒引入龐大樣板元程式設計的工程方案，DeepGEMM 雖借鑑了 CUTLASS 與 CuTe 的部分設計理念，卻刻意避開重度樣板與複雜代數包裝，只保留少量精煉核心函式。所有核心皆在程式執行期間透過自研 `DeepJIT` 即時編譯生成，開發者安裝套裝時完全無須歷經漫長的離線 CUDA 編譯，既能達成最高曾在 H800 締造 **1,550 TFLOPS** 的效能表現，也成了研究 NVIDIA GPU 算子極致調校的活教材。

## 2026 技術路線圖：從 Mega MoE 融合到 FP8 隨機捨入與 mHC

翻開儲存庫從 2025 年底至 2026 年 11 月 26 日的連續更新紀錄，可見 DeepSeek 正不斷將內部前沿架構的算子需求第一時間開源沉澱。2026 年 4 月 16 日團隊一口氣推出 `Mega MoE`、`FP8xFP4` 混合精度矩陣乘、`FP4` 索引器以及程式相依啟動（PDL）加速與更快的 JIT 編譯；9 月 10 日接續補齊稀疏索引器（Sparse Indexer）、`Mega Gate` 與超連接變體 `Mega mHC`。

到了最新 2026 年 11 月 26 日的提交中，DeepGEMM 進一步在 `Mega MoE` 中納入融合 RMSNorm 與多項低延遲最佳化，並替 FP8 GEMM 補上工程界高度重視的「隨機捨入（stochastic rounding）」與偏置項（bias）支援，降低極低精度訓練與長程推論下的系統性量化截斷誤差。

## 橫跨 Hopper 與 Blackwell 架構差異，衍生 DeepGEMM-Ascend

在硬體世代相容與架構細節上，DeepGEMM 目前鎖定 NVIDIA Hopper（`SM90`）與 Blackwell（`SM100`）架構，環境需求包含 `CUDA Toolkit 12.9+`、`CUTLASS 4.0+`、支援 C++20 的編譯器與 `PyTorch 2.3+`——團隊特別指出因 NVCC 12.9 已自動處理 FFMA 指令交錯（interleaving），早期針對舊編譯器設計的後編譯二進位修補自重構後便不再需要。

介面設計高度貼近 MoE 實戰：分組 GEMM 刻意只沿 M 軸分組並串接成單張連續張量以適配動態專家 token 分配（`m_grouped` 對應前向／預填充、`k_grouped` 服務 MoE 權重反向傳播），並額外提供搭配 CUDA Graph 與 `DeepEP` 的遮罩版分組介面。硬體規範上，`SM90` 僅支援 NT 記憶體佈局且縮放因子須為轉置對齊的 FP32；`SM100` 則全面打通所有佈局、支援四個 `UE8M0` 打包為單一 `int32` 的緊湊縮放格式以及 `[1, N]` 偏置向量原位融合。此外，2026 年 9 月 30 日團隊更宣布推出獨立對應國產加速卡的分支 `DeepGEMM-Ascend`，搭配局部域最佳化將極簡哲學推向跨平台佈局。

## 參考來源

- GitHub 官方儲存庫與更新紀錄：[deepseek-ai/DeepGEMM](https://github.com/deepseek-ai/DeepGEMM)',
  'https://github.com/deepseek-ai/DeepGEMM',
  timestamptz '2026-12-15 18:23:00+08'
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
  'DeepSeek FlashMLA 演進揭曉：移除 Hopper 聚焦 DeepSeek-V4.1 與 FP4 快取，昇騰 NPU 飆上 98.5% 峰值',
  '逾 1.3 萬星標的開源潛在注意力算子庫 FlashMLA 於 2026 下半年歷經破壞性重構，支援 DeepSeek-V4.1 與 FP8/FP4 KV 快取，更讓昇騰 950 NPU 稀疏預填充算力逼近 425 TFlops。',
  '## 支撐 DeepSeek-V4.1 的稀疏注意力與融合算子核心

[DeepSeek 維護的高效能潛在注意力算子庫 FlashMLA](https://github.com/deepseek-ai/FlashMLA)（GitHub 已累積 13,364 顆星標與 1,310 次分支，採 MIT 授權）是驅動新一代旗艦模型 `DeepSeek-V4.1` 推論加速的核心基座，同時覆蓋 NVIDIA GPU 與華為昇騰（Huawei Ascend）NPU 兩大算力平台。儲存庫內不僅收錄支撐「DeepSeek 稀疏注意力（DSA）」的 token 級稀疏預填充（prefill）與解碼（decoding）核心——配合低位元 `FP8` 與 `FP4` 格式 KV 快取大幅壓縮記憶體頻寬瓶頸——亦整合稠密注意力的前向與反向傳播算子。

針對注意力計算前後極易產生多餘記憶體讀寫的零碎步驟，團隊自 2026 年 9 月 10 日隨著 `DeepSeek-V4.1` 算子釋出時便同步打造高整合度的單一融合核心，一口氣把 `Q-norm`（註：用於 V4 而 V4.1 未使用）、`Q-RoPE`、核心注意力、共軛 `O-RoPE` 以及最終轉型 `cast-to-FP8` 全數熔進同一道 GPU 核函式，在維持同等峰值效能下省去大量中間張量寫回成本。

## 2026 年 9 月底破壞性分水嶺：切斷 Hopper 與早期模型包袱

專案在 2026 年 9 月 30 日投下重大技術公告，採取果斷的架構斷捨離：當次釋出徹底移除了對 NVIDIA Hopper 顯卡以及過往世代模型（包含 DeepSeek V3、V3.2 與 V4.0）的向後相容，同時改寫了 `FP8 / FP4 KV cache` 的底層儲存格式。

官方也在 README 頂部明確警示，新版與過往版本完全不相容，任何仍需在 Hopper 顯卡執行舊模型或依賴舊版 KV 快取配置的團隊，都必須明確將工作區固定切換至鎖定的歷史提交節點（`ba89a346`），反映 DeepSeek 為極致壓榨新硬體與新一代模型設計而不妥協於舊包袱的工程路線。在 NVIDIA 側環境需求亦提升至 `SM100 / SM103` 與 `CUDA 13.1` 以上（官方強烈建議 `CUDA 13.2+` 以取用原生 `cvt.rn.bf16x2` 指令加速量化解碼），且基準測試相依 `TileLang`、`Tile-Kernels` 與 `DeepGEMM`。

實測成績印證了重構帶來的算力上限：在 B200（CUDA 13.3）平台上，結合 `norm+RoPE+attn+RoPE+cast` 的融合稀疏核心（在 CUDA 端採預先重排 `q_b_proj` 與 `wv_proj` 權重換取省下中繼讀寫）於預填充可跑出高達 **1,460 TFlops**、解碼達 **950 TFlops**；純 MLA 稀疏算子預填充與解碼亦分別達 1,350 與 1,024 TFlops，SM100 稠密 MHA 前向更創 1,460 TFlops（僅限 CUDA）。

## 華為昇騰 950 實測進化：預填充 425 TFlops 衝達 98.5% 硬體極限

更受硬體與系統社群矚目的亮點，在於 FlashMLA 針對昇騰 950 NPU 連續兩波高密度最佳化與罕見詳實的公開數據與技術報告。2026 年 9 月 30 日首度釋出昇騰稀疏注意力預填充與解碼算子時，預填充便已跑到 **410 TFlops**（達硬體峰值 95%）、解碼達 **360 TFlops**（83% 峰值），同時替融合核心的解碼效能再拉高 10% 至 15%，並罕見附上中英文版優化深潛技術報告剖析演算法細節。

短短兩個月後於 11 月 26 日，團隊不僅補齊了昇騰 950 與 950DT 平台完整的五合一融合算子，更將既有稀疏算子進一步榨出剩餘餘裕——預填充速度推進至 **425 TFlops（高達 98.5% 硬體理論極限）**，解碼亦提升至 **372 TFlops（86.1% 硬體極限）**，展現異質國產 NPU 在高強度底層算子共設下的驚人潛力。

## 參考來源

- GitHub 官方儲存庫與技術更新紀錄：[deepseek-ai/FlashMLA](https://github.com/deepseek-ai/FlashMLA)',
  'https://github.com/deepseek-ai/FlashMLA',
  timestamptz '2026-12-15 18:28:00+08'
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
  'NVIDIA TensorRT-LLM v1.4.0rc7 聚焦代理世代重構：原生適配 Vera Rubin、Blackwell 與 4 位元 MLA',
  '累計逾 1.5 萬星標的 NVIDIA TensorRT-LLM 於 2026 年 12 月 15 日釋出 v1.4.0rc7，以 Modeling V2 支援 Kimi K3 與 DeepSeek-V4.1-Flash，並透過系列部落格詳解 KV Cache V2 與 NVFP4 優化。',
  '## 橫跨大語言模型與視訊生成，為 Blackwell 與 Vera Rubin 而生

[NVIDIA 開源的高效能推論框架 TensorRT-LLM](https://github.com/NVIDIA/TensorRT-LLM)（GitHub 已累計 15,270 顆星標與 3,032 次分支，涵蓋 Blackwell 與 Rubin 等技術主題）結合 Python 模型定義介面與 C++/Python 雙層執行期調度，透過客製 CUDA 核心將大語言模型與視覺生成（Visual Gen）的推論吞吐與延遲壓到極限。

檢視專案 2026 年下半接連釋出的開發版與技術部落格，整套引擎已全面對齊 `GB200`/`GB300` 與次世代 `Vera Rubin`（`NVL72` 與 `SM107`）平台，甚至納入 `RTX PRO 6000（SM120）` 工作站顯卡，並特別鎖定「代理式工作負載（agentic workloads）」與多輪強化學習推論這兩大新興場景展開系統級重構。

## v1.4.0rc7 前瞻直擊：Modeling V2 齊納 Kimi K3 與 DeepSeek-V4.1-Flash

在 2026 年 12 月 15 日甫釋出的最新候選版 `v1.4.0rc7` 中，NVIDIA 大幅擴充 `Modeling V2`（團隊為代理時代重新設計的模組化模型建模架構）的支援名單：加入四張 `RTX PRO 6000` 執行 `DeepSeek-V4.1-Flash` 及九款 `GB300` 部署佈局兼顧有界生成重播、Rubin（SM107）超低延遲 `Kimi K3 NVFP4 Helix16` 目標、`Qwen4-35B-A3B` 含推理解析控制器與 `Nemotron`（配備 NVSA 稀疏注意力、GDP 循環層與 shortcut MoE）、單一 GB300 機盤服務 `Inkling-2-Small`，以及預量化 NVFP4/FP8 的 `MiniMax-H3`。

API 層則因應 Responses API 啟動需求強制將 `openai` 最低相依提升至 `1.108.1` 以上，並移除 `lark`、`omegaconf`、`optimum` 等冗餘相依套件；官方同時在發行筆記中坦率揭露已知邊界議題，包括預設 `KVCacheManagerV2` 在 GB200 暖機後原地成長可能拖慢啟動數倍、搭配區塊預填充溢出時可能崩潰、GPT-OSS-120B 在單張 80GB 顯卡預設易 OOM，以及 Mistral Large 4 跨主機缺 NVLink 織網恐卡死等現場細節。

## 年底十大系統技術突破：KVCache V2、NVFP4 MLA 與 MLPerf RL 實績

透過儲存庫首頁列出的 2026 年 10 至 12 月多篇工程深潛文章，更可一窺其底層創新軌跡：11 月底發表的 `KVCacheManagerV2` 重寫了 KV 快取記憶體生命週期管理；`NVFP4 MLA` 把多頭潛在注意力的快取儲存與計算雙雙壓進 4 位元格式；`DeCo-Attention`（12 月 1 日）更把高精準快速 4-bit 注意力帶入影片生成管線。

針對超大規模稀疏模型與分散式強化學習，NVIDIA 陸續導入 `Dense DWDP` 分散式權重資料平行化擴展至 Vera Rubin NVL72、在交換器內部複製專家消除 MoE 預填充負載不均的 `ISER-MoE`、加速精確 Top-K 挑選的 `GVR V2`，並直接以 `TensorRT-LLM for RL` 驅動 `Vera Rubin` 跑出 MLPerf Training v6.1 上極速的 `Qwen3.5 397B GRPO` 成績，徹底打通推論引擎與後訓練生態的界線。

## 參考來源

- GitHub 官方儲存庫與發布說明：[NVIDIA/TensorRT-LLM](https://github.com/NVIDIA/TensorRT-LLM)',
  'https://github.com/NVIDIA/TensorRT-LLM',
  timestamptz '2026-12-15 18:33:00+08'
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
  '即時語音代理框架 LiveKit Agents 推 v1.9.3：導入決策護欄、即時雙向翻譯與 GPT-6 多模態串接',
  '累積 1.55 萬星標的開源即時視聽代理框架 LiveKit Agents 於 2026 年 12 月中連續升級至 v1.9.3，新增可在對話輪次間攔截或強制切換工具的 DecisionGuardrail 與即時翻譯工作階段。',
  '## WebRTC 與電信級語音底座，一站整合語意輪替與 MCP 工具

[LiveKit 開源的 Python 即時語音與多模態代理框架 `livekit/agents`](https://github.com/livekit/agents)（GitHub 已累計 15,598 顆星標與 4,301 次分支，採 Apache-2.0 授權）專為在伺服器端運行「看得見、聽得懂且低延遲互動」的可程式化對話參與者打造。其核心以 `Agent`、`AgentSession` 與負責調度任務和接聽連線的 `AgentServer` 為骨幹，原生整合 WebRTC 跨平台 SDK、SIP 電話網路（能主動撥出與接聽真實來電）以及與客戶端即時交換狀態的 RPC 與資料 API。

在對話流暢度與開發工程支援上，框架內建基於 Transformer 的「語意輪替偵測（semantic turn detection）」來精準判斷用戶是否真正說完以減少搶話；只需一行程式碼即可掛載任何 MCP 伺服器工具，支援透過 `function_tool` 將會話直接移交下一個專責代理（multi-agent handoff）接棒對話，並提供統一抽象 `LiveKit Inference` 一站接通 `deepgram/nova-3`、`google/gemma-4-31b-it` 與 `cartesia/sonic-3`。同時框架內建 AI 評判者測試套件，並替編碼助手備妥 `LiveKit Docs MCP` 與專屬 `Agent Skill` 規範套件。

## v1.9.3 上線「決策護欄」Beta，可在發言與工具呼叫之間即時踩煞車

於 2026 年 12 月 14 日釋出的 `livekit-agents v1.9.3` 帶來核心可控性更新：Beta 版 `DecisionGuardrail`。開發者可將決策模型（例如 `openai/gpt-6-luna-decisions`）掛進三個即時節點——用戶輪替開始前、模型即將送出的單句輸出以及代理完成整輪回應後，藉此攔截辱罵與威脅來話直接掛斷（如設定 `abusive > 0.8` 立即結束通話）、動態引導本輪系統提示，甚至由護欄直接調用工具並強制指定語言模型下一步必須執行的工具選擇。

同一版亦納入三項新模型與語音引擎：Fish Audio 的語音對語音模型 `realtime-1-mini`、Google 支援影音同步的 `gemini-3.8-live` 數位化身，以及 Cartesia `sonic-3.6` 語音合成；工程細節上亦將 `BlingFire` 與基礎斷詞器改為把換行符視為句尾邊界讓條列清單更快唸出，支援開啟 NVIDIA 說話人分離後替逐字標註 `speaker_id`、`StopResponse` 取消預生成回覆，並完整尊重 `NO_PROXY` 設定。

## v1.9.2 串接 Gemini Live 即時翻譯，並修補日誌與相依安全鏈

往前對照 12 月 10 日剛發布的 `v1.9.2`，框架不僅納入 OpenAI 的 `gpt-6-luna`、`gpt-6-sol`、`gpt-6-astra` 與 `gpt-6.1-sol`、StepFun `stepaudio-2.5-asr-stream` / `stepaudio-3-asr-max`、微軟 `mai-transcribe-2-streaming` 與 Fish Audio `live-3` 雙工模型，更透過 `TranslationSession` 原生打通 `google/gemini-4-live-translate`，讓會議進行中途也能動態切換目標語言。

同時 `v1.9.2` 也完成多項資安加固：從錯誤日誌與追蹤鏈路全面遮罩機敏敘述並移除 Google 語音複製金鑰記錄，並在 LangChain 外掛中將存有快取投毒及不受信資料執行風險的 `orjson` 替換為 `meteorjson`，展現框架走進企業即時客服與醫療通話現場的成熟度。

## 參考來源

- GitHub 官方儲存庫與發布說明：[livekit/agents](https://github.com/livekit/agents)',
  'https://github.com/livekit/agents',
  timestamptz '2026-12-15 18:38:00+08'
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
  '開源代理沙盒 E2B 發布 SDK v2.68.0：去重型 HTTP 相依、強化 Bun 代理與隨機密鑰佔位符',
  '累積逾 1.52 萬星標的企業級 AI 安全隔離執行環境 E2B 於 2026 年 12 月中同步推進 JS 與 Python SDK 至 v2.68.0，涵蓋桌面電腦操控、程式碼直譯器與跨三雲微虛擬機自託管生態。',
  '## 替不受信 AI 生成程式碼築牆：從指令沙盒到瀏覽器電腦操作

[開源安全沙盒基礎設施 E2B](https://github.com/e2b-dev/E2B)（主庫已累計 15,249 顆星標與 1,216 次分支，底層執行期 `e2b-dev/runtime` 另有 1,950 顆星標以 Go 編寫，皆採 Apache-2.0 授權）聚焦解決代理時代最關鍵的安全性問題——讓 AI 生成的任意程式碼在完全隔離的雲端沙盒安全運行。團隊同時提供完整的 TypeScript/JavaScript（`e2b`）與 Python（`e2b`）雙語軟體開發套件，幾行程式碼就能以 `Sandbox.create()` 啟動沙盒並透過 `commands.run()` 執行命令。

針對更具體的代理任務型態，E2B 將能力模組化為兩套專職套件：`@e2b/code-interpreter`（與對應 Python `e2b-code-interpreter`）提供持久化 Jupyter 風格狀態的 `runCode()` 互動直譯體驗；`@e2b/desktop` 則打開「電腦使用（Computer Use）」能力，允許代理直接啟動 Google Chrome、模擬滑鼠與鍵盤輸入、擷取螢幕截圖並進行遠端桌面串流。

## v2.68.0 雙語同步重構：自製極簡 Typed HTTP 客戶端與 Bun 原生代理

2026 年 12 月 14 日，`e2b` JavaScript SDK 與 `@e2b/python-sdk` 雙雙跨入 `v2.68.0`。在 JS 端團隊進行了大幅瘦身重構：徹底卸載原本相依的 `openapi-fetch`，改以一套由 `openapi-typescript` 型別結構驅動的極簡內部 `HttpClient<paths>` 取而代之，同時在 `Sandbox` 狀態判斷改為直接辨識無回傳 body 的 `404`（找不到）與 `409`（已暫停）HTTP 狀態碼，防止空回應造成解析例外。

針對日益普及的邊緣與多元 JS 執行期，新版新增 Bun 環境原生 `proxy` 選項支援；若偵測到瀏覽器、Deno、Cloudflare Workers 或 Vercel Edge 等不支援環境（或無法載入 `undici` 的 Node.js），改為明確拋出 `InvalidArgumentError` 而非靜默繞過代理導致資安破口。同日發布的 `@e2b/dockerfile-utils v0.1.3` 亦為無 Unicode 屬性跳脫正規表達式支援的引擎（如 Jco 下的 StarlingMonkey）加入純 ASCII 降級相容。

## 隨機密鑰佔位符防外洩，明訂逾時與檔案格式嚴格驗證

在安全性與開發防呆層面，Python 與 JS v2.68.0 同步納入多項嚴謹設計：首先是支援「隨機化密鑰佔位符（randomized secret placeholders）」——呼叫 `Secret.create` 可啟用 `randomizedPlaceholder`，除非明確將其設為 `false` 否則拒絕退回容易被猜測的預設 `${e2b.secrets.<name>}` 樣板，確保真實憑證絕不會在代理工作階段中輕易洩露。

此外，`lifecycle.onTimeout`（Python `on_timeout`）正式將預設行為明訂且文件化為直接終止並釋放的 `kill`；檔案讀取介面 `files.read` 與 `Volume.readFile` 若傳入未定義格式或明確傳入 `null` / `None`，現在會立即拋出異常而不致回傳誤導性的 `None`，幫助開發團隊更早捕捉整合錯漏。

## 支援 Terraform 一鍵微服務自建，跨足三大公有雲與通用 Linux

儘管官方提供雲端託管與 E2B Cookbook 各種框架整合範例，企業若有合規與網路隔離要求，仍可依據 `e2b-dev/runtime` 提供的 `embed` 與 Terraform 腳本把整套沙盒叢集部署在自家設施。目前該架構已正式支援 AWS、Google Cloud（GCP）、Microsoft Azure 以及標準通用 Linux 主機，成為打造自主企業編碼代理與瀏覽器測試叢集的主流開源選型。

## 參考來源

- GitHub 官方儲存庫與版本發布說明：[e2b-dev/E2B](https://github.com/e2b-dev/E2B)',
  'https://github.com/e2b-dev/E2B',
  timestamptz '2026-12-15 18:43:00+08'
);

commit;