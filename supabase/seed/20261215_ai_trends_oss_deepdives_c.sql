BEGIN;

-- 2026-12-15 第三批 AI 開源深度解析，十二篇。
-- SGLang、Ollama、ComfyUI、Dify、Haystack 已在既有 seed，這批改寫其他專案。
-- 架構與程式片段來自當日淺層 clone 後打開的原始碼。Letta 的記憶路徑來自 archive 提交 56ba9c2。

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

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Diffusers：影像影片音訊的擴散推論庫', 'Diffusers 用 DiffusionPipeline 與 model_index.json 組裝模型與排程器。文生圖走 UNet 與 VAE，影片與音訊沿用同一去噪迴圈。', '## 架構

README 把 Diffusers 定義成預訓練擴散模型的工具箱，取捨是可用性優先於效能、簡單優先於容易、可調整性優先於抽象。三塊零件是 diffusion pipeline、可互換的 noise scheduler，以及可再組合的預訓練模型。

`DiffusionPipeline` 的 `config_name` 是 `model_index.json`。`register_modules` 把子模組記成 `(library, class_name)`。`from_pretrained` 經 `snapshot_download` 讀 `_class_name`，模型進入 `eval()`。`dtype` 可按元件指定，其餘關鍵字覆寫元件。`save_pretrained` 預設 safetensors。`to` 搬移所有 `torch.nn.Module`。

Stable Diffusion 同時要 `AutoencoderKL`、條件式 UNet、CLIP 文字編碼器、scheduler、`CLIPImageProcessor` 與 safety checker，由 `__call__` 串起。官方管線不訓練，範例在 `examples/`。文生圖、圖生影片、文生音訊的 `__call__` 都有 `@torch.no_grad()`。Text2Image、Image2Image、Inpainting、Text2Audio 四個自動入口不能 `__init__`，只從索引選類別。

## 核心模組

`pipelines` 有 87 個子目錄，旁邊是 `models`、`schedulers`、`loaders`。模型再分成 `autoencoders`、`unets`、`transformers`、`controlnets`。

`StableDiffusionPipeline.__call__` 預設 50 步、`guidance_scale` 7.5。高寬缺省為 `sample_size * vae_scale_factor`，後者是 `2 ** (len(block_out_channels) - 1)`。尺度大於 1 且沒有 `time_cond_proj_dim` 時，負向與正向 embedding 拼批。迴圈是 `scale_model_input`、UNet、guidance、`scheduler.step`。然後 `vae.decode(latents / scaling_factor)` 與 safety checker。

UNet 預設 4 通道，下採樣 `CrossAttnDownBlock2D`，中間 `UNetMidBlock2DCrossAttn`，通道 `(320, 640, 1280, 1280)`。`AutoencoderKL.encode` 回傳對角高斯，`scaling_factor` 預設 0.18215。大圖走 `tiled_decode`，SD-XL 的 VAE 以 `force_upcast` 回到 float32。

圖生影片用時序 VAE、`UNetSpatioTemporalConditionModel`、`EulerDiscreteScheduler`。幀數預設 14，xt 為 25。解碼按 `decode_chunk_size` 分塊以避免 OOM。文生音訊用 `AutoencoderOobleck`、T5 與 `StableAudioDiTModel`。條件是文字加起迄秒，超過 `sample_size * hop_length / sampling_rate` 就拒絕。

`DDIMScheduler.step` 支援 `epsilon`、`sample`、`v_prediction`。`eta` 0 為確定性 DDIM，1 為 DDPM。呼叫前必須 `set_timesteps`。

## 關鍵程式

`StableDiffusionPipeline.__call__` 把 guidance 與 `scheduler.step` 放在同一次迭代：

src/diffusers/pipelines/stable_diffusion/pipeline_stable_diffusion.py

```python
                # perform guidance
                if self.do_classifier_free_guidance:
                    noise_pred_uncond, noise_pred_text = noise_pred.chunk(2)
                    noise_pred = noise_pred_uncond + self.guidance_scale * (noise_pred_text - noise_pred_uncond)

                if self.do_classifier_free_guidance and self.guidance_rescale > 0.0:
                    # Based on 3.4. in https://huggingface.co/papers/2305.08891
                    noise_pred = rescale_noise_cfg(noise_pred, noise_pred_text, guidance_rescale=self.guidance_rescale)

                # compute the previous noisy sample x_t -> x_t-1
                latents = self.scheduler.step(noise_pred, t, latents, **extra_step_kwargs, return_dict=False)[0]
```

