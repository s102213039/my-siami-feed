BEGIN;

-- 2026-12-15 第三批 AI 開源深度解析，前兩組共六篇。
-- SGLang、Ollama、ComfyUI、Dify、Haystack 已在既有 seed，這批不重複。
-- 架構與程式片段來自當日淺層 clone 後打開的原始碼。

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Candle：Rust 極簡機器學習框架', 'Candle 是 Rust 機器學習框架，Tensor 能在 CPU、CUDA 與 Metal 上運算。它以 safetensors 載入權重，並內建 LLaMA 推論。', '## 架構

Candle 0.11.1 在根 Cargo.toml 自稱為 Minimalist ML framework。README 與 candle-core/src/lib.rs 的目標是縮小引擎以便 serverless 推論、拿掉 Python，並接上 safetensors 與 tokenizers。

職責拆成 candle-core（Tensor 與裝置）、candle-nn（VarBuilder）、candle-transformers 與 candle-examples。flash-attn、kernels 與 onnx 在 workspace exclude，不進預設編譯。

Device 只有 Cpu、Cuda、Metal。DeviceLocation 用 gpu_id 標出同一張卡上的多個 Device。Tensor 是 Arc 包住的 Tensor_，storage 為 Arc<RwLock<Storage>>，另帶 Layout、BackpropOp 與 dtype。註解寫 clone 便宜，只改 shape 或 stride 時不複製資料。CPU 的 with_context 套私有 rayon 池；CUDA 與 Metal 直接跑閉包。

## 核心模組

DType 含整數、BF16、F16、F32、F64 與 F8、F6、F4。supports_bf16 在 CPU 為假。cpu_backend 的 matmul 碰到 BF16 時，註解寫尚無 bf16 gemm，先升 F32 再乘再縮回。

Tensor::new 把陣列收成 CpuStorage，空陣列或長度不一會 bail。to_device 在同一裝置只淺拷貝。已實作 CPU 與 CUDA、CPU 與 Metal，以及 CUDA 之間的 transfer_to_device。CUDA 與 Metal 互轉會 bail，訊息是 not implemented yet。same_device 對 Metal 比物件，對 CUDA 只比 location，因為同一 GPU 共用一條 stream。

safetensors::load 用 std::fs::read 整檔讀入。大權重走 MmapedSafetensors::multi，memmap 後用 yoke 綁標頭，同名張量留最後一個檔。VarBuilder::from_mmaped_safetensors 是 unsafe，契約繼承 memmap2。QTensor 持有 QStorage 與 PackedCache，GgmlType 來自 k_quants。

## 關鍵程式

llama/main.rs 用 hf-hub 下載權重。預設是 meta-llama/Meta-Llama-3-8B，同檔還列 Llama 2、3.1、3.2 與 SmolLM2。dtype 預設 F16。大模型讀 safetensors index，再經 mmap 的 VarBuilder 呼叫 Llama::load。KV cache 打開後，首 token 之後每次只送 1 個 token。repeat_penalty 預設 1.1；temperature 小於等於 0 用 ArgMax，遇到 eos 或 </s> 停止。

forward 先 embedding，逐層 Block，只留最後時間步，lm_head 再轉 F32。load 對每層 unwrap，缺鍵會 panic。Attention 對 q、k 做 RoPE，開 cache 就 cat 後 contiguous。沒有 flash-attn 時先升 F32；未編譯該 feature 時 flash_attn 是 unimplemented!。matmul 要求兩側 rank 至少 2 且相同，否則 ShapeMismatchBinaryOp。右邊為二維時，broadcast_matmul 把 batch 折成一次乘法，避免複製整張 lm_head。

candle-core/src/tensor.rs

```rust
    pub fn matmul(&self, rhs: &Self) -> Result<Self> {
        let a_dims = self.shape().dims();
        let b_dims = rhs.shape().dims();

        let dim = a_dims.len();

        if dim < 2 || b_dims.len() != dim {
            Err(Error::ShapeMismatchBinaryOp {
                lhs: self.shape().clone(),
                rhs: rhs.shape().clone(),
                op: "matmul",
            }
```

candle-transformers/src/models/llama.rs

```rust
    pub fn forward(&self, x: &Tensor, index_pos: usize, cache: &mut Cache) -> Result<Tensor> {
        let (_b_sz, seq_len) = x.dims2()?;
        let mut x = self.wte.forward(x)?;
        for (block_idx, block) in self.blocks.iter().enumerate() {
            x = block.forward(&x, index_pos, block_idx, cache)?;
        }
        let x = self.ln_f.forward(&x)?;
        let x = x.i((.., seq_len - 1, ..))?.contiguous()?;
        let logits = self.lm_head.forward(&x)?;
        logits.to_dtype(DType::F32)
    }
```

