BEGIN;

-- 2026-12-15 第二批 AI 開源深度解析。
-- 十二個專案與 content/ai-oss-devtools 已寫的倉庫不重疊。
-- 架構、模組與程式片段來自當日 clone 後打開的原始碼；星數若寫在正文，來自同日 GitHub API。

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '雙引擎切面：TurboMind 非同步批次與 PyTorch 排程', 'LMDeploy 用同一套 pipeline 包住兩顆引擎。TurboMind 以非同步批次和每 rank 的 Sequence 管快取，PyTorch 引擎把排程留在事件迴圈。', '## 架構

LMDeploy 的切點是同一套 Python 入口下的兩顆推論引擎。`pipeline()` 建立 `Pipeline`。路徑不在本機時先下載，再由 `autoget_backend_config` 選引擎。傳入 `PytorchEngineConfig` 就固定走 PyTorch；否則 `autoget_backend` 先問 TurboMind 是否已編成且 `is_supported` 認得模型，認不得或函式庫沒編進去就退回 PyTorch。S3 Run:ai 路徑在此被擋下，只允許 PyTorch。

TurboMind 的現行契約在 `src/turbomind/engine/README.md`。對外單位是 `Request`，帶生成設定、輸入輸出張量、取消旗標與回呼；每個張量平行 rank 另有自己的 `Sequence`。引擎執行緒跑 `InternalThreadEntry`：rank 0 向 `Gateway` 取請求，沒有尚未結束的請求才阻塞；多 rank 時廣播 `RequestData`，再 Accept、Cancel、Retire，並用 data parallel 的 AllReduce 看是否還有活躍請求。有工作才 `Schedule`、處理無法前進的佇列首、`Setup`，把 `BatchData` 推進 outbound，等模型執行緒的 done event 後 `Update`。模型執行緒只做 `BatchOp` 的 prepare、forward 與 unprep。

舊文件把這條持續批次稱為 persistent batch，KV 是帶 LRU 的池：命中直接交還，逐出後只留 token id。現行 `Scheduler::Schedule` 仍決定誰 active、`history_len` 與 `input_len`，但 cache object 裡是 KV、GDN 狀態或 checkpoint，由模組自己解釋。

PyTorch 引擎共用服務介面。文件把一步拆成送請求的 `EngineInstance`、`RequestManager`、以 page block 配 KV 的 `Scheduler`，以及換頁的 `ModelAgent`。`EngineLoop.main_loop` 預取下一批、`activate_seqs`、收回 forward 輸出；sleep 前丟掉已預取批次，因為 sleep 會結束 scheduler session 並釋放 KV。

## 核心模組

離線入口是 `lmdeploy/api.py` 的 `pipeline`。線上入口是 `serve/openai/api_server.py` 的 `serve`，預設 backend 為 turbomind、埠 23333。它用同一個 `get_task` 取得 `pipeline_class`，可掛 reasoning parser、tool call parser，以及與推論迴圈分開的 monitoring port。`task` 只接受 `intern-decision`，並會把 backend 改成 pytorch；這條服務路徑上的 PyTorch 引擎還會打開 `enable_mp_engine`。

`Gateway` 持有 `RequestQueue` 與 signal 執行緒，串流回呼不跑在排程執行緒上。`Schedule` 跳過 `retiring` 序列，用 `max_forward_token_num` 與 `max_context_token_num` 當上限，再分成原本 active、swap-in 與 swap-out。若沒人被准入且沒有 inflight，`FailStalledHeadOfLine` 讓佇列首以 `kOutOfMemory` 退場並釋放 cache。`Request` 另以錯誤碼表示序列 id 衝突、超長，以及 prefix caching 與非零 step 不相容。`EngineLoop` 另掛 preprocess、回覆送出與 PD migration。文件寫明 Scheduler 以 block 驅逐未用頁，並用分頁掛多個 LoRA，不必先併進權重。

## 關鍵程式

src/turbomind/engine/engine.cc

```cpp
        if (n_active) {

            Schedule();

            FailStalledHeadOfLine(signals);

            UpdateScheduleMetrics(true);

            MaybeLogCacheStats();

            Setup(*d);
```

src/turbomind/engine/request.h

```cpp
// Unlike `Request` which is shared by all local TP ranks, each rank has its own `Sequence`.
struct Sequence {

    std::shared_ptr<Request> req;

    const GenerationConfig& gen_cfg;

    explicit Sequence(std::shared_ptr<Request> r): req{std::move(r)}, gen_cfg{req->gen_cfg} {}
```

## 適用情境

適合要同時留一條 C++ 路徑和一條改模型的 Python 路徑。模型被 TurboMind 認得，且需要 persistent batch、prefix caching 與張量平行時，自動選擇會停在 TurboMind。新架構、函式庫沒編進去、Run:ai 物件路徑，或 intern-decision，會走 `EngineLoop`。離線 `infer` 與 OpenAI 服務最後都回到同一種 pipeline。

## 限制

`lmdeploy.api.serve` 與 `client` 已棄用，呼叫會丟 `NotImplementedError`，服務要走命令列 api_server。TurboMind 相對 FasterTransformer 拿掉 beam search、sparse GEMM，以及 GPT、T5 等模型族。權重版面仍沿早期 LLaMA，Hugging Face 的 `W_q`、`W_k` 要在轉換時對齊。請求結束後不能再排程，但 `inflight` 未歸零前不能釋放仍被已提交批次引用的資源。PyTorch 文件中的 fused mHC 與 sparse MLA 要另設環境變數，並綁定 GPU 架構、精度與 batch 形狀。兩套引擎認得的模型不同，選錯會在 `autoget_backend` 退回，或在 Run:ai 與 intern-decision 的檢查失敗。
', 'https://github.com/InternLM/lmdeploy', timestamptz '2026-12-15 12:00:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '先編成模型庫，再以動作步進執行的推論引擎', 'MLC LLM 先把模型編成目標平台的模型庫，再由同一顆引擎逐步執行。一般路徑是 prefill 接 decode，推測解碼與拆分部署會換成另一串動作。', '## 架構

MLC LLM 的切點是先編譯、再執行。README 與入門文件把一次對話拆成三段：取得已量化權重、用 Apache TVM 編成該平台的模型庫、再由 runtime 同時吃模型庫與權重。Python API 可以不先給 `model_lib`，找不到就 JIT 編譯。文件寫明各平台可共用同一份權重，模型庫則要按架構、量化、metadata 與平台重編。

編譯在 `python/mlc_llm/interface/compile.py` 的 `_compile`。它先套用 overrides，再按 `quantization.kind` 建立模型，`export_tvm` 得到 Relax 模組與參數，然後在 `PassContext` 裡跑名為 `mlc_llm` 的 Relax pipeline，交給 `build_func` 寫出產物。pipeline 帶 target、FlashInfer、cuBLAS、FasterTransformer 與變數上界。CUDA graph 只對 batch decode 與 verify 記下符號維度。metadata 記錄量化名、prefill chunk、張量平行分片數與 pipeline stage 數。

執行期在 `cpp/serve`。`Engine::Create` 載入參數，依 page size、最大序列數、總長度、prefill chunk、history 與 prefix 回收上限建立 KV cache，並配置 embedding 與 hidden workspace，再準備 tokenizer 與 xgrammar。`CreateEngineActions` 排出 `EngineAction`。`EngineImpl::Step` 依序呼叫 `action->Step`，第一個處理到請求的動作做完後處理就返回。`EngineStateObj` 把尚未開始的請求放在 `waiting_queue`，處理中的放在 `running_queue`。

## 核心模組

對外三條入口一致：聊天命令、`MLCEngine`、REST。`MLCEngine` 在 `python/mlc_llm/serve/engine.py`，參數是模型路徑或 Hugging Face 上的 MLC 模型、裝置、可選模型庫，以及 `local`、`interactive`、`server`。未覆寫時，interactive 把最大序列數收到 1，local 收到 4，server 再按記憶體推容量。C++ 物件經 `EngineModule` 露出 `init`、`add_request`、`abort_request` 與 `step`。

`Request` 是可再派送的提交單位，帶 id、多模態 inputs 與 `GenerationConfig`，執行中狀態另放 `RequestState`。Prefix cache 匹配結果含已預填偏移、可 fork 或重用的序列。`PrefixCacheMode` 只有停用與 paged radix tree，預設 radix；回收數 0 等於關掉，-1 表示不設上限。