`DDIMScheduler.step` 依預測類型還原 x0，對應論文公式 (12)：

src/diffusers/schedulers/scheduling_ddim.py

```python
        if self.config.prediction_type == "epsilon":
            pred_original_sample = (sample - beta_prod_t ** (0.5) * model_output) / alpha_prod_t ** (0.5)
            pred_epsilon = model_output
        elif self.config.prediction_type == "sample":
            pred_original_sample = model_output
            pred_epsilon = (sample - alpha_prod_t ** (0.5) * pred_original_sample) / beta_prod_t ** (0.5)
        elif self.config.prediction_type == "v_prediction":
            pred_original_sample = (alpha_prod_t**0.5) * sample - (beta_prod_t**0.5) * model_output
            pred_epsilon = (alpha_prod_t**0.5) * model_output + (beta_prod_t**0.5) * sample
```

## 適用情境

README 用 `DiffusionPipeline.from_pretrained("stable-diffusion-v1-5/stable-diffusion-v1-5")` 取 `.images[0]`。同一套零件可拆成 `DDPMScheduler` 與 `UNet2DModel` 自己寫迴圈。一任務一管線。LoRA、textual inversion、IP-Adapter 由 loader mixin 載入。圖生影片回 `frames`，文生音訊回波形。

## 限制

`__call__` 簽名隨任務改變，父類只共用載入與 `to`。三條 `__call__` 都有 `@torch.no_grad()`，訓練在 `examples/`。文字編碼器在 Transformers。SVD 分塊解碼、VAE float32 upcast、音訊長度上限、`device_map` 只支援 `"balanced"`，都是邊界。關掉 safety checker 會警告仍應過濾公開結果。Stable Audio 文件寫的回傳型別是 `StableDiffusionPipelineOutput`，程式回傳 `AudioPipelineOutput`。讀到的 commit 是 `a83cd62`。
', 'https://github.com/huggingface/diffusers', timestamptz '2026-12-15 13:30:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Firecrawl 把網頁收成代理可讀 Markdown', '自架單頁抓取依功能旗標在 fetch 與 Playwright 間瀑布，清掉樣板後轉成 GitHub 風味 Markdown，並可再抽出連結或交給模型整理。', '## 架構

README 分三條：apps/local 單機二進位、雲端（搜尋與 Alexandria 等）、自架 apps/api。這次只追自架單頁如何把 HTML 收成 Markdown。Compose 啟動 api、playwright-service、redis、rabbitmq、nuq-postgres、foundationdb。SELF_HOST.md 寫預設是 Playwright 再退回 fetch，模型格式要另接 OpenAI 或 Ollama。根 LICENSE 為 AGPL-3.0；README 寫 SDK 與部分 UI 為 MIT，那些檔沒打開。

scrapeController 驗證並預扣後，用 teamConcurrencySemaphore 限併發（有 timeout 時搶鎖約三分之二，否則最多 60000 毫秒）。job 為 single_urls 且 skipNuq，同步經 processJobInternal、processJobWithTracing 到 processJob。爬蟲起始 URL 先過 isRobotsAllowed，否則 CrawlDenialError。有 crawl_id 就加 rawHtml。runWebScraper 單頁一次、爬蟲最多三次，狀態碼 200 到 299 或 304 即停，再呼叫 scrapeURL。

## 核心模組

單頁查 robots.txt 只在 checkRobotsOnScrape 為真且非 lockdown 時發生；lockdown 連 robots.txt 都不抓。README 寫預設遵守；旗標沒開時 shouldCheckRobots 回傳假。爬蟲起始 URL 另在 processJob 檢查。

品質分：wikipedia 500（企業帳密，非維基剔除）、playwright 20（要微服務 URL）、fetch 5（常開）、pdf 與 document 為 -20 且 fileOnly。selectFallbackList 以優先權總和的一半為門檻，再按支援分與 quality 排。pdf、document 權重 100，actions 與 stealthProxy 為 20。不能解析該檔的引擎會被拿掉。全失敗是 NoEnginesLeftError，lockdown 是 LockdownMissError。actions 無人支援就丟 ActionsNotSupportedError，內建五引擎都沒有它。