## 適用情境

README 起步是 CPU 上 randn 再 matmul，有 GPU 改 new_cuda(0)，偵測失敗則退回 CPU。範例加 --features cuda。MKL 或 Accelerate 須 extern crate，否則找不到 sgemm_。適合小型 Rust 推論，以及 README 的 WASM 示範（whisper、LLaMA2）。模型含 LLaMA、Whisper、Stable Diffusion，格式為 safetensors、npz、ggml、PyTorch。pyo3 是 Python 入口。範例目錄另有 mnist-training。

## 限制

CUDA 與 Metal 不能直接 to_device。CPU 沒有 BF16 GEMM。CUDA 抽半精度隨機數時先產生 F32。flash attention 缺 feature 會停在 unimplemented!。KV cache 是 cat 再複製，不是分頁快取。Llama::load 的 unwrap 讓單層錯誤變成 panic。整檔 load 不適合超大權重。

README FAQ：Llama 2 tokenizer 會 401；Docker 要自設 CUDA_COMPUTE_CAP；flash-attention 配 gcc-11 會讓 NVCC 報錯；WSL 從 /mnt/c 載模型會很慢。授權是雙授權，根目錄有 LICENSE-MIT 與 LICENSE-APACHE，Cargo.toml 寫 MIT OR Apache-2.0。GitHub API 的 spdx_id 只回 Apache-2.0。
', 'https://github.com/huggingface/candle', timestamptz '2026-12-15 13:00:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Fish Speech：S2-Pro 雙自迴歸與 Drama 3', 'Fish Speech 把文字與參考音編成多碼本幀，再以因果 DAC 還原波形。S2-Pro 用慢快雙自迴歸，Drama 3 用 MoE 骨幹與碼本塔。', '## 架構

Fish Speech 3.0.0 由 checkpoint 的 `config.json` 分叉。`init_model` 見 `model_type` 為 `fish_omni` 就載 Drama 3 的 `FishOmniModel`，否則載 S2-Pro 的 `DualARTransformer`。README 寫前者 35B-A3B（每 token 約 3B 啟動），後者約 4B。兩者都先出多碼本幀，再交同一套因果 DAC。Drama 3 若缺 `codec.pth`，改用同層 `s2-pro/codec.pth`。

S2-Pro 慢速 Transformer 每步抽一個主 token。詞表預留 4096 個 `<|semantic:i|>`，logit bias 只放行語義帶與 `<|im_end|>`。快速支路再沿碼本軸自迴歸，`n_fast_layer` 預設 4。張量是 `(1 + num_codebooks, T)`，第 0 列是 token，碼本數與大小讀 checkpoint。

Drama 3 骨幹是 Qwen3.5-MoE。每層依 `layer_types` 走 `FullAttention` 或 `GatedDeltaNet`，前饋為 `SparseMoeBlock`。`materialize` 按位元組把層分到多張 GPU，塔在 `tower_device`。一幀為 `[主 token, code0, ..., codeN-1]`，code0 是主 token 減去語義起點；文字列只有第 0 列有 id。塔型別 `codebook_mtp_shared` 預測後面的碼。語義幀把第 1 到第 K 本加進文字 embedding，再除以 `sqrt(1+K)`。

`modded_dac_vq.yaml` 的 DAC 為 44100 Hz，encoder rates `[2, 4, 8, 8]`，hop 512，幀長 2048。量化器 9 本、每本 1024、語義碼本 4096。`encode` 先補到幀長倍數，`from_indices` 解回波形。註解估算 600 幀約 27.9 秒。

## 核心模組

`main` 預設 bfloat16。Drama 3 拒絕 `--compile`。`encode_audio` 轉單聲道、重採樣後 `codec.encode`。

`generate_long` 有參考音時，system 句接 `<|speaker:i|>` 文稿與 `VQPart`。對話以 `<|im_start|>` 包角色，assistant 用 `<|voice|>` 起頭。VQ 第 0 本加上 `semantic_begin_id` 成為主 token。

說話者文字先拆輪，再按預設 200 位元組、最多 5 人分批。`generated_codes` 去掉 prompt 與結尾 `<|im_end|>`，寫回對話。prompt 超過 `max_seq_len - 2048` 會拒絕。慢速步另以 temperature 1.0、top-p 0.9 抽樣，語義 token 若落在最近 10 幀就改用這次。`repetition_penalty` 被略過。預設每塊 1024 幀、temperature 0.7、top_p 0.7、top_k 30。

