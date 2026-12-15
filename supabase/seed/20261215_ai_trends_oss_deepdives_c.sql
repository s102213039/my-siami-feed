BEGIN;

-- 2026-12-15 第三批 AI 開源深度解析，第一組三篇。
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

COMMIT;