一般動作列是 `NewRequestPrefill`、`BatchJumpForward`、`BatchDecode`。推測模式要求模型數大於 1，再依 Eagle、Medusa、固定 draft 長度，或 draft 長度為 0 的自動模式改排 draft 與 verify。disaggregation 為真時，非推測分支只留 prefill 與 decode，並一律把 `DisaggPrepareReceive` 與 `DisaggRemoteSend` 插到最前面。`PrefillMode` 另有純 chunked，以及把部分 decode 融進 prefill 的 hybrid。

## 關鍵程式

cpp/serve/engine_actions/action_commons.cc

```cpp
    // The normal mode.
    actions = {EngineAction::NewRequestPrefill(models,            //
                                               logit_processor,   //
                                               sampler,           //
                                               model_workspaces,  //
                                               engine_config,     //
                                               model_configs,     //
                                               trace_recorder),
               EngineAction::BatchJumpForward(models, tokenizer, trace_recorder),
               EngineAction::BatchDecode(models, tokenizer, logit_processor, sampler, engine_config,
                                         trace_recorder)};
```

python/mlc_llm/interface/compile.py

```python
        model, _ = args.model.quantize[args.quantization.kind](model_config, args.quantization)
        # Step 2. Exporting the model to TVM
        logger.info("Exporting the model to TVM compiler")
        mod, named_params, ext_mods = model.export_tvm(
            spec=model.get_default_spec(),
            allow_extern=True,
        )
        # Step 3. Running relax compilation pipeline
        logger.info("Running optimizations using TVM")
```

## 適用情境

適合要把同一份模型邏輯送到不同執行環境，而且接受模型庫綁定平台。README 的表把 Linux 與 Windows 上的 Vulkan、ROCm、CUDA，macOS 的 Metal，瀏覽器的 WebGPU 與 WASM，iOS 的 Metal，以及 Android 上 Adreno、Mali 的 OpenCL，都列進同一顆 MLCEngine。單人對話用 interactive 或 local；要併發並盡量使用 GPU 記憶體時用 server。OpenAI 形狀的介面可用 `MLCEngine.chat.completions`，或由 `mlc_llm serve` 掛成 REST。

## 限制

模型庫綁住編譯當下的 target、量化與 prefill chunk，換平台就要重編。`_compile` 在 ft-quant 或 KN layout（註解點名 q3f16_0 與 q4f16_0）再加上張量平行時，直接丟 `NotImplementedError`。模型需要 generic KV cache 時，FlashInfer 會被關掉。Relax pipeline 把 `tirx.disable_cse_tir` 設成真，用來避開 TVM CSE 回歸。`engine.h` 仍寫只跑一個模型、推測解碼尚未實作，但 `engine.cc` 已按模型數量組 speculative actions。`Step` 在 running queue 非空卻沒有動作處理到請求時會檢查失敗。`EngineConfigNode` 兩個 sequence length 欄位的註解和名字描述的是相反的量。
', 'https://github.com/mlc-ai/mlc-llm', timestamptz '2026-12-15 12:05:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'GraphRAG：從文本建圖到分層查詢', 'GraphRAG 用語言模型從私有文本抽出實體與關係，再以階層社群報告回答跨文件問題。索引由具名 workflow 串起，查詢分成 global 與 local 兩個入口。', '## 架構

GraphRAG 把私有文本編成知識圖，查詢時用社群與實體當上下文。`packages/graphrag/pyproject.toml` 寫明版本 3.3.0，Python 為 3.11 以上、3.14 之前。README 把它定義成從非結構化文字抽出結構化資料的管線，並說明程式是方法示範；專案進入維護後，只處理錯誤與相依更新。

索引入口 `build_index` 依方法呼叫 `PipelineFactory.create_pipeline`，再把具名 workflow 交給 `run_pipeline`。查詢入口在 `api/query.py`。`global_search` 與 `local_search` 收集 context 後轉進 streaming 函式，把片段接成完整回答。呼叫端傳入 entities、communities、community_reports；local 另需 text_units 與 relationships。同檔還定義 `drift_search`。

## 核心模組

`PipelineFactory` 在未覆寫 workflows 時組出管線。Standard 從 load_input_documents、create_base_text_units、create_final_documents 開始，接著 extract_graph、finalize_graph、extract_covariates、create_communities、create_final_text_units、create_community_reports、generate_text_embeddings。Fast 改為 extract_graph_nlp，並在 finalize_graph 前插入 prune_graph，報告改走 create_community_reports_text。增量由 `_get_method` 加上 `-update`，索引後再合併文件、圖、社群、報告與嵌入。

`run_pipeline` 用 graphrag_storage 與 graphrag_cache 建立儲存、表格與快取，並讀取 context.json。直接傳入 DataFrame 時寫入 documents，並移除 load_input_documents。增量把舊表複製到 previous，新內容寫進帶時間戳的 delta。`_run_pipeline` 逐步執行；workflow 回傳 stop，或該步丟出例外時，這次管線結束。

`extract_graph` 對 text_units 建立抽取與摘要兩個 completion。extractor 讀 text 欄。實體或關係為空就拋出 ValueError。通過後複製 raw 表，`summarize_descriptions` 依 title 合併實體、依 source 與 target 合併關係，再寫出 entities 與 relationships。只有 snapshots.raw_graph 為真才另存 raw 表。

`create_communities` 從 relationships 呼叫 `cluster_graph`。函式把邊正規化成無向並去重，可選 stable_lcc，再送進 `hierarchical_leiden`。社群帶有 level、community、parent 與 title。workflow 對回 entity id，只保留社群內部的邊。

`local_search_streaming` 取出 entity description 的向量庫，交給 `get_local_search_engine`。`LocalSearch.search` 先 build_context，再把 context_chunks 填進 system prompt 串流生成。`GlobalSearch.stream_search` 對每個 context chunk 平行呼叫 `_map_response_single_batch`，再串流 reduce。map 預設 json_mode，並行上限 32。dynamic_community_selection 為真時，community_level 只當層級上限。

## 關鍵程式

packages/graphrag/graphrag/index/workflows/extract_graph.py

```python
    # this returns a graph for each text unit, to be merged later
    extracted_entities, extracted_relationships = await extractor(
        text_units=text_units,
        callbacks=callbacks,
        text_column="text",
        id_column="id",
        model=extraction_model,
        prompt=extraction_prompt,
        entity_types=entity_types,
        max_gleanings=max_gleanings,
        num_threads=extraction_num_threads,
        async_type=extraction_async_type,
```

packages/graphrag/graphrag/query/structured_search/global_search/search.py

```python
        map_responses = await asyncio.gather(*[
            self._map_response_single_batch(
                context_data=data,
                query=query,
                max_length=self.map_max_length,
                **self.map_llm_params,
            )
            for data in context_result.context_chunks
        ])
```

## 適用情境

`RAI_TRANSPARENCY.md` 把用途放在必須串起多份文件的分析：資料吵雜、來源彼此矛盾，或問題比單段原文更抽象，例如詢問整份資料集的主題。它適合實體清楚的自然語言，並預期領域專家會核對回答。README 建議先做 prompt tuning。同一份 RAI 把索引標成相對昂貴，建議先用目標領域的小樣本試跑。局部實體問題走 local search；橫跨語料的主題走 global search。Fast 先用 NLP 抽圖並剪枝，用來確認產物，再決定是否做完整抽取。

## 限制

API 檔頭寫明介面不保證向後相容。README 要求小版號之間重新產生設定。抽不出實體或關係時，標準管線在 extract_graph 中止。local search 只組一次上下文視窗。global search 依賴社群報告，報告又依賴抽取提示，特殊領域要在提示裡寫明概念。

增量更新會把舊輸出整表複製到 previous。文件把使用者定位為受信任的分析者，並指出底層模型仍可能產生不適當內容。專案處於維護狀態。授權以根目錄 LICENSE 的 MIT 為準。
', 'https://github.com/microsoft/graphrag', timestamptz '2026-12-15 12:10:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'txtai：嵌入索引如何接上管線', 'txtai 把向量索引、關聯資料與可選圖網路收進同一個 Embeddings。Pipeline 負責模型任務，Workflow 將任務串成批次，RAG 再把檢索接到生成模型。', '## 架構

txtai 的 README 把專案寫成語意搜尋、語言模型編排與工作流合一的框架。核心是 embeddings database：向量索引、圖網路與關聯資料庫收在同一個 `Embeddings`。Pipeline 負責模型任務，Workflow 把任務串成批次。README 寫明 Python 3.11 以上，並點名 Transformers、sentence-transformers 與 FastAPI。根目錄 LICENSE 是 Apache License 2.0。