Drama 3 以約 300 UTF-8 位元組、最多 3 個說話者切塊，優先句末，並保護特殊符號與方括號。第一塊會釘住，再留最近一塊；超過 8192 列就丟最舊近期塊。每個片段單獨 tokenize，說話者限 0 到 15。`max_new_tokens <= 0` 時分塊 600 幀、單塊 2048 幀。prompt 上限 8192 列，預填每 128 列。碼本取去掉 EOS 後的 `frames[:, 1:]`。

`TTSInferenceEngine.inference` 把請求送進 `llama_queue`。Drama 3 的說話者標記後加空白。解碼呼叫 `DAC.from_indices`，串流先送 WAV 頭再拼全段。

## 關鍵程式

第一段是慢速主 token 進入快速碼本。第二段把文字與參考碼排成同一張表。

fish_speech/models/text2semantic/inference.py

```
    codebooks = [main_token_normal]

    input_pos = torch.tensor([0], device=hidden_states.device, dtype=torch.long)
    model.forward_generate_fast(hidden_states, input_pos)

    a = codebooks[0] - model.config.semantic_begin_id
    a = torch.clamp(a, min=0, max=model.config.codebook_size - 1)

    hidden_states = model.fast_embeddings(a)
    codebooks.append(a)
```

fish_speech/models/text2semantic/fish_omni/generate.py

```
    rows = []
    for segment in segments:
        if isinstance(segment, str):
            ids = torch.tensor(tokenizer.encode(segment).ids, dtype=torch.long)
            text_rows = torch.zeros((len(ids), 1 + num_codebooks), dtype=torch.long)
            text_rows[:, 0] = ids
            rows.append(text_rows)
        else:
            codes = segment.to(device="cpu", dtype=torch.long)
            main = codes[:1] + config.semantic_start_token_id
            rows.append(torch.cat((main, codes)).T)
```

## 適用情境

S2-Pro 分三步：參考 wav 到 `fake.npy`、文字到 `codes_N`、再解 wav。Drama 3 一次帶 `--prompt-audio` 與 `--output`。伺服器以 msgpack 提供 `POST /v1/tts`，並可把參考音存成 `reference_id`。README 寫約 10 到 30 秒參考音可複製音色。

## 限制

授權是 Fish Audio Community License 1.0，GitHub SPDX 為 `NOASSERTION`。研究與非商業免費；商業使用限年營收低於 50 萬美元，超過後有 90 天過渡。自助式 Hosted Service 須另簽。未經同意不得模仿可識別的人，也不得用產出去訓練另一個語音模型。README 寫 S2-Pro 權重屬 Fish Audio Research License。

Drama 3 跑在 NVIDIA GPU。文件把 CPU、MPS、ROCm 與 `--compile` 列為不可用；SM80 以前改 float16，且尚未實機驗證。FP8 需要 `bsgemm-moe` 與 SM89，否則反量化。`--seed` 只固定抽樣，不能固定音色。
', 'https://github.com/fishaudio/fish-speech', timestamptz '2026-12-15 13:05:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'CTranslate2 上的 Whisper 轉錄與分段', 'faster-whisper 以 CTranslate2 解碼 Whisper，PyAV 解音檔，Silero VAD 去靜音，束搜尋與溫度回退逐窗轉錄。', '## 架構

faster-whisper 1.2.1 用 CTranslate2 的 `ctranslate2.models.Whisper` 做編碼與解碼。`download_model` 依 `tiny`、`large-v3`、`turbo` 等名稱，從 Hugging Face 的 Systran、distil-whisper 或 mobiuslabsgmbh 倉庫做 `snapshot_download`，只收 `config.json`、`preprocessor_config.json`、`model.bin`、`tokenizer.json` 與 `vocabulary.*`。`config.json` 必須含 `lang_ids`、`suppress_ids`、`suppress_ids_begin`。

`decode_audio` 用 PyAV 把第一條音軌重採樣到 16 kHz，s16 除以 32768 成 float32，不呼叫系統 FFmpeg。`FeatureExtractor` 以 Hann 窗、n_fft 400、hop 160 做 STFT，乘 80 維 mel，log10 後抬到最大值減 8，再換成 `(log_spec + 4) / 4`。預設 30 秒一塊，`pad_or_trim` 把幀數補或裁到 3000。

逐段 API 滑窗呼叫 `encode` 與 `generate_with_fallback`，依時間戳 token 移動 seek；`segments` 要迭代才解碼。批次 API 預設一次送 8 塊。README（v1.1.0）寫 large-v2、FP16、beam 5 的 13 分鐘音檔約 1 分 3 秒、4525MB，batch 8 約 17 秒，並稱可比 openai/whisper 快到約 4 倍。