fetch 用 undici 跟隨重新導向，decodeHtmlBuffer 解字元集後把本文放進 html，proxyUsed 為 basic，合理時間 15000 毫秒。勝出的 html 成為 document.rawHtml。

## 關鍵程式

transformerStack 先 deriveHTMLFromRawHTML、deriveMarkdownFromHTML、去掉 NUL，再查提示注入、抽連結、圖片與 metadata，然後才做 LLM 抽取、摘要與 query。onlyMainContent 的三個模式變數預設都是 shadow，只在背景比較，回傳仍是 baseline；要改 DOM 得設 enforce。

transformHtmlSingle 先呼叫 @mendable/firecrawl-rs 的 transformHtml，失敗才用 cheerio：刪 script、style、noscript、meta、head，onlyMainContent 再刪 header、footer、nav、aside 與 .ad、.sidebar、.modal，但不刪已在 [data-cprole="mainContentContainer"] 內的節點。Rust 內部沒讀到。

deriveMarkdownFromHTML 在 markdown、json、summary、question、query 或 needsMarkdown 時才轉。json 包成圍欄，text/plain 原樣保留以免底線被跳脫，其餘走 parseMarkdown；主文為空就關掉 onlyMainContent 再轉。parseMarkdown 先 HTTP 服務，再 koffi 呼叫 Go，最後 turndown 加 GFM，成功後都做 postProcessMarkdown，失敗回空字串。

apps/api/sharedLibs/go-html-to-md/html-to-markdown.go

```
//export ConvertHTMLToMarkdown
func ConvertHTMLToMarkdown(html *C.char) *C.char {
	converter := md.NewConverter("", true, nil)
	converter.Use(plugin.GitHubFlavored())
	converter.Use(plugin.RobustCodeBlock())

	markdown, err := converter.ConvertString(C.GoString(html))
	if err != nil {
		// log.Fatal(err)
	}
	return C.CString(markdown)
}
```

錯誤時 log.Fatal 被註解掉，仍回傳當下的 C 字串。HTML 大於 300*1024 位元組就跳過轉換，只看 HTML 是否非空。

apps/api/src/scraper/scrapeURL/index.ts

```
    const isLongEnough = checkMarkdown.trim().length > 0;
    const isGoodStatusCode =
      (engineResult.statusCode >= 200 && engineResult.statusCode < 300) ||
      engineResult.statusCode === 304;
    const hasNoPageError = engineResult.error === undefined;
    const allowsEmptyContent =
      service.engines.get(engine)?.allowEmptyContent === true &&
      isGoodStatusCode &&
      hasNoPageError;
```

長度大於 0，或狀態碼不好，或 allowEmptyContent，即成功。401、403、429 且 proxy 為 auto 時改加 stealthProxy。

## 適用情境

已有 URL、要放進上下文的 Markdown 時用這條。靜態頁走 fetch；要 JavaScript 接 Playwright，品質分較高。PDF 與 Office 走 fileOnly，負分避免搶 HTML。links、images、schema JSON 在 Markdown 之後，抽取要模型而自架預設沒接。爬整站仍逐 URL 呼叫 scrapeURL 並留 rawHtml。apps/local 轉檔碼沒讀。

## 限制

長度大於 0 就可能把短錯誤頁當成內容。cheerio 主內容根只有該 data-cprole 選擇器，shadow 預設不改輸出。actions 與截圖不在內建能力表。NUL 會刪掉，註解寫 PostgreSQL text 不接受它。
', 'https://github.com/firecrawl/firecrawl', timestamptz '2026-12-15 13:35:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'MinerU：PDF 與 Office 轉成 Markdown／JSON', 'MinerU 4.4.6 將 PDF、掃描圖與 Office 解析成 MiddleJson，再輸出 Markdown 或 JSON。PDF 分四檔，Office 只走 flash。', '## 架構

MinerU 4.4.6 把 PDF、圖片與 Office 收成 MiddleJson，再渲染 Markdown 或 JSON。README 以本機解析與頁塊續讀為主，定位器寫成 `doc:{short_id}/tier:{tier}/page:{page_no}/block:{block_no}`。授權識別是 `LicenseRef-MinerU-Open-Source-License`，GitHub 的 SPDX 為 NOASSERTION。