`Embeddings` 建構時呼叫 `configure`。dense 模型由 `loadvectors` 經 VectorsFactory 建立。未指定模型且 `defaultallowed` 通過時，`defaults` 把 path 設成 sentence-transformers/all-MiniLM-L6-v2。keyword、sparse、hybrid 會展開成 scoring，hybrid 同時打開 dense。graph 設為 True 時先變成空設定，再交給 GraphFactory。

`Pipeline` 基底只要求 `__call__`。`PipelineFactory.create` 以短名或點號路徑找類別；對象若是函式就直接當管線。`Workflow` 持有 task 清單，`__call__` 先跑 initialize，再按 batch 送進 `process`，最後 finalize。RAG 是一種 Pipeline：建構子收 similarity（embeddings 或 similarity 管線）與模型路徑，`__call__` 先檢索再組 prompt。

## 核心模組

`Embeddings.index` 覆寫既有索引。`initindex` 建立資料庫、scoring、子索引、圖與 multivector，ANN 等向量算完才由 `createann` 建立。`Transform` 消費 `Stream`。有 dense 模型時 `model.vectors` 依 batch（預設 1024）產出向量，否則只收集 id。`stream` 把 text 或 object 送去向量化，並把原文件分批寫進資料庫、scoring 與圖。pca 開啟時，`Reducer` 先去掉主成分。upsert 先確認底層有 append，已存在的 id 只刪一次再追加。

`batchtransform` 用 `findmodel` 選模型：有子索引名就用該模型，否則依序是自身 dense、scoring、子索引。`search` 轉呼叫 `batchsearch`。圖已建立且參數 graph 為真時，結果改走 `graph.filter`。`batchsimilarity` 把查詢與資料分成 query、data 再做內積；說明寫明正規化後等於餘弦相似度。`STVectors.encode` 依 category 呼叫 encode_query、encode_document 或 encode，預設批次 32。套件未安裝時，建構函式要求 vectors extra。

RAG 的 `score` 負責把檢索接到生成之前。similarity 若是 Similarity 管線就直接打分；呼叫端帶了 texts 就走 `batchsimilarity`；否則 `batchsearch`，並假設 content 已開、結果含 text。通過必含詞、排除詞、minscore 與 mintokens 後，`__call__` 取前 context 筆（預設 3），交給 Questions 或 LLM。預設模板只有 question 與 context。`Workflow.__call__` 用 `Execute`，batch 預設 100，同一批依序經過每個 task。`schedule` 需要 croniter。

## 關鍵程式

src/python/txtai/embeddings/base.py

```python
                if self.config.get("pca"):
                    self.reducer = Reducer(embeddings, self.config["pca"])
                    self.reducer(embeddings)

                # Save index dimensions
                self.config["dimensions"] = dimensions

                # Create approximate nearest neighbor index
                self.ann = self.createann()

                # Add embeddings to the index
                self.ann.index(embeddings)
```

src/python/txtai/pipeline/llm/rag.py

```python
        if isinstance(self.similarity, Similarity):
            # Score using similarity pipeline
            scores = self.similarity(queries, [t for _, t in segments])
        elif texts:
            # Score using embeddings.batchsimilarity
            scores = self.similarity.batchsimilarity([self.tokenize(x) for x in queries], tokenlist)
        else:
            # Score using embeddings.batchsearch
            scores, segments, tokenlist = self.batchsearch(queries)
```

## 適用情境

README 把用途分成語意搜尋、語言模型編排，以及較小模型串成的工作流。相似度檢索對 `Embeddings` 呼叫 index 再 search，預設模型是 all-MiniLM-L6-v2。keyword 或 hybrid 打開 scoring，hybrid 仍保留 dense。打開 graph 後，索引收尾用同一套 Search 建圖，查詢可回傳子圖。RAG 在沒有外部 texts 時做 batchsearch，有 texts 時只算 batchsimilarity，生成端可以是 LLM 或抽取式問答。Workflow 則把 Pipeline 接成批次，也可用 cron 重複執行。

## 限制

`Embeddings` 的說明把執行緒安全限定在讀取，寫入要自行同步。`index` 會覆寫既有索引；追加必須走 upsert，且 ANN 要實作 append，檢查失敗時資料不會被改。RAG 的 batchsearch 假設結果帶 text，沒有原文入庫時拿不到段落。預設只取 3 筆上下文。模板若缺少 question 或 context，`prompts` 的 format 會失敗。

`STVectors` 與 `Workflow.schedule` 都依賴額外套件，缺件時直接丟 ImportError。pca、sparse 與 graph 要在設定裡打開。`createann` 只在 path、method、transform 有值，或允許預設模型時才建立索引。`Embeddings.index` 這條路徑產出向量索引與可選圖，不會在同一步寫出階層社群報告。
', 'https://github.com/neuml/txtai', timestamptz '2026-12-15 12:15:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'LlamaIndex 核心：索引、檢索與查詢引擎', 'LlamaIndex 把文件建成索引後，由 RetrieverQueryEngine 先檢索再合成答案。向量檢索預設 top-k 為 2，回應模式預設 compact。', '## 架構

LlamaIndex 分成核心與整合。README 的安裝是 starter 套件 llama-index，或 llama-index-core 再另裝 LLM、embedding、vector store。匯入含 core 即核心。README 寫公司重心已轉向 LlamaParse。LICENSE 與 GitHub spdx_id 都是 MIT，著作權人 Jerry Liu。

BaseIndex.as_query_engine 先 as_retriever，未傳 LLM 用 Settings.llm，再 RetrieverQueryEngine.from_args。response_mode 預設 COMPACT，合成器是 CompactAndRefine。query 把字串包成 QueryBundle 後呼叫 _query。_query 先 retrieve，其後依序跑 node_postprocessors，再 synthesize。

VectorStoreIndex.as_retriever 回傳 VectorIndexRetriever，node_ids 來自 index_struct.nodes_dict。查詢需要向量、embedding 仍是 None、且 embedding_strs 非空時，_retrieve 呼叫 get_agg_embedding_from_queries，再以 VectorStoreQuery 查 vector store。缺節點向 docstore 補。

## 核心模組

公開匯出含 VectorStoreIndex、SummaryIndex、TreeIndex、DocumentSummaryIndex、KnowledgeGraphIndex、PropertyGraphIndex，以及 SQLStructStoreIndex、MultiModalVectorStoreIndex、EmptyIndex。索引函式本體只核對 BaseIndex 與 VectorStoreIndex。

BaseIndex 要求 nodes、objects、index_struct 至少一個，且 nodes 與 index_struct 不能並存。傳入 Document 會要求改走 from_documents。該方法先 set_document_hash，再 run_transformations。未給 storage_context 時用 from_defaults。基底 build_index_from_nodes 會先 add_documents。

無 persist_dir 時預設 SimpleDocumentStore、SimpleIndexStore、SimpleGraphStore 與 SimpleVectorStore。insert_batch_size 預設 2048。空嵌入內容的節點會被濾掉，其餘分批 embed 後 vector_store.add。store 不存文字或 store_nodes_override 為真時，去掉 embedding 再寫入 docstore。store 自存文字時，只有 ImageNode 與 IndexNode 這樣寫。from_vector_store 要求 stores_text 為真。

similarity_top_k 預設 2。TEXT_SEARCH 與 SPARSE 不做查詢嵌入。retrieve 在 _retrieve 後做遞迴檢索並依 node_id 去重。_aretrieve 直接呼叫同步 _retrieve。compact 先併塊再 refine。NO_TEXT 只回節點。

## 關鍵程式

llama-index-core/llama_index/core/indices/base.py

```
        retriever = self.as_retriever(**kwargs)
        llm = (
            resolve_llm(llm, callback_manager=self._callback_manager)
            if llm
            else Settings.llm
        )

        return RetrieverQueryEngine.from_args(
            retriever,
            llm=llm,
            **kwargs,
        )
```

llama-index-core/llama_index/core/indices/vector_store/retrievers/retriever.py

```
    def _retrieve(
        self,
        query_bundle: QueryBundle,
    ) -> List[NodeWithScore]:
        if self._needs_embedding():
            if query_bundle.embedding is None and len(query_bundle.embedding_strs) > 0:
                query_bundle.embedding = (
                    self._embed_model.get_agg_embedding_from_queries(
                        query_bundle.embedding_strs
                    )
                )
        return self._get_nodes_with_embeddings(query_bundle)
```

## 適用情境