## 核心模組

建構時 `device` 可為 cpu、cuda 或 auto，`compute_type` 交給 CTranslate2 量化。`cpu_threads` 與 `num_workers` 分別是 intra 與 inter threads。多張 GPU 時 `encode` 把輸出設成 `to_cpu=True`，避免下一次 `generate` 落在另一張卡。時間常數是 stride 2、精度 0.02 秒、最長 448 個 token。

多語 prompt 以 `<|startoftranscript|>`、語言 token、`<|transcribe|>` 或 `<|translate|>` 開頭。有前文或 hotwords 時先加 `<|startofprev|>`，兩邊都截到 `max_length // 2 - 1`。逐段預設輸出時間戳；批次預設 `without_timestamps=True`。未指定語言時，英語模型固定 en；多語模型對每個最多 30 秒的窗呼叫 `model.detect_language`，機率超過 0.5 即採用，否則對各窗第一名做多數決。

Silero VAD 是套件內的 `silero_vad_v6.onnx`，只用 CPU provider。每 512 樣本配 64 樣本 context，狀態 h、c 為 128 維，每批最多 10000 段。語音門檻 0.5，負門檻為門檻減 0.15、下限 0.01。預設靜音要 2000 毫秒才切開，兩側 pad 400 毫秒。逐段 API 預設不開 VAD，且只在 `clip_timestamps` 為 `"0"` 時生效。批次 API 預設開啟，最短靜音改成 160 毫秒，最長語音設成 chunk 長度；沒有切點又比 chunk 長就 `RuntimeError`。`SpeechTimestampsMap` 再把去掉的靜音加回原時間。

溫度回退只在逐段路徑。預設溫度 0.0、0.2、0.4、0.6、0.8、1.0。溫度 0 用 beam 5 與 patience 1；大於 0 則 beam 為 1、候選數為 `best_of`。壓縮比超過 2.4 或平均 log 機率低於 -1.0 就換下一個溫度。no_speech 高於 0.6 且 log 機率也低則當靜音，整窗快轉。連續時間戳 token 決定子段邊界，每個位置 0.02 秒。前文條件預設打開，溫度超過 0.5 就清空。批次路徑把這些門檻標成未使用，溫度只取第一個，前文條件寫死 False。詞時間戳走 `model.align`，median filter 寬度 7；窗短於 stride 時，ctranslate2 4.8.1 起對齊為空。

## 關鍵程式

faster_whisper/transcribe.py

```python
            if temperature > 0:
                kwargs = {
                    "beam_size": 1,
                    "num_hypotheses": options.best_of,
                    "sampling_topk": 0,
                    "sampling_temperature": temperature,
                }
            else:
                kwargs = {
                    "beam_size": options.beam_size,
                    "patience": options.patience,
                }
```

faster_whisper/vad.py

```python
        encoder_batch_size = 10000
        num_segments = batched_audio.shape[0]
        outputs = []
        for i in range(0, num_segments, encoder_batch_size):
            output, h, c = self.session.run(
                None,
                {"input": batched_audio[i : i + encoder_batch_size], "h": h, "c": c},
            )
            outputs.append(output)
```

## 適用情境

適合在 CPU 或 NVIDIA GPU 上做多語轉錄或譯成英文，並用 float16、int8_float16 或 int8 換記憶體。長靜音用 Silero VAD，高吞吐用批次管線。Distil 檢查點可直接載入，README 寫 distil-large-v3 配合這套流程，`chunk_length` 主要給這類模型。自訂權重可用 `ct2-transformers-converter` 轉成 CTranslate2。

## 限制

GPU 要 CUDA 12 與 cuDNN 9。README 寫 CUDA 11 須把 ctranslate2 降到 3.24.0，CUDA 12 配 cuDNN 8 則降到 4.4.0。VAD 要 onnxruntime，且固定跑在 CPU。批次模式沒有溫度回退，時間戳預設關閉。產生器不迭代就不會解碼。多 GPU 的編碼器輸出要回 CPU。這裡預設 beam 為 5，openai/whisper 的 `transcribe` 預設 beam 為 1。
', 'https://github.com/SYSTRAN/faster-whisper', timestamptz '2026-12-15 13:10:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'DSPy 3.5：簽名編譯成可優化程式', 'DSPy 3.5 用簽名描述輸入輸出，Module 串起預測、推理與工具迴圈，Adapter 編成 lm15 訊息，再由 Teleprompter 以軌跡與搜尋改寫提示或權重。', '## 架構