`effort_for_tier` 把 flash、basic、standard、advanced 對成 flash、medium、high、xhigh。`parse_cmd` 寫 markdown、middle_json 或 zip，未指定時用 standard，並呼叫 `MinerUParser.parse`。圖片先轉 PDF，過長頁再分頁；只有 PDF 能切頁，密碼與損壞分別是 `file_encrypted`、`file_corrupted`。

`doc_analyze` 把 pdf 送到 `analyze_pdf`，csv、tsv、epub、html、mhtml、ofd 各自分析，其餘進 `analyze_office`。producer 名稱是 mineru。只有 PDF 會 remap 版面幾何並套用 `llm_aided`。`render_markdown` 與 `render_content_list` 分別出 Markdown 與 JSON。原生非同步只覆蓋 PDF 的 high、xhigh，且要 `uses_native_async_vlm`。

## 核心模組

PDF 與 png、jpg、jpeg、webp、gif、bmp、tiff、jp2 可走四檔。Office、ODF、RTF、HTML、MHTML、CSV、TSV、EPUB、OFD 只在 `FLASH_ONLY_PARSE_EXTENSIONS`，而且必須整份解析。txt、md、rst、tex 不進解析器。

flash 加 txt 的 PDF 先用 DocVortex `PdfModel`。信心低於 `layout_confidence_threshold` 且小於 1.0 的頁，才由 PP-DocLayoutV2 回填；空輸出、漏字或碎裂反轉會留原生塊。`order_repairs` 只被統計。其他檔位用 Hybrid 視窗，預設 64 頁：先 `batch_predict`；flash、medium 與 high 校正表格方向，txt 的 medium 與 high 優先原生表格。high 把框交給 `batch_extract_with_layout`，xhigh 改走 `batch_two_step_extract`。

ONNX 每框 8 欄，門檻後用第 6、7 欄做 `lexsort`，當作閱讀順序。text、標題與 display_formula 的門檻是 0.4，abstract 是 0.5，預設多為 0.45。後處理還會去重、濾複合表，並按 index 或圖片子框中位數重排。Office 只呼叫對應原生模型的 `predict`，結果寫死 flash 與 txt。依賴是 Python `>=3.11,<3.15`、`docvortex>=0.8.8,<0.9`、ONNX Runtime 與 llama.cpp；模型在第一次使用時下載。standard 若沒有遠端 VLM 位址，還要本地引擎。

## 關鍵程式

mineru/backend/analysis/office.py

```python
def analyze_office(file_bytes: bytes, file_suffix: OfficeSuffix) -> AnalysisResult:
    """调用对应 Flash Office 模型并精确统计 predict 阶段耗时。"""
    office_model = _OFFICE_MODEL_MAP[file_suffix]()
    infer_started_at = time.perf_counter()
    model_list = office_model.predict(BytesIO(file_bytes))
    infer_elapsed = time.perf_counter() - infer_started_at
    return AnalysisResult(
        model_list=model_list,
        effort="flash",
        parse_mode="txt",
        elapsed=infer_elapsed,
    )
```

mineru/model/layout/pp_doclayout_v2_onnx.py

```python
            if sample.shape[1] >= 8:
                order_idx = np.lexsort((-sample[:, 7], sample[:, 6]))
                sample = sample[order_idx]

            batch_predictions.append(
                {
                    "scores": sample[:, 1],
                    "labels": sample[:, 0].astype(np.int64),
                    "boxes": sample[:, 2:6],
                }
            )
```

## 適用情境

適合表格、公式、圖都要保住，而且要穩定頁塊定位的 PDF 與掃描件。README 4.4 會切開長圖與過長 PDF 頁，濾掉已被子表蓋住的外層表格框，並修補不平衡的 `\left` 與 `\right`。4.3 起 flash 依頁面偽信心回退版面模型，樣本集約 7% 的頁會用到。Word、簡報、試算表、RTF 與 OpenDocument 適合整份 flash 轉換。EPUB 按 OPF spine 解析並保留內部連結。高吞吐可裝 `mineru[full]`，Linux 用 vLLM，Windows 用 LMDeploy。`mineru parse --json` 預設 PDF 前 10 頁，`mineru-kit parse` 預設全部頁面。

## 限制