README 的高階路徑是 SimpleDirectoryReader、VectorStoreIndex.from_documents、as_query_engine 後 query，用來把 API、PDF、文件與 SQL 接上 LLM。本機範例把 Settings.llm 設為 Ollama，embed_model 設為 HuggingFaceEmbedding。

NO_TEXT 回節點，CONTEXT_ONLY 回拼接文字。已存文字的向量庫用 from_vector_store。BEST 與 CONDENSE_PLUS_CONTEXT 都進 CondensePlusContextChatEngine。CONDENSE_QUESTION、CONTEXT、SIMPLE 分別進 CondenseQuestionChatEngine、ContextChatEngine、SimpleChatEngine。

## 限制

文件字串把 ChatMode.BEST 寫成使用 react 或 openai agent，程式卻把 BEST 與 CONDENSE_PLUS_CONTEXT 送進 CondensePlusContextChatEngine。REACT 與 OPENAI 模式直接 ValueError，要求改用 ReActAgent 或 FunctionAgent。

Document 清單不能進建構子。stores_text 為假不能 from_vector_store。nodes 與 ids 都是 None 時 ValueError，id 對不到 index struct 或 docstore 時 KeyError。未改 top-k 只取 2 筆。空嵌入內容的節點被跳過。README 寫整合套件超過 300 個。
', 'https://github.com/run-llama/llama_index', timestamptz '2026-12-15 12:20:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Mem0：對話抽成事實，混合加權檢索', '開源 SDK 用一次 LLM 呼叫把對話抽成只增不改的事實句，寫進向量庫，並在實體集合與 SQLite 留下旁路。查詢只從語意候選出發，再用關鍵字與實體連結加權後交回記憶原文。', '## 架構

Mem0 開源 SDK 的記憶單元是一句自足的事實文字。`Memory.add` 在預設 `infer=True` 時走 V3 批次管線：用目前訊息的嵌入，在同一 `user_id`、`agent_id` 或 `run_id` 範圍內取出最多 10 筆既有記憶，再把 SQLite 裡最近 10 則原始訊息與這些記憶交給一次 LLM 呼叫。系統提示是 `ADDITIVE_EXTRACTION_PROMPT`，角色定義寫明唯一操作是 ADD。範圍只有 `agent_id`、沒有 `user_id` 時，再接上 `AGENT_CONTEXT_SUFFIX`。回應解析 JSON 的 `memory` 陣列，每筆取 `text`。

抽出的句子批次嵌入。預設嵌入提供者是 OpenAI，模型空著時 `OpenAIEmbedding` 用 `text-embedding-3-small`；Qdrant 預設維度 1536。預設向量庫是本機 Qdrant，collection 名 `mem0`，路徑 `/tmp/qdrant`，`on_disk` 預設 False。同一批以及這 10 筆近鄰裡，原文 MD5 相同就跳過。寫入 payload 的 `data` 是事實句，並帶 `hash`、`text_lemmatized`、`created_at`、`updated_at` 與範圍欄位。回傳事件是 ADD。歷史寫入 SQLite，預設路徑是 `~/.mem0/history.db`（可用 `MEM0_DIR` 改）的 `history` 表；原始對話進 `messages` 表，工作階段鍵由排序後的 `user_id`、`agent_id`、`run_id` 組成。

實體是旁路集合。`extract_entities_batch` 用 spaCy 從事實句抽出專有名詞、引號詞與名詞複合，嵌入後寫入 `{collection}_entities`。同名先做空白與大小寫正規化的精確比對，否則語意分數至少 0.95 才併入既有列，並把 `memory_id` 放進該列的 `linked_memory_ids`。spaCy 不可用時實體清單為空，事實句仍會入庫。

`infer=False` 不呼叫 LLM，每則非 system 訊息的原文各成一筆，payload 帶 `role`。`agent_id` 加上 `memory_type="procedural_memory"` 時改走 `_create_procedural_memory`。`add` 的 `timestamp` 在開源路徑會丟錯，錯誤文案把它標成平台功能。

## 核心模組

`Memory` 在 `mem0/memory/main.py`，建構時接上嵌入器、向量庫、LLM 與 `SQLiteManager`。預設 LLM 提供者是 OpenAI，`LlmFactory` 對到 `OpenAILLM`，模型空著時設為 `gpt-5-mini`。提示組裝在 `mem0/configs/prompts.py` 的 `generate_additive_extraction_prompt`：依序放入摘要、最近抽出、既有記憶、新訊息、前 k 則訊息、觀察日與今天。實際呼叫只傳既有記憶、新訊息、最近訊息與自訂指令，摘要與最近抽出因此是空陣列；觀察日沒另行指定時等於當天 UTC 日期。既有記憶在送進提示前會把 UUID 改成 "0"、"1" 這種整數代號。

`mem0/utils/scoring.py` 的 `score_and_rank` 做檢索融合。`entity_extraction.py` 與 `lemmatization.py` 負責實體與 BM25 詞形，spaCy 缺失時分別退成空清單與原文。`mem0/memory/storage.py` 的 `SQLiteManager` 管歷史與訊息。同檔仍留舊版抽取與四操作提示，V3 的 `_add_to_vector_store` 沒有呼叫它們。

## 關鍵程式

mem0/memory/main.py

```
        is_agent_scoped = bool(filters.get("agent_id")) and not filters.get("user_id")
        system_prompt = ADDITIVE_EXTRACTION_PROMPT
        if is_agent_scoped:
            system_prompt += AGENT_CONTEXT_SUFFIX

        custom_instr = prompt or self.custom_instructions

        user_prompt = generate_additive_extraction_prompt(
            existing_memories=existing_memories,
            new_messages=parsed_messages,
            last_k_messages=last_messages,
            custom_instructions=custom_instr,
```

mem0/utils/scoring.py

```
        semantic_score = result.get("score") or 0.0
        if semantic_score < threshold:
            continue

        mem_id_str = str(mem_id)
        bm25_score = bm25_scores.get(mem_id_str, 0.0)
        entity_boost = entity_boosts.get(mem_id_str, 0.0)

        raw_combined = semantic_score + bm25_score + entity_boost
        combined = min(raw_combined / max_possible, 1.0)
```

## 適用情境

適合把多輪對話收成可按人、按代理、按一次執行隔離的偏好與事實，下一輪把命中的句子放進提示。客服與個人助理這類「記住使用者說過什麼」貼近這套資料模型。呼叫端自己組上下文：`search` 回傳 `results` 裡的 `memory` 與分數，SDK 不把記憶拼成回答。關鍵字分要求向量庫實作 `keyword_search`；初始化時若仍是基底類別的方法，會警告混合檢索關閉，並點名 Qdrant、Elasticsearch、pgvector 支援。

## 限制

自動寫入只累積。矛盾的新事實會再存一句，要改舊句得呼叫 `update` 或 `delete`。去重只比對這次語意近鄰前 10 筆與本批的 MD5，措辭不同的同義句會再寫一筆。提示詞要求模型填 `linked_memory_ids`，寫入迴圈只讀 `text` 與 `attributed_to`，記憶之間的連結只來自 spaCy 實體集合。

檢索候選只來自語意搜尋。`_search_vector_store` 先取 `max(top_k * 4, 60)` 筆，預設 `top_k` 20、門檻 0.1。BM25 與實體加分只套在這些 id 上，純關鍵字命中不會進榜。門檻在加總前就濾掉語意分不足的候選。實體加分是相似度乘 `ENTITY_BOOST_WEIGHT`（0.5）再乘連結數懲罰，同一記憶只留最高一筆；預設不 rerank。README 的 LoCoMo 等分數寫明來自託管平台。預設 Qdrant 放在 `/tmp`，且向量預設不落盤。
', 'https://github.com/mem0ai/mem0', timestamptz '2026-12-15 12:25:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Cognee：切塊抽圖，混合組回上下文', 'add 只暫存文件，cognify 再把每個切塊抽成知識圖譜並寫入圖庫與向量庫。預設混合檢索同時取出段落、實體與關係，組成上下文後才呼叫 LLM 作答。', '## 架構

Cognee 把記憶拆成暫存與成圖。`add` 只載入文字、檔案、網頁、程式庫或資料庫表，在 dataset 留下原文、抽出文字、詮釋資料與 `data_id`。內容雜湊相同就回傳既有 id，不建圖、不算嵌入。路徑已在而內容不同會丟 `DocumentUpdateRequiredError`，換圖要走 `update`。說明寫明 `remember` 串起 `add`、`cognify` 與 `improve`。