DSPy 3.5.0（`dspy/__metadata__.py`）在 README 稱為 Declarative Self-improving Python：用可組合 Python 描述任務，再優化提示與權重，涵蓋分類器、檢索增強管線與 agent 迴圈。LICENSE 為 MIT，著作權人 Stanford Future Data Systems（2023）。

`Signature` 是 Pydantic 模型，欄位須為 `InputField` 或 `OutputField`。`instructions` 放在 `__doc__`。字串簽名經 `make_signature` 建立，未標型別預設 `str`。`Module.__call__` 記錄 `caller_modules` 後執行 `forward`；`ProgramMeta` 讓 `_compiled` 從 False 開始。`Predict.forward` 把簽名與 `demos` 交給 Adapter，`dspy.LM` 送出內嵌 lm15 的 `Request`。`engine="auto"` 優先 lm15，README 寫明不以 LiteLLM 為執行期依賴。`ChatAdapter` 以 `[[ ## field_name ## ]]` 分段，解析失敗且未 fallback 時改交 `JSONAdapter`。

`Teleprompter.compile(student, *, trainset, ...)` 回傳 `Module`。`named_parameters` 遇到 `_compiled` 的子模組就不再展開。

## 核心模組

`Predict` 把示範、簽名與 LM 寫進 state；載入時預設拿掉 `api_base`、`base_url`、`model_list`。位置參數會被拒絕。`ChainOfThought` 在輸出欄最前面插入 `reasoning`（預設 `dspy.Reasoning`）再呼叫 `Predict`。`ReAct` 保留工具 `submit`，以 `turn_budget` 記錄剩餘回合，`max_iters` 預設 20。`Flex` 優化程式碼 `module_src`，在 Deno 的 `PythonInterpreter` 執行，LM 經 `BridgeRuntime` 回宿主，預設最多 100 次預測。

`Evaluate` 用 `ParallelExecutor` 對 devset 計分，metric 為 `(example, prediction)`。優化器都實作 `Teleprompter`，含 `BootstrapFewShot`、`MIPROv2`、`SIMBA`、`BootstrapFinetune` 與 `GEPA`。`gepa` 套件要求 Python 小於 3.15，否則 `GEPA()` 無法建構。

## 關鍵程式

`BootstrapFewShot.compile` 把做對的軌跡收成 few-shot。學生 `reset_copy`，老師 `deepcopy`；沒給老師就拷貝學生，且學生必須尚未編譯。

dspy/teleprompt/bootstrap.py

```
    def compile(self, student, *, teacher=None, trainset):
        self.trainset = trainset

        self._prepare_student_and_teacher(student, teacher)
        self._prepare_predictor_mappings()
        self._bootstrap()

        self.student = self._train()
        self.student._compiled = True

        return self.student
```

預設最多留下 4 條 bootstrapped 示範與 16 條 labeled 示範，然後把 `_compiled` 設為 True。第 2 輪起把 LM 複製成 `temperature=1.0` 並換 `rollout_id`，以避開快取。有門檻時用 `>=` 比較；門檻為 0 時布林 `False` 仍算通過。沒有 metric 則未拋錯即成功。

`MIPROv2.compile` 先做 `create_n_fewshot_demo_sets`，再用 `GroundedProposer` 依程式、資料、示範與隨機 tip 提議指令，最後以 Optuna `TPESampler` 在驗證集上選組合。`auto="light"` 是 6 個候選與 100 筆驗證子集；medium、heavy 為 12/300 與 18/1000。沒給 valset 時從訓練集切出約八成、最多 1000 筆。optuna 需另裝 `dspy[optuna]`。選中的指令用 `with_instructions` 寫回：

dspy/teleprompt/mipro_optimizer_v2.py

```
        for i, predictor in enumerate(candidate_program.predictors()):
            # Select instruction
            instruction_idx = trial.suggest_categorical(
                f"{i}_predictor_instruction", range(len(instruction_candidates[i]))
            )
            selected_instruction = instruction_candidates[i][instruction_idx]
            updated_signature = get_signature(predictor).with_instructions(selected_instruction)
            set_signature(predictor, updated_signature)
            trial_logs[trial_num][f"{i}_predictor_instruction"] = instruction_idx
            chosen_params.append(f"Predictor {i}: Instruction {instruction_idx}")
            raw_chosen_params[f"{i}_predictor_instruction"] = instruction_idx
            # Select demos if available
```

`BootstrapFinetune` 用軌跡微調權重。`GEPA.compile` 不接受 teacher，訓練集做反思更新，驗證集追 Pareto；Flex 子模組改的是原始碼。