`LICENSE.md` 以 Apache License 2.0 為底。合併計算的月活躍用戶超過 1 億，或月收入超過 2000 萬美元，須另取得商業授權；對第三方提供線上服務必須標明使用 MinerU，否則授權終止。頁範圍只支援 PDF。Office、HTML、MHTML、CSV、EPUB、OFD 只能整份 flash。加密或損壞的 PDF 在打開時失敗。lexsort 之後後處理仍會重排。Torch 另有 `DEFAULT_CLASS_ORDER`。LLM 增強只作用於 PDF。high 與 xhigh 需要 VLM。Hugging Face 示範只有 flash 與 basic；非 NVIDIA 的 Docker 部署尚待更新。
', 'https://github.com/opendatalab/MinerU', timestamptz '2026-12-15 13:40:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Letta archive 的三層有狀態記憶', 'main 在 2026-10-18 只剩說明頁。archive 的退役 V1 把 persona 與 human 編成系統提示，舊對話用混合檢索，長文寫成可搜尋的 passage。', '## 架構

此倉 pushed_at 為 2026-10-18，授權 Apache-2.0。當天 main 只改 README，並指向 letta-ai/letta-code。AGENTS.md 寫 main 是落地頁。以下來自 archive 提交 56ba9c25552605eec89de8ed3dc6394b625c1993（2026-08-14），是退役 V1，不再修補，也不能代表現行 Letta。

memgpt_chat.py 把記憶分成三層。核心記憶常駐系統提示，ChatMemory 預設 persona 與 human，用 core_memory_append、core_memory_replace 改寫。回想記憶是訊息庫，視窗外靠 conversation_search。檔案記憶在上下文外，寫入 archival_memory_insert，讀回 archival_memory_search。

LettaAgent._create_llm_request_data_async 先取訊息數與 passage 數，再進 BaseAgent._rebuild_memory_async。refresh_memory_async 重載 block 後 Memory.compile。模板與編譯字串都已在系統訊息就跳過。否則 PromptGenerator.get_system_message_from_compiled_memory 把記憶與 memory_metadata 填入 {CORE_MEMORY}（IN_CONTEXT_MEMORY_KEYWORD 為 CORE_MEMORY），沒有佔位符就接到尾端。metadata 含回想則數（總數減視窗長）、檔案則數與標籤。視窗是 message_ids。total_tokens 超過 context_window 時，_rebuild_context_window 以 force=True 呼叫摘要並寫回留下的 id。

## 核心模組

Block 預設 limit 為 CORE_MEMORY_BLOCK_CHAR_LIMIT（100000）。persona、human 另有 20000 的常數，ChatMemory 仍傳 100000。chars_limit 寫進提示，core_memory_append 只拼接，未依 limit 拒絕。Memory.compile 對 react_agent、workflow_agent 不輸出記憶；git_enabled 只留 system/ 並去前綴；sleeptime_agent、memgpt_v2_agent、letta_v1_agent 且端點為 anthropic 時加行號；其餘是含 description、metadata、value 的 memory_blocks。

_execute_tool 經 ToolExecutionManager，把 LETTA_CORE、LETTA_MEMORY_CORE、LETTA_SLEEPTIME_CORE 派給 LettaCoreToolExecutor。base.py 的 archival 函式是 NotImplementedError，其 conversation_search 不傳日期。執行器解析日期後呼叫 search_messages_async。read_only 丟 READ_ONLY_BLOCK_EDIT_ERROR，replace 要求 old_content 為子字串。update_memory_if_changed_async 比對編譯字串，有差才 update_block_async 並 rebuild_system_prompt_async。

insert_passage 不切塊。有 embedding_config 才 request_embeddings，否則 embedding 為 None。先寫 SQL，TPUF 再雙寫，僅 strict_mode 重拋。執行器以 force=True 重建後回傳 None。空白 query 的檔案搜尋回空。單一 TPUF archive 的 query_passages 固定 hybrid，多 archive 丟 ValueError。SQL 在 limit 後濾標籤，ANY 取交集、ALL 取子集，分數 0.0，預設 5 筆。回想搜尋預設 hybrid，並丟掉 tool 訊息。RRF 的 k 為 60，名次從 1，分數為 weight/(k+rank) 之和。PARTIAL_EVICT 未 force 不裁；force 時以 0.30 依訊息則數切到下一個 assistant，摘要放在 index 1。