`get_default_tasks` 先分類並切塊，未指定切塊器時用 `TextChunker`。`early_chunk_indexing` 預設 True，切塊先寫入圖與向量庫，之後 `add_data_points` 看到已索引 id 就不再嵌入，實體未抽完也能做 chunk 搜尋。`extract_graph_and_summarize` 預設 `summary_method` 為 `from_extraction`：每切塊抽一次，摘要用型別與關係文字拼成。沒有關係的切塊原樣入庫。

`extract_graph_from_data` 給每個 `DocumentChunk` 帶時間提示，平行呼叫 `extract_content_graph`。沒有自訂提示時依 `graph_prompt_path` 渲染並填入 `temporal_hints`，再以結構化輸出填 `KnowledgeGraph`。自訂提示原樣送出。`Node.id` 只在該切塊圖內有效；存下的實體 id 來自 `name`，同名跨切塊收成一個節點。`type` 變成 `EntityType`，以 `is_a` 相連；型別 `Timestamp` 且名稱是正規化日期時改成時間節點。重複的 node id 只留第一個。`integrate_chunk_graphs` 轉成 DataPoint，圖庫已有的邊不再掛上。`add_data_points` 展開節點與邊，去重後 upsert，並為檢索建索引。說明寫明邊不再嵌入，搜尋改讀圖、用端點向量排序。

預設三套儲存：圖資料庫提供者 `ladybug`、向量庫 LanceDB、關聯庫 SQLite（庫名 `cognee_db`）。預設 LLM 是 `openai/gpt-6-luna`，嵌入是 `openai/text-embedding-3-large`。沒有走 LLM 抽取器時，`build_standard_cognify_tasks` 改組 GLiNER demo 任務。

## 核心模組

寫入側是 `add.py`、`cognify.py`、`extract_graph_from_data.py` 與 `add_data_points.py`。抽取形狀是 `KnowledgeGraph` 的 `nodes` 與 `edges`，切塊是 `DocumentChunk`，帶原文、序號、所屬文件與 `contains`。

查詢預設 `HYBRID_COMPLETION`，由 `HybridRetriever` 執行。空圖丟 `NoDataError`。否則嵌入查詢，平行取 chunk（預設 5 筆，可乘重要度，並可選 truth 與個人偏好）與實體（預設 5 筆）。實體再向圖讀最多 10 條邊，事實預設留 5 條；本體論對上的概念釘在實體路前面。`format_hybrid_context` 接上全域前言、段落、實體、事實與衝突。段落標題是 `## Relevant passages`，正文是 chunk 的 `text`，再交給完成用 LLM。上下文全空就跳過 LLM。有 session 且快取開啟時走 `generate_completion_with_session`，並帶上用到的節點與邊 id。

`retrieve_memory_context` 先取 session 的 trace feedback，再對該代理 dataset 做 `GRAPH_SUMMARY_COMPLETION`。`only_context` 時讀 `context_result`，兩段接成記憶文字並截斷。失敗只記警告並回空字串。`persist_trace` 把這一步寫回 session。

## 關鍵程式

cognee/infrastructure/llm/extraction/knowledge_graph/extract_content_graph.py

```
    if custom_prompt:
        system_prompt = custom_prompt
    else:
        llm_config = get_llm_config()
        prompt_path = llm_config.graph_prompt_path

        # Check if the prompt path is an absolute path or just a filename
        if os.path.isabs(prompt_path):
            # directory containing the file
            base_directory = os.path.dirname(prompt_path)
            # just the filename itself
            prompt_path = os.path.basename(prompt_path)
```

cognee/modules/retrieval/hybrid/context.py

```
def format_hybrid_context(global_context: str, retrieved_objects: Any) -> str:
    retrieved_objects = retrieved_objects or {}
    conflict_texts = _attached_conflict_texts(retrieved_objects)
    sections = (
        global_context,
        format_passages(retrieved_objects.get("chunks", [])),
        format_entities(retrieved_objects.get("entities", [])),
        format_facts(retrieved_objects.get("facts", []), exclude_texts=conflict_texts),
        format_conflicts(conflict_texts),
    )
    return "\n\n".join(section for section in sections if section)
```

## 適用情境

適合把文件、對話、程式與表放進同一 dataset，讓問題同時碰到原文與實體關係。程式庫走 code graph，`CODE` 不經 LLM。只要段落可用 `CHUNKS` 或 `CHUNKS_LEXICAL`。`agent_memory` 在呼叫前接上 session 回饋與圖摘要，呼叫後留下 trace。

## 限制

`add` 不改既有文件。圖的品質綁在每切塊一次結構化輸出，自訂提示拿不到時間提示。Gemini 匯入時換成另一套 `KnowledgeGraph`，多了 `summary`、`description` 與 `label`，建圖仍只讀節點與邊。README 把 GLiNER 寫成 demo，沒金鑰時 `recall` 回傳段落。Cypher 預設關閉，要設 `ALLOW_CYPHER_QUERY=true`。`embed_triplets` 已廢棄。代理檢索失敗會變成空上下文，原呼叫仍繼續。可檢索的記憶在圖庫與向量庫，關聯庫記使用者、dataset 與管線。
', 'https://github.com/topoteretes/cognee', timestamptz '2026-12-15 12:30:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'whisper.cpp：滑窗編碼解碼的離線語音辨識', '以 C API 在本機把 16 kHz PCM 編成 log-mel，再以 30 秒滑窗做編碼器與自迴歸解碼，支援貪婪、集束搜尋、VAD 與 ggml 量化權重。', '## 架構

whisper.cpp 把 OpenAI Whisper 收成 C API。README 寫明高階實作在 include/whisper.h 與 src/whisper.cpp，張量運算在同倉 ggml。whisper_init_from_file_with_params 讀 ggml 權重，whisper_full 吃 16 kHz 單聲道 float PCM。

params.vad 為真時先呼叫 whisper_vad，只留語音段；沒有語音就清空 result_all。接著 whisper_full_with_state 做 log-mel。標頭把取樣率、FFT、hop、塊長定為 16000、400、160、30。log_mel_spectrogram 在尾端補 30 秒零，前後最多反射填充 200 點，短音訊會把反射長度夾在 n_samples-1。每個 bin 再箝到最大值減 8，並做 (x+4)/4。頻譜短於 100 ms（10 個 10 ms 幀）直接返回。

語言為空、字串 "auto" 或 detect_language 時，先在 offset 呼叫 whisper_lang_auto_detect_internal；只偵測語言就結束。多語解碼前綴是 sot、語言 token，再加 transcribe 或 translate。主迴圈以 10 ms 沿 mel 滑動，每塊呼叫 whisper_encode_internal。卷積是兩層一維卷積加 GELU，第二層 stride 為 2，加上音訊位置編碼後進入音訊 Transformer。交叉注意力 KV 在 kv_cross，解碼器自注意力 KV 在 kv_self。取樣只有 WHISPER_SAMPLING_GREEDY 與 WHISPER_SAMPLING_BEAM_SEARCH。溫度從 temperature 依 temperature_inc 加到不超過 1。預設 entropy_thold 2.4、logprob_thold -1.0、no_speech_thold 0.6。結果超過 32 個 token 且熵過低，或平均 logprob 過低且無語音機率也低，該解碼器失敗並試下一個溫度。走到長度上限卻幾乎沒前進，當成重複迴圈失敗。

載入先核對 GGML_FILE_MAGIC。超參數依序讀 n_vocab、音訊與文字的 ctx、state、head、layer、n_mels、ftype，並斷言兩邊 state 維度相同。音訊層數 4、6、12、24、32 對應 tiny、base、small、medium、large；large 且 n_vocab 為 51866 時標成 v3。預設 n_mels 是 80，實際以檔案為準。examples/server/server.cpp 用 httplib 開 HTTP。POST 要求 multipart 欄位 file，整筆請求由 whisper_mutex 串起，讀成 PCM 後呼叫 whisper_full_parallel，可回 json、text、srt、vtt。

## 核心模組

mel filter 跟權重一起載入，PCM 轉頻譜不進計算圖。圖拆成 sched_conv、sched_encode、sched_cross、sched_decode，建立時 no_alloc。README 稱執行期零配置。whisper_state 分開累計 mel、encode、decode、prompt 的時間。prompt_past0 是凍結的初始提示，prompt_past1 是滾動上文，只有溫度低於 0.5 才接進解碼。塊尾剩下不足約 5 秒（seek 以 10 ms 計，條件是 seek+500）時清掉歷史，註解寫明短尾容易重複或幻覺。