## 適用情境

每步一個 `Predict` 或 `ChainOfThought` 時，呼叫端 `forward` 不變，優化器只改 `instructions` 與 `demos`。已有 metric 的小訓練集用 `BootstrapFewShot`；還要改說明用 `MIPROv2`。工具迴圈用 `ReAct`，要搜程式結構用 `Flex` 與 GEPA，要改權重用 `BootstrapFinetune`。`save` 可存 JSON 狀態，或用 cloudpickle 保存整支程式。

## 限制

品質綁在 metric：沒有 metric 時，沒丟例外的軌跡都會留下。學生與老師的 predictor 數量、名稱、簽名必須一致，已編譯子模組則被凍結。`MIPROv2` 的驗證呼叫隨 trials 上升，分數來自抽樣後的子集。Python 3.15 以上預設不能用 GEPA，且它不接受 teacher。自訂型別最多沿堆疊找 100 層。`Flex` 的預設沙盒需要 Deno。載入不受信任狀態時不應打開 `allow_unsafe_lm_state`。
', 'https://github.com/stanfordnlp/dspy', timestamptz '2026-12-15 13:15:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Axolotl：YAML 編排的後訓練框架', 'Axolotl 用一份 YAML 串起前處理、模型載入與訓練。CLI 先驗證設定與 GPU 能力，再依監督微調或偏好學習載入資料，交給 Hugging Face Trainer。', '## 架構

Axolotl 用一份 YAML 編排後訓練，底下呼叫 Transformers、PEFT、TRL 與 Accelerate。入口是 `axolotl = "axolotl.cli.main:main"`。`train` 預設把行程換成 `accelerate launch -m axolotl.cli.train`（`os.execvpe`）；多組掃描才改子行程。`--launcher python` 與 `use_ray` 直接進入 `do_cli`。Ray worker 把 dict 轉回 `DictDefault` 再驗證。

`load_cfg` 對 `https://` 先下載，再 `yaml.safe_load` 成 `DictDefault`。平鋪鍵覆寫頂層，`__` 鍵（如 `trl__beta`）寫入巢狀並依既有型別轉換。非 Ray 時 `gpu_capabilities` 回報 bf16、fp8、tf32、`WORLD_SIZE` 與算力；fp8 要求算力至少 (9, 0)。`validate_config` 把資料集收成 SFT、DPO、KTO 或合成模型，以 `AxolotlConfigWCapabilities` 傾印後解析 mesh。失敗則 `on_config_validation_error`。

`do_train` 先問外掛要資料。沒有回傳時，`cfg.rl` 載偏好資料，否則載監督資料。`train` 經 `setup_model_and_trainer` 載入模型與 Trainer，`execute_training` 呼叫 `trainer.train` 後存權重與 tokenizer。

## 核心模組

`ModelLoader` 預設 `AutoModelForCausalLM`，多模態沒有對照時用 `AutoModelForImageTextToText`。`load` 依序做 patch、`pre_model_load`、`_build_model` 與 LoRA 鉤子。

`_build_model`：階段式 NF4 先放 CPU，交 `load_nf4_model`。FSDP 的 `cpu_ram_efficient_loading` 讓 rank 0 用 `device_map=cpu`、其餘用 `meta`。QLoRA 分片走 `load_sharded_model_quant`。`reinit_weights` 用 `from_config`，否則 `from_pretrained`。張量平行大於 1 寫入 `DistributedConfig`。

`load_datasets` 載 tokenizer 後呼叫 `prepare_datasets`，一般 SFT 用 `FileLockLoader`。來源依序為本機、Hub、`s3://`、`gs://`、Azure、OCI、https 與 `data_files`。Hub 是否存在用 `snapshot_download`，`ignore_patterns` 為 `["*"]`。

`setup_trainer` 依 `cfg.rl` 選擇 `HFRLTrainerBuilder` 或 `HFCausalTrainerBuilder`（預設 `AxolotlTrainer`）。GRPO 與 GDPO 用 `GRPOStrategy`，DPO 與 IPO 用 `DPOStrategy`，ORPO、KTO、SimPO、EBFT 各有對應 trainer。參考模型只在非 ORPO 的 RL 載入；adapter 未設 `rl_adapter_ref_model` 時留空。`trl.beta` 為 0 的 GRPO 或 EBFT 不載第二份權重。

## 關鍵程式

src/axolotl/cli/train.py