## 關鍵程式

letta/schemas/memory.py

```python
        if not is_react:
            if self.git_enabled:
                # Git-enabled: structured self + memory rendering
                self._render_memory_blocks_git(s)
            elif is_line_numbered:
                self._render_memory_blocks_line_numbered(s)
            else:
                self._render_memory_blocks_standard(s)
```

letta/services/tool_executor/core_tool_executor.py

```python
    async def archival_memory_insert(
        self, agent_state: AgentState, actor: User, content: str, tags: Optional[list[str]] = None
    ) -> Optional[str]:
        await self.passage_manager.insert_passage(
            agent_state=agent_state,
            text=content,
            actor=actor,
            tags=tags,
        )
        await self.agent_manager.rebuild_system_prompt_async(agent_id=agent_state.id, actor=actor, force=True)
        return None
```

## 適用情境

身份與偏好放核心區塊，每步都在系統提示。長筆記用 archival 加 tags，再以時間與 tag_match_mode（any 或 all）縮小。舊對話用 conversation_search 的角色與日期。沒有嵌入時 passage 仍進 SQL。打開 Turbopuffer 後，回想與檔案都可走 RRF。

## 限制

archive 停在 2026-08-14，AGENTS.md 寫明不受支援。字元上限只在提示裡，append 未見截斷。插入不切塊。SQL 標籤過濾在 limit 之後，多 archive 不能做向量檢索。說明承諾回傳 id，執行器回傳 None。核心字串沒變就跳過重編譯，檔案與回想統計可能過期。PARTIAL_EVICT 只有 force 才依訊息則數裁切。git 的 memory_repo 沒讀，只看到編譯時的 system/ 過濾。
', 'https://github.com/letta-ai/letta', timestamptz '2026-12-15 13:45:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Open WebUI 本機模型介面的後端路由', 'Open WebUI 後端把本機連線與 OpenAI 相容端點收成同一份模型表，聊天先做存取與參數合併，再依擁有者轉送到本機代理或相容上游。', '## 架構

Open WebUI 後端是 FastAPI，組裝在 backend/open_webui/main.py。README 寫它可離線自架，本機模型走已設定連線，推理伺服器走 OpenAI 相容 API，代理另走 Agent Client Protocol。

ollama.router 掛在 /ollama，openai.router 掛在 /openai。POST /api/chat/completions 與實驗性的 POST /api/v1/chat/completions 共用 chat_completion。嵌入是 /api/embeddings 與 /api/v1/embeddings，目錄是 GET /api/models 與實驗性的 GET /api/v1/models。

chat_completion 在 app.state.MODELS 為空時先 get_all_models。id 以 agent: 開頭必須是四段，否則 400；不在表內的一般 id 改查該使用者的 Tether。接著檢查存取，合併 models.default_params 與模型參數。base_model_id 已不在目錄且 ENABLE_CUSTOM_MODEL_FALLBACK 開啟時，改用 ui.default_models 裡第一個仍在目錄的 id。非代理路徑先 process_chat_payload，再交給 utils/chat.py 的 generate_chat_completion，最後 process_chat_response。

## 核心模組

get_all_base_models 依 openai.enable、ollama.enable 並行取清單，並加上函式模型。回傳順序是函式、OpenAI 相容、Ollama 連線。get_all_models 再把 router.models 加成 owned_by 為 router 的項目。heal_router_models 把舊的 evaluation.arena 收成路由模型。

routers/ollama.py 對每條 ollama.base_urls 要 /api/tags。連線可關、可限 model_ids、可用 prefix_id。connection_type 預設 local。merge_models_lists 留第一筆內容，同名的後續索引只追加進 urls。

routers/openai.py 對手填了 model_ids 的連線直接帶上 urlIdx，connection_type 預設 external。同一 id 只留先出現的 urlIdx，放進 OPENAI_MODELS。

resolve_router_model 分三階。pattern 只對 user 與 assistant 做正則。condition 一次評分，達到 threshold（預設 0.5）才採用，同分取列表較前者，失敗落到預設。strategy 為 random 且預設多於一條才隨機，否則取第一條；沒有預設又沒命中則 400。process_chat_payload 在工具與檔案之前選定目標，已存聊天改以資料庫訊息評分，並寫入 selected_model_id 與 strategy。