時間戳除了 token 的 t0、t1，還有依模型寫死的 alignment heads，供 DTW 使用。編碼器可改走 ANEForge、Core ML、Vitis AI 或 OpenVINO，把結果寫進 embd_enc。whisper_full_parallel 在處理器數大於 1 時把 PCM 均分到各自的 whisper_state：呼叫端處理第一段，其餘放進 std::thread，再把 result_all 接回。標頭仍寫同一個 whisper_context 不可被多個執行緒同時使用。

## 關鍵程式

include/whisper.h

```
#define WHISPER_SAMPLE_RATE 16000
#define WHISPER_N_FFT       400
#define WHISPER_HOP_LENGTH  160
#define WHISPER_CHUNK_SIZE  30
```

src/whisper.cpp

```
        // encode audio features starting at offset seek
        if (!whisper_encode_internal(*ctx, *state, seek, params.n_threads, params.abort_callback, params.abort_callback_user_data)) {
            WHISPER_LOG_ERROR("%s: failed to encode\n", __func__);
            return -6;
        }
```

## 適用情境

適合沒有 Python 執行期的離線轉錄、字幕、指定語言或譯成英文。README 的記憶體表從 tiny 的 75 MiB、約 273 MB，到 large 的 2.9 GiB、約 3.9 GB；中間 base、small、medium 分別約 388 MB、852 MB、2.1 GB。quantize 範例把 ggml 收成整數權重。建置選項包含 Metal、Vulkan、CUDA、ROCm、AVX、NEON、POWER VSX、Core ML 與 OpenVINO。文法規則可在解碼當下約束 token。

## 限制

CLI 範例只接受 16-bit WAV，其他容器要先轉成 16 kHz 單聲道。短於 100 ms 只得到警告。n_text_layer 為 2 且 n_vocab 不是 51866 的蒸餾模型會強制 no_timestamps。溫度大於 0 的 fallback 使用 mt19937；每次進入 whisper_full_with_state 會把 decoder 0 的種子重設為 0，註解說明否則同一段音訊會因 state 已被呼叫幾次而得出不同文字。HTTP 服務一次只處理一筆請求。DTW 在標頭裡標成實驗。權重必須帶 ggml magic。
', 'https://github.com/ggml-org/whisper.cpp', timestamptz '2026-12-15 12:35:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'CosyVoice：語音 token、流匹配與 HiFT 合成', '零樣本語音合成把文字自迴歸成語音 token，再用條件流匹配生成 mel，最後由 HiFT 聲碼器出波形，並分成三代模型與串流介面。', '## 架構

這個倉庫做零樣本多語語音合成。推論入口在 cosyvoice/cli/cosyvoice.py。AutoModel 看目錄裡是 cosyvoice.yaml、cosyvoice2.yaml 還是 cosyvoice3.yaml，分別建構 CosyVoice、CosyVoice2、CosyVoice3。三者都用 hyperpyyaml 展開 llm、flow、hift，再由 load 讀 llm.pt、flow.pt、hift.pt。

三段合成的接法隨代而變。第一代 TransformerLM 用 6 層 Conformer 文字編碼器接 14 層 Transformer，speech_token_size 4096，sample_rate 22050。flow 是 MaskedDiffWithXvec，幀率 50；length_regulator.inference 依 token 數除以幀率再乘 22050/256 對到 mel。第二代 Qwen2LM 把 Qwen2ForCausalLM 當編碼器，詞表 6561，sample_rate 24000，token 25 Hz，mel 與 token 比為 2，flow 是 CausalMaskedDiffWithXvec。第三代 CosyVoice3LM 仍包 Qwen2Encoder，解碼頭輸出 speech_token_size+200，flow 換成 depth 22 的 DiT。

CosyVoiceFrontEnd 做進模型前的張量。文字正規化優先 ttsfrd，否則 wetext，段落大約切到 60 到 80 個 token。提示音超過 30 秒會在 _extract_speech_token 斷言。語音 token 走 ONNX，特徵是 whisper.log_mel_spectrogram 的 128 mel。說話人向量走 campplus.onnx，輸入是 16 kHz、80 維 fbank 再減均值。聲學條件從 24 kHz 波形抽出；resample_rate 為 24000 時，feat 長度收成 token 的兩倍。

CosyVoiceModel.tts 為每次呼叫產生 uuid。沒有 source_speech_token 就開執行緒跑 llm_job，否則 vc_job 把來源語音 token 放進字典。非串流等執行緒結束再 token2wav；串流每 0.1 秒看一次字典。token2wav 呼叫 flow.inference 得到 mel，再交給 hift。speed 不為 1 時對 mel 做線性插值，而且不能處在串流中途。

## 核心模組

ras_sampling 先做 nucleus，top_p 0.8 且最多 top_k 25。該 id 若在最近 10 個 token 裡重複達到 tau_r 0.1 的比例，分數就打成負無限，改走 random_sampling。輸出長度夾在文字 token 的 2 到 20 倍，未達下限時忽略 eos。inference_bistream 讓文字 generator 與提示語音 token 依 mix_ratio [5, 15] 交錯。第三代要求文字含 token 151646，也就是 <|endofprompt|>。

ConditionalCFM.solve_euler 把時間從 0 到 1 分成 n_timesteps+1 格，cosine 排程用 1-cos。三個 flow 的 inference 都傳 n_timesteps=10。每步把條件與無條件兩份速度按 inference_cfg_rate 0.7 合成，註解寫明這是 VoiceBox 的 classifier-free guidance。estimator 可以換成 TensorRT。

第一代與第二代的 hift 是 HiFTGenerator：mel 預測 f0，經神經源濾波與 ISTFT，用 cache_source 接縫。第三代是 CausalHiFTGenerator，f0 預測先轉 float64。第二代 token_hop_len 從 25 起，對齊訓練的 static_chunk_size，再乘 2 直到 4 倍。

## 關鍵程式

cosyvoice/cli/model.py

```
        if source_speech_token.shape[1] == 0:
            p = threading.Thread(target=self.llm_job, args=(text, prompt_text, llm_prompt_speech_token, llm_embedding, this_uuid))
        else:
            p = threading.Thread(target=self.vc_job, args=(source_speech_token, this_uuid))
        p.start()
```

cosyvoice/flow/flow_matching.py

```
            dphi_dt, cfg_dphi_dt = torch.split(dphi_dt, [x.size(0), x.size(0)], dim=0)
            dphi_dt = ((1.0 + self.inference_cfg_rate) * dphi_dt - self.inference_cfg_rate * cfg_dphi_dt)
            x = x + dt * dphi_dt
```

## 適用情境

example.py 把呼叫分成 SFT、zero-shot、跨語、聲音轉換、instruct，以及第二代以後的 instruct2 與文字 generator。跨語會刪掉 llm 側的提示文字與提示語音 token；instruct 拿掉 llm 的說話人向量，註解寫的理由是避免資訊外洩。第三代 README 寫九種語言、多種漢語口音，以及拼音與英文 CMU 音素修補；日文範例註明要先轉片假名。評測表裡 Fun-CosyVoice3-0.5B-2512 的 test-zh CER 是 1.21、說話人相似度 78.0。部署可載 JIT 或 TensorRT。

## 限制

權重與執行用的 yaml 不在這次 clone 裡。沒有 CUDA 時，JIT、TensorRT、fp16、vLLM 會被關掉；TensorRT 路徑斷言必須有 GPU。speed 與串流互斥。提示音上限 30 秒。跨語與 instruct2 拿掉 llm 的提示語音 token 之後，說話人只從 flow 的 embedding 與 prompt mel 進來。README 寫雙向串流延遲可到 150 ms；程式卻是 time.sleep(0.1) 輪詢，第一塊還要湊滿 hop。example.py 會把 third_party/Matcha-TTS 放進 sys.path。
', 'https://github.com/QwenAudio/CosyVoice', timestamptz '2026-12-15 12:40:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'llamafile 如何把模型封進單一執行檔', 'llamafile 把未壓縮 zip 接在執行檔後，啟動時從中央目錄 mmap 權重。server_main 補丁負責 HTTP，合併模式由主執行緒聽埠、背景執行緒跑終端機。', '## 架構

0.10.8（`llamafile/version.h` 與 `release.sh`）把程式與模型收成一支 Cosmopolitan 執行檔，尾端接 PKZIP。README 寫多數系統不用先安裝。`README_0.10.0.md` 寫新建置要跟上較新模型格式，並保留把權重打進執行檔。寫入端是子模組 `third_party/zipalign`：`main` 讀檔尾 64KB、往回找 end-of-central-directory，換掉同名中央目錄項再接輸入。`-0` 到 `-9` 是壓縮等級，`0` 為 store。`release.sh` 用 `zipalign -j0` 只留檔名且不壓縮，把 `ggml-cuda` 與 `ggml-vulkan` 的 `.so`、`.dll` 打進 `bin/llamafile`。