```
    dataset_meta = None
    if cfg.get("plugins") or get_builtin_plugins():
        plugin_manager = PluginManager.get_instance()
        dataset_meta = plugin_manager.load_datasets(cfg, preprocess=False)

    if dataset_meta is None:
        if cfg.rl:
            dataset_meta = load_preference_datasets_fn(cfg=cfg, cli_args=cli_args)
        else:
            dataset_meta = load_datasets_fn(cfg=cfg, cli_args=cli_args)
```

外掛可先交出資料。沒有回傳才按 `cfg.rl` 分開偏好與監督載入。

src/axolotl/loaders/model.py

```
        if (
            self.cfg.tensor_parallel_size or 1
        ) > 1 and _is_native_nvfp4_quantization_config(quantization_config):
            from axolotl.monkeypatch.torchao_tp import (
                native_nvfp4_tp_checkpoint_loading,
            )

            with native_nvfp4_tp_checkpoint_loading(self.device_mesh):
                return loader.from_pretrained(self.base_model, **kwargs)
        return loader.from_pretrained(self.base_model, **kwargs)
```

一般路徑把 `model_config` 與 `trust_remote_code` 交給 Auto class。原生 NVFP4 的張量平行會先套載入 patch。

## 適用情境

同一份 YAML 可跑前處理與訓練：全參數、LoRA、QLoRA，以及 DPO、IPO、KTO、ORPO、SimPO、GRPO、GDPO、EBFT、報酬模型與過程報酬模型。多 GPU 可組 FSDP、DeepSpeed、張量平行與 context parallel；切開 MoE expert 用 `expert_parallel_size`。README 要求 Python 至少 3.12、PyTorch 至少 2.13，bf16 與 Flash Attention 需要 Ampere 或更新的 NVIDIA，亦列出 AMD。

## 限制

讀不到 CUDA 時算力為 None，bf16、fp8、tf32 探測失敗視為不支援。Ray 驅動端不做這項檢查。Ray 若已初始化，外掛分散式環境變數不會再送進 worker。

張量平行不切開 MoE routed experts，每個 rank 仍持有完整複本。分片量化載入遇到 `reinit_weights` 會改回 pretrained 權重。

報酬與 PRM 分類頭在基底 checkpoint 是缺的。註解寫明 Transformers 5.8 對 bfloat16 做 `init.normal_(module.weight.float(), ...)`，複本使初始化成空操作；只在權重非有限、絕對值大於 100 或全零時補上。缺 s3fs 或 gcsfs 會 `ImportError`。預設遙測以 `AXOLOTL_DO_NOT_TRACK=1` 關閉。
', 'https://github.com/axolotl-ai-cloud/axolotl', timestamptz '2026-12-15 13:20:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'ExLlamaV2：消費級 GPU 的 EXL2 推論庫', 'ExLlamaV2 用 CUDA 量化 GEMM 在消費級 GPU 跑 EXL2 與 GPTQ，矩陣可混 2 到 6 位元，並以 256 token 分頁做批次與草稿解碼。', '## 架構

ExLlamaV2 是本機消費級 GPU 的 LLM 推論庫。Python 排模組，CUDA 擴充 `exllamav2_ext` 做矩陣乘法。`setup.py` 編譯 `q_gemm.cu`、`q_matrix.cu`、`q_attn.cu`、`quantize.cu`；`EXLLAMA_NOCOMPILE` 則首次 JIT 到 `~/.cache/torch_extensions`。需要 `torch>=2.2.0`，HIP 另加 `-DHIPBLAS_USE_HIP_HALF`。版本 0.3.2。API 為 MIT、4664 星，`pushed_at` 2026-03-04T13:12:20Z；HEAD 是同日 14:12:19 +0100 的「Update README.md」。README 寫封存，開發在 ExLlamaV3。

`ExLlamaV2.__init__` 建立嵌入、每層注意力與 MLP、正規化與 `lm_head`。MoE 用 `ExLlamaV2MoEMLP`，平行解碼塊用 `ExLlamaV2ParallelDecoder`。有 `q_handle` 時，`ExLlamaV2Linear.forward` 呼叫 `ext_c.gemm_half_q_half`。

`gemm_half_q_half_cuda` 在列數超過 `MAX_Q_GEMM_ROWS`（32）、未強制量化核心、且 K 放得進反量化緩衝時走 `cublasHgemm`，否則走量化核心。`gptq_qzeros` 非空即為 GPTQ，`gptq_groupsize` 從 1 倍增到乘上 groups 後不小於高度。

## 核心模組