派送時 pipe 走函式完成。owned_by 為 ollama 時先套模型 system，再轉成 /ollama/api/chat，串流轉回 Chat Completions。其餘走 generate_openai_chat_completion。該入口在 openai.enable 為假時回 503。有 base_model_id 就改打底模。Tether 用 RelayClient，網址與金鑰不到這台伺服器。否則用 urlIdx 取連線並去掉 prefix。非 api.openai.com 把 max_completion_tokens 改回 max_tokens。llama.cpp 繼續助理訊息時設 continue_final_message。api_type 為 responses 時打 /responses，一般打 /chat/completions。

## 關鍵程式

backend/open_webui/utils/chat.py

```
    if model.get(''owned_by'') == ''ollama'':
        # Apply before Ollama conversion so tool follow-ups keep the model system prompt
        if not bypass_system_prompt:
            model_info = await Models.get_model_by_id(form_data[''model''])
            if model_info:
                system = model_info.params.model_dump().get(''system'')
                form_data = await apply_system_prompt_to_body(system, form_data, metadata, user)
            request.state.bypass_system_prompt = True

        # Using /ollama/api/chat endpoint
        form_data = convert_chat_completions_payload_to_ollama(form_data)
        response = await generate_ollama_chat_completion(
```

backend/open_webui/routers/openai.py

```
        model = models.get(model_id)

        if model:
            idx = model[''urlIdx'']
        else:
            raise HTTPException(
                status_code=404,
                detail=ERROR_MESSAGES.MODEL_NOT_FOUND(),
            )

        url, key, api_config = await get_openai_connection(idx)
```

## 適用情境

適合把多台本機位址與多條 OpenAI 相容位址收成同一份目錄。README 的 :main 帶本機 AI 相依，:ollama 與 Ollama 捆綁，:cuda 提供 CUDA。OLLAMA_BASE_URL 可指向別台。路由模型用 pattern、條件評分或 random 選目標。POST /api/models/unload 只對 llama.cpp 打到連線根位址的 /models/unload，其他 provider 回 400。

## 限制

/api/v1/chat/completions 與產品入口共用 chat_completion，註解標成實驗性相容。OpenAI 相容合併只留先出現的 urlIdx；Ollama 去重留第一筆，其餘索引收進 urls。評分失敗改走預設，沒有預設又沒命中則 400。Tether 的網址與金鑰不到這台伺服器。目錄有快取，未 refresh 時新模型不一定已在 MODELS。

授權以 LICENSE 為準。GitHub 的 spdx_id 是 NOASSERTION。檔案標題是 Open WebUI License。第 4 條禁止改動、移除、遮蓋或替換 Open WebUI 名稱、標誌與辨識符號。例外是滾動三十日內終端使用者不超過五十人、事先書面許可，或企業授權允許。舊材料仍依 LICENSE_HISTORY 的原授權。
', 'https://github.com/open-webui/open-webui', timestamptz '2026-12-15 13:50:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Unsloth 本機微調：NF4 載入與融合 LoRA', 'FastLanguageModel 預設以 NF4 載入，替換 Llama 前向並把 SwiGLU LoRA 收成單一反向，再改寫 TRL 訓練迴圈。', '## 架構

README 把本機使用分成 Desktop、Studio，以及用 uv 安裝的 Unsloth Core。`import unsloth` 時先寫入 NCCL、FSDP2 與 `UNSLOTH_PARALLEL`。Apple arm64 且 MLX 可用時，`FastLanguageModel` 接到 `FastMLXModel`；其餘由 `_gpu_init.py` 匯入模型與 `trainer.py`，並呼叫 `_patch_trl_trainer()`。

`FastLanguageModel` 繼承 `FastLlamaModel`。`from_pretrained` 預設 `load_in_4bit = True`。`pre_patch` 在載入前替換 Llama 的 attention、decoder、model、causal LM，以及 `PeftModelForCausalLM.forward`。`get_peft_model` 用 PEFT 的 `LoraConfig`，預設掛上 q、k、v、o、gate、up、down，再依模型種類把 MLP 換成融合 LoRA。

4-bit 使用 `nf4` 與 double quant。`use_gradient_checkpointing` 預設 `"unsloth"`：序列短於 512 改回一般 checkpoint，否則做 smart offload，並把要訓練的 embedding 與 lm head 卸載到暫存。載入時還用 `inspect.getsource` 改寫 `Trainer._inner_training_loop`，`exec` 成 `_fast_inner_training_loop`，並拒絕 TPU。