讀取是 `llamafile_open_gguf`。它先認 `路徑@zip內檔名`，再認 `/zip/`；註解寫該描述符不能 mmap。一般開檔得到 ENOENT、EACCES 或 EPERM 時，改開自己這支執行檔裡的同名項。檔頭 8 位元組是 `GGUF` 或 `ggml` 就當權重，否則整份當 zip，`llamafile_open_zip` 不指定檔名，只接受唯一一個 `.gguf`。`main` 在 `COSMOCC` 下先 `cosmo_args("/zip/.args")`。`parse_llamafile_args` 用 `--server`、`--chat`、`--cli` 分模式，否則 AUTO，並拿掉自家旗標；舊的 `--mmap`、`--mlock`、`-dio` 翻成 `--load-mode`。AUTO 的 `combined_main` 讓 `server_main` 留在主執行緒，就緒後以 8 MiB stack 的 pthread 當 HTTP 客戶端。

`server_main` 定義在 `tools_server_server.cpp.patch`：`llama_server` 只轉呼叫它，回呼放進 `server_run_opts`。`COSMOCC` 下先 `llamafile_has_metal()`，載入前才沙箱；合併模式與 `--connect` 略過，其餘先 `bind_socket`。聽埠後把第一個位址交給 `on_ready`。`llamafile_server_decide` 不開監聽，行程內打一次 `/v1/systemone`。

## 核心模組

`zip.h` 用巨集描述 EOCD、ZIP64、central directory 與 local file header；`ZM_` 在 Cosmopolitan 下把魔數藏起來。`zip.c` 的 `get_zip_cfile_offset` 與 `get_zip_cfile_compressed_size` 在欄位為 `0xFFFFFFFF` 時讀 extra，對不到回 -1。`llamafile_open_zip` 禁止把 -1 塞進無號長度。它核對筆數、目錄大小與偏移，拒絕非 store 的權重，把 local header 的名稱與 extra（兩個 uint16）當不可信，跳過後再查資料窗是否仍在檔內，然後 `mmap`：`MAP_SHARED`、`PROT_READ`，起點對齊 `_SC_GRANSIZE`。

GPU 庫走 `llamafile_try_load_prebuilt_dso`：執行檔目錄、`/zip/`、`~/.llamafile`、家目錄。`/zip/` 先 `llamafile_extract`，因為不能 `cosmo_dlopen`。`sandbox.c` 的 pledge/unveil 在 Linux 是 SECCOMP 與 Landlock，macOS 與 Windows 是空操作；用到 GPU 就略過。

## 關鍵程式

對齊在寫 local file header 之前。`flag_alignment` 預設 65536，且必須是二的冪。迴圈把檔長往上墊，直到偏移加表頭長度對齊。

third_party/zipalign/zipalign.c

```
        // determine size and alignment of local file header
        char *name = names[i];
        size_t namlen = strlen(name);
        size_t extlen = (2 + 2 + 8 + 8);
        size_t hdrlen = kZipLfileHdrMinSize + namlen + extlen;
        while ((zsize + hdrlen) & (flag_alignment - 1))
            ++zsize;
```

讀取端只檢查。Metal 要 16KB 對齊（`off & 16383`），64KB 預設能通過；一般 zip 只警告，仍會 mmap。表頭用 ZIP64 哨兵 `0xffffffff` 加 extra 存 64 位元長度。README 另寫 Windows 上超過 4GB 的執行檔不能跑，大模型要外掛 GGUF。

llamafile/llamafile.c

```
    // perform sanity check
    // mapping weights for apple metal gpu requires 16kb alignment
    if (off & 16383)
        fprintf(stderr, "%s: warning: use zipalign (rather than zip) to create llamafiles\n",
                file->fname);

    // map the file into memory
    long pagesz = sysconf(_SC_GRANSIZE);
    off_t mapoff = off & -pagesz;
    long skew = off - mapoff;
    file->mapsize = skew + file->size;
    file->mapping = mmap(0, file->mapsize, PROT_READ, MAP_SHARED, fd, mapoff);
```

## 適用情境

適合把小模型連同程式交給沒有套件管理的機器。macOS、Linux、BSD 標成可執行即可跑，Windows 依 README 加上 `.exe`。`.args` 可放在 zip 裡，一列一個參數。要終端機與 HTTP 並存用 AUTO；只要可被沙箱的 HTTP 用 `--server`。GPU 庫可一起打包，執行時從 `/zip/` 解到 app dir 再載入。

## 限制

多個 `.gguf` 會失敗，註解寫尚未支援 LLaVA 多檔。deflate 權重會被拒絕，對齊不符只警告。`release.sh` 把 GPU 庫路徑寫死在維護者家目錄。沙箱在 macOS 與 Windows 無效，合併模式也關掉它，因為行程內客戶端要 `connect()`。`server_tui_exit` 在非合併模式 `_exit(0)`，用來避開 Metal 清理。LICENSE 是 Apache 2.0，README 寫上游修改用 MIT。
', 'https://github.com/mozilla-ai/llamafile', timestamptz '2026-12-15 12:45:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'LocalAI 的載入路徑與推論分派', 'LocalAI 聊天經 ModelInference，由 ModelLoader 呼叫 LoadModel。分散式時 SmartRouter 選好節點，再送出同一個載入 RPC。', '## 架構

README 把 LocalAI 寫成在自己機器上跑開放模型的服務，API 用 OpenAI 與 Anthropic 形狀，後端映像按模型需要才拉。這次 README 寫安裝腳本與 `latest` 映像對應 5.0.0。LICENSE 是 MIT，著作權人 Ettore Di Giacinto。

`cmd/local-ai/main.go` 的 `main` 先設 xlog，依作業系統預設目錄用 godotenv 載 env。已移除的 P2P 旗標在 kong 之前檢查，因為解析器只報未知旗標、也看不到環境變數。接著解析 `cli.CLI`，依日誌等級重設 logger，`LoadCredentials` 後 `ctx.Run`。伺服器在 `RunCMD.Run`：處理資料目錄、P2P relay、TLS 與附加元件權限，`GetSystemState` 帶入模型路徑、後端路徑，以及是否要求後端完整性。一串 `AppOption` 接上 galleries、執行緒、上下文、prompt cache 與 API key。`WithLlamaCPPTunnelCallback` 只呼叫 `splitenv.SetLlama`。`application.New` 合併 runtime settings，註解寫 env 與 CLI 蓋過檔案；執行緒數為 0 時用 `DefaultThreads()`。

`core/http/routes/openai.go` 把 `POST /v1/chat/completions` 與 `/chat/completions` 掛到同一個 `chatHandler`。准入排在 `RouteModel` 之後，PII 遮罩排在選到實際模型之後。`ComputeChoices` 在 `UseTokenizerTemplate` 且訊息非空時把扁平 prompt 清成空字串，註解寫 Python 後端會把非空 prompt 當成 completion，然後呼叫 `ModelInferenceFunc`。`llm.go` 把該變數設成 `ModelInference`。

## 核心模組

`ModelInference` 在 gallery 安裝失敗時只記 log。它用 `ModelID()` 組前綴鏈，prompt 為空就序列化訊息，然後 `loader.Load`。載入前 `CheckIsLoaded` 讓冷啟動仍重探 media marker。接著組 `PredictOptions`（文字、圖片、影片、音訊、tools）。有 callback 走 `PredictStream`，否則 `Predict`。

`ModelLoader.Load` 是每筆請求的匯流。已有 `modelRouter` 就跳過本機快取，每次 `backendLoader`，讓 `PickBestReplica` 重選複本。未指定 backend 時 `SelectAutoLoadBackends` 依檔型過濾，試到第一個成功。`grpcModel` 看得到 router 就把選項交出去；本機進 `spawnGRPCModel`：URI 是檔案就綁 `127.0.0.1` 並 `StartProcess`，是位址就建沒有行程的 `Model`。HealthCheck 通過才 `LoadModel`。

分散式同一句 RPC 在 `scheduleAndLoadPhases`：選節點與複本，狀態由 staging 到 loading，可先 `stageModelFiles`。成功才寫 loaded，並用 `withoutProxyKey` 去掉 API key 再存 blob。註解寫 gRPC 逾時只取消客戶端，所以放棄的載入會 `reapAbandonedLoad`。`applyNodeContextAndThreads` 可用節點 VRAM 改寫上下文，使用者明確設過的值保持不動。