EXL2 讀 `q_groups` 的位元數，做 `kernel_p |= (1 << (bits - 1))`，把 8、6、5、4、3、2 位元列數累成前綴後呼叫 `shuffle_kernel`。`kernel_select.cuh` 只產生 2 到 6 位元、tile 32 或 64、`max_m` 1 到 4 的核心。`gemm_half_q_half_cuda_part` 用 CUDA event 在 32 與 64 間選 tile，湊滿才 `at_select`。`dequant_4bit_8` 用 `0x64006400` 把 nibble 嵌進 half2，再減去 1024 與 8。GPTQ 讀 qzeros 與 scales，由 `pick_gemm_half_q_half_gptq_kernel` 啟動。

`load_gen` 省略 `gpu_split` 時用 `[99999]`。`set_device_map` 先扣 RoPE、hidden state 與 mask，再按 `weight_footprint` 填卡；`lazy` 不載權重。`preprocess_only` 停在最後一個 K/V 層，`last_id_only` 只把最後一個 token 送進 `lm_head`。

`ExLlamaV2DynamicGenerator` 頁長 256，cache batch 為 1，`max_seq_len` 須整除 256。`iterate` 做啟動、`prefill`，再以草稿模型或 n-gram（互斥）呼叫 `iterate_gen`。Flash Attention 2.5.7 起才有 `flash_attn_with_kvcache`。GPU 主版本小於 8 會警告。另有 Q4、Q6、Q8 分組 RTN cache。

認得 Mistral、Mixtral、Qwen2、Qwen3、Gemma、Cohere、DBRX、Phi3、GPT2、InternLM2、GLM4 等。Pixtral 要 vision `model_type` 為 pixtral。不認得就改當 Llama。`supports_tp` 在 Llama 後備、Mistral、Qwen2、Qwen3、Qwen3Moe、GLM4。`optimize` 以 `numel * job["bits"]` 為預算呼叫 `ext_c.sim_anneal`。`quant_linear` 用 `AdaptiveGPTQ` 打包 `q_weight` 與 `q_groups`。

## 關鍵程式

列數過大時，`gemm_half_q_half_cuda` 改走反量化與 cuBLAS。沿 K 切塊的 TODO 仍在。

exllamav2/exllamav2_ext/cuda/q_gemm.cu

```
    // Here we force CUDA matmul for matrices that are too big to dequantize. This is necessary for the
    // extremely large output layers of some models. Splitting along K and dequantizing/multiplying in
    // chunks would work also except the remapping of EXL2 matrices complicates it.
    //
    // TODO: Finish the chunking stuff

    int row_step = (b->max_dq_rows / 128) * 128;

    if (size_m > MAX_Q_GEMM_ROWS && !force_cuda && size_k <= row_step)
```

`shuffle_kernel` 依位元前綴重排權重。

exllamav2/exllamav2_ext/cuda/q_matrix.cu

```
    while (k < rows_8) { shuffle_8bit_4 (b_ptr, size_n); b_ptr += 1 * size_n; k +=  4; }
    while (k < rows_6) { shuffle_6bit_16(b_ptr, size_n); b_ptr += 3 * size_n; k += 16; }
    while (k < rows_5) { shuffle_5bit_32(b_ptr, size_n); b_ptr += 5 * size_n; k += 32; }
    while (k < rows_4) { shuffle_4bit_8 (b_ptr, size_n); b_ptr += 1 * size_n; k +=  8; }
    while (k < rows_3) { shuffle_3bit_32(b_ptr, size_n); b_ptr += 3 * size_n; k += 32; }
    while (k < rows_2) { shuffle_2bit_16(b_ptr, size_n); b_ptr += 1 * size_n; k += 16; }
```

## 適用情境

適合已有 EXL2 或 4-bit GPTQ、要在單機 GPU 做互動或小批次生成。README 的官方伺服器是 TabbyAPI，並提到 ExUI、text-generation-webui 與 lollms-webui。`max_chunk_size` 限制 prefill 塊長。草稿模型或 n-gram 可投機解碼；註解寫並行 job 多時草稿模型通常不划算。

## 限制

README 已宣告封存，最後推送停在 2026-03-04。README 寫到 8 位元，但 `QMODE_8BIT` 為 0；`qdq_8.cuh` 開啟分支僅註 Not implemented，`shuffle_8bit_4` 是空函式，遮罩停在 6 位元的 `0b00100000`。量化 GEMM 只到 4 列，`size_m` 超過 32 改 cuBLAS。分頁要 Flash Attention 2.5.7 以上。動態產生器不含 FP8 cache，Q4 cache 可用。seed 不保證可重現。佇列有 job 時不能換 LoRA。
', 'https://github.com/turboderp-org/exllamav2', timestamptz '2026-12-15 13:25:00+00');

COMMIT;