## 核心模組

`loader.py` 的 `from_pretrained` 先處理 GGUF 與呼叫者的 `quantization_config`，再處理 torchrun 的 `device_map`，避免多個 rank 落到同一張卡。`fast_inference` 走 vLLM，但每個 rank 都得留下它，否則全部改回 Unsloth 推論。`lora_dtype` 為 bfloat16 時，adapter 先轉型，再用 stochastic rounding 維持更新期望，以減半 adapter、梯度與 AdamW 狀態。

`LlamaAttention_fast_forward` 接上 QKV、RoPE 與 attention。有 packed sequence 且沒有 KV cache 時走 varlen；有 mask 用 SDPA，否則 `select_attention_backend`。

`apply_lora_mlp_swiglu` 在 gate、up、down 都沒有多 adapter、DoRA 或 fake quant 時，把量化權重與 LoRA A/B 交給 `LoRA_MLP`，反向直接對 A、B 求梯度。`fast_lora_forward` 開頭就是 `NotImplementedError`。

`UnslothTrainer` 繼承 TRL 的 `SFTTrainer`。參數類多了 embedding 學習率、`loraplus_lr_ratio` 與 `q_galore_config`。LoRA+ 與 Q-GaLore 不能同時開。`_patch_trl_trainer` 會包住 `SFTTrainer.__init__` 做 auto-packing。

## 關鍵程式

unsloth/models/llama.py

```
        LlamaAttention.forward = LlamaAttention_fast_forward
        LlamaSdpaAttention.forward = LlamaAttention_fast_forward
        LlamaFlashAttention2.forward = LlamaAttention_fast_forward
        LlamaDecoderLayer.forward = LlamaDecoderLayer_fast_forward
        LlamaModel.forward = LlamaModel_fast_forward
        LlamaForCausalLM.forward = CausalLM_fast_forward(LlamaModel_fast_forward_inference)
        PeftModelForCausalLM.forward = PeftModel_fast_forward
```

`load_in_4bit` 為真時組出 NF4 與雙重量化。Falcon-H1 把 `out_proj` 加入略過清單。已是 bitsandbytes 的 checkpoint 會併回同一清單，避免 `score` 這類任務頭被量化。

unsloth/models/llama.py

```
            bnb_config = BitsAndBytesConfig(
                load_in_4bit = True,
                bnb_4bit_use_double_quant = True,
                bnb_4bit_quant_type = "nf4",
                bnb_4bit_compute_dtype = dtype,
                llm_int8_skip_modules = llm_int8_skip_modules,
            )
```

## 適用情境

README 寫可訓練 LLM、diffusion、decision、TTS 與 embedding，並支援 LoRA、QLoRA、全參數、GRPO、DPO 與 FP8，匯出含 GGUF、NVFP4、FP8。同一段宣稱 2 倍速度、少 70% 顯存；訓練日誌也寫 `2x faster free finetuning`。

適合已用 Hugging Face 與 TRL 的單機 QLoRA。`get_peft_model` 預設 rank 16、alpha 16、dropout 0。多卡時每個 rank 載到自己的卡，planner 只在 `device_map = "unsloth"` 時生效。macOS 的 MLX 路徑會拒絕 GGUF；沒有 bfloat16 且不是全參數時，dtype 補成 float16。Windows 要先安裝 torchao，否則會靜默解到舊版。

## 限制

融合 MLP 只涵蓋 llama、mistral、qwen2、gemma、gemma2、cohere、granite、qwen3、falcon_h1、qwen3moe，其他 `model_type` 會 `NotImplementedError`。還要求 dropout 為 0 或開啟融合 dropout、基座沒有 bias、DoRA 沒擋住，且 FSDP 沒拒絕。全參數微調時 `get_peft_model` 直接回傳原模型。

內層迴圈靠 transformers 原始碼做字串替換，`Running training` 對不上就會失敗。TPU 被改成 `RuntimeError`，訊息是 TPUs are not yet supported。MLX 上的 `FastSentenceTransformer` 尚未實作。
', 'https://github.com/unslothai/unsloth', timestamptz '2026-12-15 13:55:00+00');

COMMIT;