## 關鍵程式

冷啟動先 `proto.Clone` 選項，避免下一次自動探測共用時拷到 protobuf 內部的鎖，然後送 `LoadModel`。失敗就停掉剛拉起的行程。

pkg/model/initializers.go

```
	options := proto.Clone(o.gRPCOptions).(*pb.ModelOptions)
	options.Model = modelName
	options.ModelFile = modelFile
	options.ModelPath = ml.ModelPath

	xlog.Debug("GRPC: Loading model", "modelID", modelID, "backend", backend)

	res, err := client.GRPC(o.parallelRequests, ml.wd).LoadModel(detachedLoadContext(o.context), options)
	if err != nil {
		ml.stopLoadProcess(client, modelID)
		return nil, outdatedBackend(backend, fmt.Errorf("could not load model: %w", err))
	}
```

串流不再載入第二次。`PredictStream` 對每個 `Reply` 記用量並累積 `ChatDeltas`。

core/backend/llm.go

```
			err := inferenceModel.PredictStream(ctx, opts, func(reply *proto.Reply) {
				if !measure.reply(reply, true) {
					return
				}
				msg := reply.Message
				tokenUsage.ApplyReply(reply, true)

				// Collect chat deltas from C++ autoparser
				if len(reply.ChatDeltas) > 0 {
					allChatDeltas = append(allChatDeltas, reply.ChatDeltas...)
				}
```

## 適用情境

適合已有模型檔、要用同一組 OpenAI 形狀路由提供聊天，而後端可以事後才裝的機器。單機依檔型試後端；多機把 `LoadModel` 交給 `SmartRouter`，前端可以沒有 GPU。冷啟動 INFO 寫明 YAML 可蓋掉硬體自動調整，`LOCALAI_DISABLE_HARDWARE_DEFAULTS=true` 會關掉它。圖片、影片與音訊在進 gRPC 前就進 `PredictOptions`。

## 限制

自動選後端會逐個試，冷啟動可能先付幾次起行程的成本。分散式每筆請求都重選複本。gRPC 期限取消不了停在同步載入的後端。Gallery 安裝失敗不會停請求。這條路徑停在 `LoadModel` 與 `Predict`/`PredictStream`，後端行程內的運算不在這幾個檔。附加元件與 P2P 由 `Run` 和 `New` 另外接上。失敗的 staging 列會被清掉；載入期間修訂號若已變，清理讓給那次編輯。
', 'https://github.com/mudler/LocalAI', timestamptz '2026-12-15 12:50:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'mistral.rs 的載入、調度與就地量化', 'mistral.rs 依 ModelSelected 選 loader，Engine 每輪向 scheduler 要一批序列。IsqBits 依裝置把位元寬換成 AFQ 或 QK。', '## 架構

工作區 `Cargo.toml` 版本是 0.10.0，成員含 `mistralrs-cli`、`mistralrs-core`、`mistralrs-quant`、`mistralrs-paged-attn`，以及視覺、音訊、MCP 與沙箱。預設成員不含 `mistralrs-pyo3`，註解寫這是為了避免把 libpython 連進 CLI。README 的入口是 `mistralrs serve`，`--quant` 選量化。LICENSE 是 MIT，著作權人 Eric Buehler。

`mistralrs-cli/src/main.rs` 用 mimalloc 當全域配置器，註解寫系統配置器的 page fault 會主導小模型 CPU 推論。`main` 先初始化 candle thread pool，再用 clap 把 `Serve`、量化與 tune 交給 `run_server`、`run_quantize`、`run_tune`。`lib.rs` 的 `build_engine_runtime` 建多執行緒 tokio，執行緒數等於 candle 的 pool，並在執行緒開始時設 affinity，然後匯出 `Engine`。

`loader_from_model_selected` 按 `ModelSelected` 分叉：`Toml` 讀設定，`Plain` 用 `NormalLoaderBuilder`，`Run` 用 `AutoLoaderBuilder` 同時帶文字、多模態與嵌入。GGUF 或 GGML 若同時要求內建 MTP 就 `bail`。`hf_config_overrides` 不適用 GGUF，但 GGUF 可以帶 `max_model_len`。`GGUFArchitecture` 列出 Llama、Qwen2、Qwen3、Qwen3MoE、Mistral3、Phi3 等；`from_value` 對不上就回未知架構。多檔以分號切開，`read_ordering` 開不到檔會 `panic`。

## 核心模組

`Engine` 建立時讀 pipeline：批次是否要同質、是否支援 packed prefill、cache 是否 hybrid。CUDA 或 Metal 且不是 X-LoRA 時，prompt chunk 才對 scheduler 可見。`into_scheduler` 只建 `DefaultScheduler` 或帶 `CacheConfig` 的 `PagedAttentionScheduler`。`DefaultSchedulerMethod` 讀到的變體只有 `Fixed(NonZeroUsize)`，註解寫它用來讓 waiting 序列在該步開始跑。輸出分成 `completion` 與 `prompt`。常數是一次最多 4096 個 batched tokens、prefill chunk 512、decode 在 prefill 前最多 8 步。

主迴圈把請求放進 pending。CUDA 上若還握著 decode lease 就先續跑或 drain，然後 `scheduler.schedule`。default 路徑進 `run_default_scheduler_step`，依 KV cache 下 `CacheInstruction::In`、`Out` 或 `Reset`。paged 路徑取出 `block_size` 與 `KVCacheManager`，再 `run_paged_attention_step`。`refresh_paged_cache_config` 在重載後模式不一致時 `bail`。

`IsqType` 含 Q4_0 到 Q8K、HQQ、F8E4M3、AFQ、F8Q8、MXFP4。`IsqBits::resolve` 在 Metal 上把 2/3/4/6/8 bit 對到 AFQ，其他裝置對到 QK 或 Q8_0，5 bit 兩邊都是 Q5K。`requantize_and_swap` 成功才 `replace`，失敗層留著原 resident。峰值達 1GiB 的工作標成 `large_job`。

## 關鍵程式

具體 scheduler 在轉成 trait 物件時就定了，迴圈只看 `SchedulerOutput`。

mistralrs-core/src/scheduler/mod.rs

```
    pub fn into_scheduler(self) -> Arc<Mutex<dyn Scheduler>> {
        match self {
            Self::DefaultScheduler { method } => {
                Arc::new(Mutex::new(DefaultScheduler::new(method)))
            }
            Self::PagedAttentionMeta {
                max_num_seqs,
                max_num_batched_tokens,
                max_prefill_chunk_tokens,
                max_decode_steps_before_prefill,
                config,
            } => Arc::new(Mutex::new(PagedAttentionScheduler::new(
```

位元寬對到哪種 `IsqType` 由裝置決定，Metal 與其他裝置在這裡分叉。

mistralrs-quant/src/isq_type.rs

```
    pub fn resolve(self, device: &Device) -> IsqType {
        match (self, device.is_metal()) {
            (Self::Two, true) => IsqType::AFQ2,
            (Self::Two, false) => IsqType::Q2K,
            (Self::Three, true) => IsqType::AFQ3,
            (Self::Three, false) => IsqType::Q3K,
            (Self::Four, true) => IsqType::AFQ4,
            (Self::Four, false) => IsqType::Q4K,
            (Self::Five, _) => IsqType::Q5K,
            (Self::Six, true) => IsqType::AFQ6,
```

## 適用情境

適合在一個 Rust 行程載入 Hugging Face 目錄或 GGUF，並在載入或執行中換成 `IsqType`。CLI 把 serve、quantize、tune 拆開。Metal 上 `IsqBits` 選 AFQ；CUDA decode 可以握著 lease 做下一步。兩種 scheduler 依 pipeline 是否帶 `KVCacheManager` 來配，不一致就在重載時失敗。

## 限制

`GGUFArchitecture` 只涵蓋該檔列出的文字架構。視覺與音訊綁定在其他模組；README 說完整清單由 loader registry 產生，這份列舉短於那份說明。`read_ordering` 缺檔會 `panic`。讀到的 scheduler method 只有 `Fixed`。ISQ 前面已經 `replace` 的層不會在後面失敗時自動還原。GGUF 拒絕內建 MTP，也拒絕 `hf_config_overrides`。`split_gguf_files` 只依分號切開，不檢查分片是否存在。
', 'https://github.com/EricLBuehler/mistral.rs', timestamptz '2026-12-15 12:55:00+00');

COMMIT;
