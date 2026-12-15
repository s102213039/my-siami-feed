BEGIN;

-- 第六輪：本機與自架推論工具原始碼導讀。程式來自 /tmp 的當日 clone。

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：llama.cpp 的 llama-server 怎麼分路由器與單模型', '沒給模型就進路由器。工具若綁在非迴環又沒有 API key，伺服器拒絕啟動。例外包裝把非法請求回 400。', '這次讀的是當日 clone 裡 `tools/server/server.cpp`。進入點函式叫 `llama_server`。給命令列的那一版會先 `common_init`，再啟動串流工作階段的垃圾回收，然後解析 `LLAMA_EXAMPLE_SERVER` 的參數，呼叫 `llama_backend_init` 與 `llama_numa_init`，最後交給 `server_run`。嵌在 `llama-cli` 裡的另一個多載則關掉自己的訊號處理，也不再解析模型，註解寫呼叫端已經處理好。

## 訊號與角色

非 Windows 的訊號處理器不能在訊號情境裡鎖互斥，所以它只叫醒 `server_signal_handlers`。`signal_waiter` 註解寫永不釋放，避免晚到的訊號用到已銷毀的等待器。第一次中斷走正常關閉。`is_terminating` 若已經設過，第二次中斷會立刻結束，註解寫這是開發體驗，伺服器夠穩之後可以拿掉。Windows 的主控台處理器在自己的執行緒，可以直接叫 `shutdown_handler`。

`server_run_opts` 描述這次怎麼跑。`install_signal_handlers` 在獨立的 llama-server 二進位是開的，嵌進 llama-cli 時關掉，因為那邊自己處理訊號。`resolve_model` 同樣只在獨立二進位下載或解析 `-hf` 與 docker 模型。

沒被路由器託管時，`server_role_detect` 看有沒有模型。路徑、網址、Hugging Face 倉庫、docker 倉庫四個都空，角色就是 `SERVER_ROLE_ROUTER`，否則是 `SERVER_ROLE_INSTANCE`。路由器模式的日誌寫：模型會在需要時自動載入。

## 參數先改再聽

`server_prepare_params` 拒絕在非路由器上使用 `--service-sock`，錯誤文字要求拿掉 `-m`、`-hf` 這類模型選項，改由服務來生成模型。嵌入模式若 `n_batch` 大於 `n_ubatch`，註解引用 issue 12836：嵌入必須在單一個 ubatch 裡處理完全部 token，否則會觸發斷言。程式會警告並把 `n_batch` 改成等於 `n_ubatch`。編碼器–解碼器模型在 `n_parallel` 不是 1 時被改回 1，註解說這是 mtmd 介面重構前的限制，槽不能平行。`n_parallel` 小於 0 當成自動，追蹤日誌寫它會用 4，並打開 `kv_unified`。

`--kv-unified-per-slot` 在使用者沒有用 `-c` 釘死上下文、也不是 `-c 0` 表示最大上下文時，把 KV 池設成平行數乘上每槽大小，並印出那道乘法。模型別名若是空的，就放入模型名稱，註解說這樣路由器與單模型的名字才一致。`--connect` 若不可用會直接失敗。只給 `--connect-code` 而沒有 `--connect` 時，警告說代碼被忽略並清掉，因為代碼只在隧道運行時有意義，`/props` 也是看它有沒有被設。

## 路由與例外

`server_register_routes` 是每種角色共用的 API。`/health` 與 `/v1/health` 的註解寫它們是公開端點，不檢查 API key。同一張表還掛了 `/metrics`、`/props`、`/models` 與 `/v1/models`、舊的 `/completion` 與 `/completions`、OpenAI 的 `/v1/completions`、`/v1/chat/completions`、控制用的 `/v1/chat/completions/control`、`/v1/responses`、語音轉寫與語音合成、WebSocket `/v1/realtime`、Anthropic 的 `/v1/messages`、infill、嵌入、rerank、`/v1/systemone`、tokenize、detokenize、套用模板，以及幾條計 token 的路徑。LoRA 熱切換在 `/lora-adapters`。槽的儲存與載入在 `/slots`。最後呼叫 `register_gcp_compat`。可恢復的串流另註冊 `/v1/stream`、`/v1/streams/lookup` 與刪除。註解寫實例綁本機工作階段工廠，路由器綁的是會找到擁有者子行程的代理。

`ex_wrapper` 保證處理函式不把例外丟出去。`std::invalid_argument` 與 `common_json_error` 記成非法請求。其他 `std::exception` 與未知例外記成伺服器錯誤，未知時訊息是 `unknown error`。回應狀態先設 500，再試著從 `format_error_response` 取出 `code`，預設仍是 500。格式化再失敗就回純文字 `Internal Server Error`。

## 工具不能裸露在網路上

功能關閉時回 403，JSON 的 type 是 `feature_disabled`，訊息是 `this feature is disabled`。CORS 來源是 `*` 而且沒有 API key 時，會印安全警告，並指向 pull 25655。`--no-chat-input-special` 不能和 `--no-jinja` 一起用。能用時也警告：這是實驗功能，不是安全功能，不要靠它防提示注入。

工具、MCP 或 MCP 代理一旦打開，主機若不是 unix socket、localhost、`::1`、`[::1]` 或以 `127.` 開頭，而且沒有 API key，也沒有 `--allow-unauthenticated-tools`，伺服器直接失敗。錯誤文字要求設定 `--api-key`、綁到 `127.0.0.1`，或只在信任的網路上加那個放行旗標。

路由器還會多註冊 `/models` 的建立、載入、卸載、SSE 與刪除。`--service-sock` 非空時會起一個服務插座。註解寫這個插座在 `/health` 之前就能回答，所以看到埠開著的客戶端已經可以用它。HTTP `start` 失敗會先清理再離開。清理順序是停串流工作階段回收、標記停止、卸下全部模型、關掉服務與 MCP，再 `llama_backend_free`。關閉處理器會先把 `stopping` 設真，註解說這是為了斷開 SSE 客戶端。

`server_setup_features` 在工具或 MCP 真的啟動之後才掛 `/tools`、`/tools/tasks` 與其事件、輸出、建立、刪除。啟動失敗會印 `MCP starting failed` 或 `tools setup failed` 並回傳假，呼叫端把這當成離開碼 1。沒開工具時，這六條路徑全部回 403。`--connect` 會把實驗性的點對點隧道 llama-connect 放進警告名單。`ui_mcp_proxy` 才註冊 `/cors-proxy` 的 GET 與 POST，註解寫這是實驗功能，只給 Llama Chat 的 MCP 用。允許私網位址時，警告文字多一句 local and private addresses allowed。沒開代理時，同一路徑回 403。最後若警告名單不是空的，合成一句 `security: ... enabled - do not expose to untrusted environments`。

Unix 與 macOS 的訊號執行緒在 `server_signal_handlers`。解構時先把 `stopping` 設真、叫醒等待器、再 join，註解要求這個物件活得比 `shutdown_handler` 用到的變數更久。聽埠成功後 `server_on_listening` 印出每個位址，若要求 `--connect` 就在埠已經綁定後才啟動 llama-connect，讓子行程的健康檢查打得到自己。`connect_proc` 的解構子負責停掉它。

單模型路徑在下載失敗時，若這個實例是被路由器管理的，仍會 `server_notify_download_result(role, false)`，註解寫即使還沒寫出檔案，路由器客戶端也必須看到結果，然後通知 `download_failed`，狀態改成未載入並帶 `exit_code` 1。狀態回呼在受管理時只轉給路由器。獨立實例則把 LOADING 映成載入中並帶進度，READY 映成已載入，SLEEPING 映成睡眠。`load_model` 失敗印 `exiting due to model loading error`。成功後才把 `is_ready` 設真，印 `model loaded`，並把模型資訊與記憶體拆成 JSON 通知。主執行緒接著阻塞在 `start_loop`，直到工作佇列終止。離開前若還有 llama context，會印記憶體拆解。被管理的實例另外開監視執行緒，並把記憶體放進 READY 通知，註解寫路由器靠這些報告追蹤裝置記憶體。

這篇沒有編譯，也沒有發請求。路由名稱以 `server_register_routes` 與功能設定裡的字串為準。更早的種子比較過說明書裡的 `llama serve`，這次只讀伺服器進入點怎麼選角色、怎麼載入，以及怎麼拒絕不安全的工具。

## 參考來源

- https://github.com/ggml-org/llama.cpp
- 本機 clone 的 `tools/server/server.cpp`
', 'https://github.com/ggml-org/llama.cpp', timestamptz '2026-12-15 18:20:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：Ollama 伺服器怎麼掛路由與排程器', 'Serve 在聽埠前先修剪 blob 並建立排程器。原生 /api/chat 與 OpenAI 相容路徑分開註冊。佇列滿了回 server busy。', '`main.go` 只有一行實質工作：用 cobra 執行 `cmd.NewCLI()`，錯誤交給 `cobra.CheckErr`。HTTP 服務本體在 `server/routes.go` 的 `Serve`。它把預設日誌改到標準錯誤，等級來自 `envconfig.LogLevel`，然後印出 `server config` 與環境值，並印 `Ollama cloud disabled:` 加上 `internalcloud.Status` 的布林。

## 聽埠之前先清磁碟

`Serve` 先找 blob 目錄。`llm.PruneSplitModelDirs` 用現在時間減去 `layerPruneGracePeriod` 當截止。`fixBlobs` 失敗會直接返回。`envconfig.NoPrune` 為假時才繼續清。清單若指出 manifest 損壞，只警告並跳過修剪，文字寫要重新 pull 或刪除才能清掉。清單正常才呼叫 `PruneLayers`，再對 `manifest.Path` 與 `manifest.V2Path` 兩棵目錄做 `PruneDirectory`。目錄不存在不當錯誤。

接著建立 `Server`，位址來自 listener。`newModelCaches` 用 `getLocalShowModelInfo`。`initRequestLogging` 失敗就返回。環境變數 `OLLAMA_EXPERIMENT=client2` 若仍被設上，只警告它已經不能用，請拿掉。然後 `GenerateRoutes`，把產生的 handler 掛到 `http.Handle("/", h)`。

排程器用獨立的 context。`InitScheduler` 之後賦給 `s.sched`，快取 `Start`。日誌印 `Listening on` 與 `version.Version`。`http.Server` 的 `Handler` 設成 nil，註解寫這樣才會用 `http.DefaultServeMux`，順便得到 `net/http/pprof`。同一段 TODO 說這是求快的做法，還沒決定要不要預設不暴露，或改綁別的埠。

收到 `SIGINT` 或 `SIGTERM` 時，關閉 HTTP 伺服器、取消排程 context、呼叫 `unloadAllRunners`，再取消外層 context。所以中斷不是只停聽埠，已載入的 runner 也會卸下。

## 排程器的佇列與鍵

`sched.go` 把每張 GPU 預設允許的模型數寫成 `defaultModelsPerGPU = 3`。註解說模型仍須放得進 VRAM，但在大 GPU 上載很多小模型會造成停頓。`ErrMaxQueue` 的文字是 `server busy, please try again.  maximum pending requests exceeded`。

`InitScheduler` 用 `envconfig.MaxQueue()` 當頻道容量。pending、finished、expired、unloaded 都是這個長度。`cachePruneCh` 容量是 1。`loaded` 是字串到 `runnerRef` 的 map。`newServerFn` 設成 `llm.NewLlamaServer`，GPU 與系統資訊分別是 `discover.GPUDevices` 與 `discover.GetSystemInfo`。`waitForRecovery` 是 5 秒。`loadFn` 指向自己的 `load`。

`schedulerModelKey` 決定 map 的鍵。有 `ModelPath` 時，若還有分片，用 NUL 把路徑接起來，註解說 NUL 不會出現在檔案路徑裡，所以能分開各片。沒有路徑的 safetensors 或影像模型用 manifest digest，避免不同子 manifest 撞鍵。再往下才是 `manifest:`、`digest:`、`name:`、`short:`。空模型回空字串。

## 路由分成原生與相容

`GenerateRoutes` 先建 Codex 桌面代理，失敗則整個路由表不成立。CORS 用 gin 的預設設定，但打開萬用字元與瀏覽器擴充功能。允許的標頭包含 Authorization、Content-Type，以及一串 OpenAI 相容客戶端會送的 `x-stainless-*` 與 `OpenAI-Beta`。允許的來源來自 `envconfig.AllowedOrigins()`。中介層是這份 CORS 加上 `allowedHostsMiddleware`。我讀到的中介層在方法是 OPTIONS 時回 204，其餘不允許的情況 `AbortWithStatus(403)`。

根路徑 GET 與 HEAD 回純文字 `Ollama is running`。`/api/version` 回 JSON，欄位 `version`。模型快取管理有 `/api/pull`、`/api/push`、`/api/tags`、`/api/show`、`/api/delete`。帳號相關有 `/api/me`、`/api/balance`、`/api/usage`、`/api/signout`。`DELETE /api/user/keys/:encodedKey` 仍指向 `SignoutHandler`，上面註解寫 deprecated。建立與 blob 在 `/api/create`、`/api/blobs/:digest`、`/api/copy`。實驗路徑有 web_search、web_fetch 與 model-recommendations。正在跑的模型是 `GET /api/ps`。推論是 `POST /api/generate` 與 `POST /api/chat`，都包了 `withInferenceRequestLogging`。嵌入是 `/api/embed` 與 `/api/embeddings`。

OpenAI 相容路徑另掛：`/v1/completions`、`/v1/embeddings`、`/v1/models`、`/v1/responses`、語音三條，以及 Anthropic 的 `/v1/messages`。這些推論路徑多包了 `cloudPassthroughMiddleware(cloudErrRemoteInferenceUnavailable)`。註解寫 Codex 用同一個 listener 服務原生與 Ollama 模型，代理按請求選上游，路徑前綴是 `proxy.CodexDesktopPathPrefix`。

`CopyHandler` 拒絕雲端來源。`Source` 解析後若是 `modelSourceCloud`，回 400，錯誤是 source 無效。本機不存在回 404，訊息帶 `model ... not found`。`ErrNoCompatibleManifest` 回 400。成功時狀態是警告文字，沒有警告就是 `success`。

`ModelRecommendationsExperimentalHandler` 預設用 `defaultModelRecommendations`，來源字串是 `default`。快取存在時改呼叫 `GetSWR`，來源改成 `cache`。`getRunner` 先把 `NumCtx` 抬到 `minimumRunnerContextLength`。已載入且 `needsReload` 為假時，直接 `useLoadedRunner`，不進佇列。否則對 `pendingReqCh` 做非阻塞送出。頻道滿了就走 default，把 `ErrMaxQueue` 送進 `errCh`。成功與錯誤頻道容量都是 1。

`Run` 立刻返回。它啟動 `mlxrunner.RunCacheCleanup`，並各開一條 goroutine 跑 `processPending` 與 `processCompleted`。日誌是 `starting llm scheduler`。`pruneCache` 的註解寫清理不可以拖住請求，也不可以排隊超過一次後續掃描。送不進容量為 1 的頻道就丟掉這次通知。

`processPending` 讀 `envconfig.MaxRunners()`。context 取消時印 `shutting down scheduler pending loop` 並返回。每一筆 pending 先把 `schedAttempts` 加一。請求自己的 context 已經有錯誤，就印取消或逾時並跳過。同一把模型鍵若已有 runner，但 `reloadReason` 不是空字串，就記錄要把它過期，日誌是 `reloading model`。沒有理由就沿用現有 runner。

還沒載入、而且 `maxRunners` 大於 0、已載入數量已經達到上限時，日誌 `max runners achieved, unloading one to make room`，再 `findRunnerToUnload`。還沒設上限時，`NumGPU` 為 0 代表不要 GPU，裝置清單是空的。否則重新呼叫 `getGpuFn`。自動上限是 `defaultModelsPerGPU` 乘上 GPU 數，至少乘 1，並用欄位名 `OLLAMA_MAX_LOADED_MODELS` 印出來。一台都沒載時走 `load`，參數 `false` 表示偏好最合適的配置。`load` 若要求重試就 continue。已有別的模型時，`load` 的最後一個參數是 `true`，回傳真代表放不下、需要驅逐。註解描述 OOM 重試：`load` 在生成後崩潰、其他模型還在，就全部趕出、等每一個卸載完成，再試一次。`oomRetryAttempted` 已經設過時，第二次崩潰走快速失敗。`load` 自己會設這個旗標。

要卸載的 runner 若在計算途中變成 nil，日誌 `runner to expire was nil, retrying`，因為平行的卸載可能剛好發生。否則把 `sessionDuration` 設成 0、停掉過期計時器。`refCount` 已經小於等於 0 才送進 `expiredCh`，否則等目前請求結束。`processCompleted` 同時處理完成的請求、過期計時器與卸載。完成信號若在模型已經卸下之後才到，記錯誤 `finished request signal received after model unloaded`。零持續時間的 runner 一閒置就過期。沒有 pending 時收到的卸載事件直接忽略，日誌是 `ignoring unload event with no pending requests`。

完成迴圈在 context 取消時印 `shutting down scheduler completed loop`。引用計數減到 0 以下或等於 0 時，持續時間小於等於 0 就立刻送進 `expiredCh`。大於 0 且還沒有計時器，就用 `time.AfterFunc` 等 `sessionDuration`，到期再送。已有計時器則 `Reset`，並把 `expiresAt` 設成現在加上那段時間。過期事件若 `refCount` 仍大於 0，睡眠 10 毫秒再送回 `expiredCh`，註解說現在還不能卸，但希望目前請求一結束就卸。`allowedHostsMiddleware` 在 listener 不是迴環時直接放行。是迴環時，Host 若解析成迴環、私網、未指定或本地 IP 就放行，否則看 `allowedHost`。我讀到的本機後綴包含 localhost、local、internal。不允許且不是 OPTIONS 就回 403。OPTIONS 回 204，不進後面的處理器。主機欄解析失敗時，整段 Host 會被拿去比對。

這篇沒有發請求，也沒有看雲端是否真的關閉，只確認 `Serve` 會把那個布林印出來。佇列上限的數字來自 `envconfig.MaxQueue`，這次沒有讀環境預設值，所以不寫一個魔法數字。`MaxRunners` 未設定時的自動值是每張 GPU 三個模型，GPU 數至少按 1 計算。更早的種子寫過 0.40.22 的分頁發版，這次讀的是伺服器怎麼在聽埠前建排程器，以及佇列滿了或放不下模型時怎麼卸載。

## 參考來源

- https://github.com/ollama/ollama
- 本機 clone 的 `main.go`、`server/routes.go` 與 `server/sched.go`
', 'https://github.com/ollama/ollama', timestamptz '2026-12-15 18:30:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：vLLM V1 排程器不再分預填與解碼階段', 'schedule 用已算 token 去追需求長度。搶佔只接受 RUNNING，並把請求插回等待佇列最前。政策只認 fcfs 與 priority。', '這次讀的是當日 clone 的 `vllm/v1/core/sched/scheduler.py`，以及政策字面值所在的 `vllm/config/scheduler.py`。檔頭授權是 Apache-2.0。`Scheduler` 實作 `SchedulerInterface`。建構子收下 `VllmConfig`、`KVCacheConfig`、結構化輸出管理器與區塊大小。`hash_block_size` 省略時就等於 `block_size`。

## 容量與政策

`max_num_running_reqs` 來自 `max_num_seqs`，註解寫這是模型執行器的槽數。`max_num_active_reqs` 另算准入：有 `max_num_active_seqs` 就用它，否則退回槽數。`max_num_scheduled_tokens` 有設定就用設定，否則退回 `max_num_batched_tokens`。Pooling 與擴散模型不會在預填後再接一個取樣 token，所以 `num_sampled_tokens_per_step` 是 0，其餘是 1。

政策字串做成 `SchedulingPolicy`。不認得就丟 `ValueError`，訊息是 `Unknown scheduling policy:` 加上那個字串。設定檔把 `SchedulerPolicy` 定義成字面值 `fcfs` 或 `priority`，沒有第三種。

請求表是 `req_id` 到 `Request`。等待佇列有三條，都用同一政策建立。註解寫手握 KV 區塊的等待請求一定比 `self.waiting` 先被排完，因為配置失敗不該擋住還握著區塊的人。非同步載入另有 `async_kv_waiting`，避免限流載入時卡住本機請求。被跳過或卡在阻塞狀態的放進 `deferred_waiting` 這個 set。正在跑的是 `running` 清單。

## KV 連接器與延後釋放

有 `kv_transfer_config` 時，編碼器–解碼器會直接斷言失敗，訊息寫目前不支援。排程器端的連接器用 `KVConnectorRole.SCHEDULER` 建立，註解說每個 worker 會有對應的 `WORKER` 角色。`kv_load_failure_policy` 等於 `recompute` 時，`recompute_kv_load_failures` 為真。重疊批次（非同步排程或管線平行，`max_concurrent_batches` 大於 1）而且連接器是 KV 消費者或有未排序的載入時，`defer_block_free` 為真。註解寫前一步可能還在寫剛釋放的區塊，載入若插進去會沒有順序。HiSparse 在頁被池子重用前仍會讀已釋放的頁，所以 `defer_async_loads` 還要求 `hisparse_host_num_blocks` 不是空的。`requires_kv_delivery` 來自連接器，註解說搶佔請求的在途輸出必須丟掉。GPU 區塊數必須不是空而且大於 0，否則斷言。

前綴快取由 `KVCacheManager` 建立，`enable_caching` 來自 `cache_config.enable_prefix_caching`。多模態若沒有 chunked prefill，一次預填要把該提示的多模態項目一起編碼，所以它們必須同時放進編碼器快取。這個上限會回報給前端，超出的請求由前端拒絕。編碼器–解碼器被註解說是為了方便而走多模態介面，而且最多一種模態。

## schedule 怎麼走

`schedule` 的註解寫排程器沒有解碼階段，也沒有預填階段。每個請求只有 `num_computed_tokens` 與 `num_tokens_with_spec`。後者是提示、已輸出與推測 token 的長度。每一步只是讓已算的 token 追上這個長度。註解說這足以涵蓋分塊預填、前綴快取、推測解碼，以及未來的 jump decoding。

`token_budget` 一開始是 `max_num_scheduled_tokens`。`_pause_state` 若是 `PAUSED_ALL`，預算改成 0，這一步不排任何請求。管線微批次若有上限，預算再被 `apply` 砍一刀。`long_prefill_token_threshold` 的註解寫它是為了不讓一條長預填餓死別人。若現場只有它一個請求，就沒有別人可餓，於是它可以用完整預算。迴圈先走 `running`。輸入預算已經不大於草稿槽就停。確定在途步驟已經到達 `max_tokens` 時不再多排一步，註解說不排部分草稿 token，否則會破壞一致的解碼最佳化。管線加非同步時，同一個請求的解碼之間要隔 `pp_size` 步。延後預填時，進行中的預填塊讓路，解碼仍可填滿這一步。

## 搶佔把請求插回隊首

`_preempt_request` 要求狀態是 `RUNNING`，否則斷言 `Only running requests can be preempted`。註解寫呼叫端要先把請求從 running 佇列拿掉。它釋放請求的區塊與編碼器快取，清掉推測 token，狀態改成 `PREEMPTED`，`num_computed_tokens` 歸零，`num_preemptions` 加一。然後 `waiting.prepend_request`，並把 id 放進 `reset_preempted_req_ids`。`drop_stale_output` 為真時丟掉在途輸出而不是送出。註解點名兩種用途：`reset_prefix_cache` 若同一步恢復會把 token 送亂；連接器還有未完成的 KV 交接時，搶佔把區塊釋放後那些 KV 已無效。非同步排程的預設是把在途輸出標成過期但仍送回，註解寫丟掉會擾動推測解碼的接受率，計數則在 `update_from_output` 裡修正。

`_update_after_schedule` 在排完之後才增加 `num_computed_tokens` 與 `num_in_flight_tokens`。註解列三點：這一步的輸出仍要用排程前的數量決定輸入；先加上去，下一步才能立刻再排同一個預填；推測 token 若稍後被拒，再在 `update_from_output` 把已算數量調回來。`defer_block_free` 時會記下 `last_sched_seq`，用來擋住延後的區塊釋放。

配置 KV 槽時若 `allocate_slots` 回傳空，而且連接器沒有待釋放的區塊，就搶佔。`PRIORITY` 選 `running` 裡 `(priority, arrival_time)` 最大的那一筆，註解寫這是最低優先。其他政策直接拿 `running` 的最後一筆。若這筆的區塊現在還不能釋放，迴圈停住，註解說延後釋放幫不了當下的配置。優先權政策還會嘗試把這一步已經排上的編碼器輸入回滾。回滾失敗就讓那次編碼繼續跑，因為同一步別的請求可能靠它的輸出。成功時從 `running` 刪掉，若它的位置在目前索引之前，索引減一。已經排進這一步的 token 預算、輸入預算與草稿槽都加回去。非優先權政策則是 `pop` 掉隊尾再呼叫 `_preempt_request`。兩種路徑都把 `drop_stale_output` 設成 `requires_kv_delivery`。

前綴重放只收集 `prefix_replay_tokens` 大於 0 的 KV 群組。這些群組的視窗必須一致，否則斷言 `Prefix replay windows should agree`。沒有這種群組時重放長度是 0。註解寫命中前綴之後要重算尾端 token，而且所有這類群組共用一個視窗，回捲才對得上每一組的配置。推測解碼若按批次大小給了不同的推測 token 數，會建 `dynamic_sd_lookup`。有自己的前向、而且 `num_lookahead_tokens` 大於 0 時，`can_skip_drafts` 為真。註解寫模型執行器在這一步沒有請求用得到草稿時會跳過起草，只有自帶前向的起草者才佔前瞻槽。

`num_gpu_blocks` 在建構時就要求已決定且大於 0。編碼器快取管理器若設定沒指定類別，編碼器–解碼器用 `EncoderDecoderCacheManager`，其餘用 `EncoderCacheManager`。文法編譯失敗放在 `grammar_compile_error_reqs`，註解寫稍後在 `update_from_output` 變成該請求自己的錯誤，而不是弄垮整個步驟。這篇沒有啟動引擎，也沒有量吞吐。更早的種子寫過 0.35 的發版與說明比較，這次只讀 V1 排程迴圈、槽配置失敗時選誰被搶佔，以及搶佔之後怎麼插回等待佇列。

## 參考來源

- https://github.com/vllm-project/vllm
- 本機 clone 的 `vllm/v1/core/sched/scheduler.py` 與 `vllm/config/scheduler.py`
', 'https://github.com/vllm-project/vllm', timestamptz '2026-12-15 18:40:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：SGLang 的 RadixCache 怎麼共用前綴', 'RadixKey 的 extra_key 把 LoRA 分成不同子樹。命中會切節點。鎖定的節點不進可驅逐集合，根節點的鎖從 1 開始。', '檔案是 `python/sglang/srt/mem_cache/radix_cache.py`。模組字串寫這是管理 KV cache 的基數樹。版權是 2023 到 2024 的 SGLang Team，授權 Apache 2.0。公開類別有 `RadixKey`、`TreeNode` 與 `RadixCache`。`RadixCache` 繼承 `BasePrefixCache`，並把 `supports_media_prefix` 設成真。

## 鍵怎麼命名空間

`RadixKey` 的 `token_ids` 在兩種模式都是原始整數。`extra_key` 的註解寫它命名這棵樹與儲存，KV 事件只看其中的 LoRA 名稱。`cache_salt` 是引擎命名空間，用於樹的比對、儲存與不透明區塊識別。`request_cache_salt` 是請求帶來的命名空間，只進事件中繼資料，不是比對或儲存的鍵。沒傳時它跟著 `cache_salt`。`is_bigram` 為真時，長度是原始長度減 1，而且至少是 0。註解寫 N 個 bigram 需要 N+1 個原始 token，切片共用邊界上的那個 token。`limit` 可選，用來假裝序列只到那個位置，避免 O(n) 的複製。`from_req` 在頁證明命名空間時改走 `cache_key_token_ids`，並把請求的 `extra_key`、`cache_salt`、使用者鹽與媒體前綴身份一起放進鍵。

`match` 的文件寫結果是與另一個鍵共享的邏輯前綴長度，再向下對齊 `page_size`。比對前 `_check_compatible`：`extra_key` 不同或 `cache_salt` 不同都丟 `ValueError`，訊息要求兩邊一致。bigram 模式不同也丟 `ValueError`。偏移超出範圍丟 `IndexError`。兩邊的 token 容器型別必須相同。有媒體邊界時，長度再被 `common_prefix` 縮短。註解描述發散點用指數搜尋：視窗倍增，每次做一次 C 層級的切片比較，再在最後那個視窗裡二分，長共享前綴不會在 Python 裡逐 token 迴圈。

## 節點與空樹

`TreeNode` 的孩子是 `defaultdict(TreeNode)`。`value` 空代表 `evicted`。`lock_ref` 從 0 起。`last_access_time` 與 `creation_time` 都是 `time.monotonic()`。`hit_count` 從 0 起。`hash_value` 存每一頁的雜湊。`event_hash_value` 的註解寫它是帶命名空間的雜湊，只給外部 KV 事件。`priority` 給會看優先權的驅逐。`__lt__` 只比最後存取時間，所以堆可以用這個順序。識別若沒給，就用類別計數器遞增。

`RadixCache` 在 `disable` 時，註解寫這棵樹什麼都不留，所以不回報 KV 事件、也不驅逐，驅逐政策的設定不會被建立或驗證。事件記錄器的 `enabled` 是「要求事件而且沒有停用」。有配置器時，邏輯頁大小來自配置器；上下文平行有填充時再乘上 `cp_size`。沒有配置器就用自己的 `page_size`，裝置是 CPU。停用時驅逐策略強制成 `lru`，而且不傳政策設定。否則用呼叫者的 `eviction_policy`（先轉小寫）與 `eviction_policy_config`。

`reset` 把根的優先權設成 `-sys.maxsize`，註解寫這樣任何真實優先權都會蓋過它。根的鍵是空的 `array("q")`，`value` 是空清單，`lock_ref` 是 1，雜湊是空清單。可驅逐與受保護大小歸零，葉子集合清空，並 `record_all_cleared`。空的比對結果讓最後節點都指向根，前綴長度 0。

## 命中、插入與驅逐

`match_prefix` 找最長的已快取前綴。文件寫邏輯命名空間同時由 token 序列與 `extra_key` 決定。前綴 token 相同但 `extra_key` 不同的項目刻意分開，不共用節點。用途寫了兩條：隔離不同 LoRA 或 adapter 的 KV；以及用不同的 `extra_key` 分開不該共享狀態的請求，例子是取樣鹽、快取版本或檢索增強的上下文。`page_size` 大於 1 時，長度先截成頁的倍數。空鍵或停用時回傳空結果，最後節點是根。比對若結束在一個已存片段的中間，會把節點切一次。文件寫這是為了露出精確邊界，之後的比對更有效，而且不複製資料。回傳的 `device_prefix_len` 是各段長度的和，可以是 0。`last_device_node` 與 `last_host_node` 目前是同一個節點。`touch_prefix` 走同一條輔助函式，用來更新存取時間，不回傳長度。

`insert` 在停用時回 `InsertResult(prefix_len=0)`。鍵會先視需要轉成 bigram，再對齊頁。有 value 就截到鍵的長度。value 是空時，註解寫這是除錯與測試的退路，用 token id 自己當成值。`evict` 停用時回空的 `EvictResult`。否則把可驅逐葉子放進堆積，優先權來自 `eviction_strategy.get_priority`。每次彈出一個葉子，用 `free_segment` 從位置 0 釋放，累加 `len(x.value)`，再 `_delete_leaf`。註解寫樹上的值是 KV 列的頁對齊複本。父節點若已經沒有孩子且 `lock_ref` 是 0，就用新的優先權推進堆積。每次刪除都 `record_remove`。回傳的是實際驅逐的 token 數，迴圈在達到要求或堆空時停。

`inc_lock_ref` 從節點走到根，但不含根。鎖從 0 變成 1 時，那段長度從 `evictable_size_` 挪到 `protected_size_`。`dec_lock_ref` 在鎖從 1 變成 0 時搬回去。父節點若是空，斷言這必須是根，否則訊息是 `This request holds the node from another tree`。`supports_prefix_sharing` 在沒有停用時為真。`protected_size` 的註解寫它是被鎖住的快取大小。`create_simulated` 的文件寫可以不帶記憶體池，用來模擬。

`_split_node` 在共享前綴的中間切開。新節點繼承孩子的優先權，註解寫它代表共享前綴，也複製 `hit_count` 與 `lock_ref`。新節點的鍵與值是原節點的前段，值用 `clone`。孩子改指新節點，自己留下後段，同樣 `clone`。已算好的 `hash_value` 與 `event_hash_value` 用 `split_node_hash_value` 跟著頁大小切開。還沒算的就保持空。

`_insert_helper` 把 `None` 優先權改成 0。沿路把 `last_access_time` 更新成同一次 `time.monotonic()`，優先權取較大值，註解寫較高的優先權要傳下去。鍵走完就返回。孩子存在時用 `match` 算這一段的頁對齊前綴。前綴比節點短就切開，再把較高優先權寫上新節點。已經插入過的長度不重複加命中。註解寫那些節點當時已經數過。鍵還有剩就建新葉子，值再 `clone` 一次，可驅逐大小加上新鍵長度，並 `record_store`。註解寫雜湊等到發事件時才算。

`_insert_cache` 從請求的 token 池取出 KV 索引，用 `RadixKey.from_req` 組鍵，再對齊頁。有 `key_limit` 就再切。註解寫基數快取會在記憶體池裡拿一個引用。這篇沒有打開池的配置器本體，所以不描述區塊怎麼對齊到實體頁，只保留樹上先 `page_aligned` 再寫入的順序。停用的樹 `supports_prefix_sharing` 為假，`match_prefix` 與 `insert` 都不會改樹。根的 `lock_ref` 從 1 開始，增減鎖的迴圈都在根停住，所以根不會被算進可驅逐大小。葉子變成可驅逐，要等鎖回到 0 而且沒有孩子。父節點被推進驅逐堆的條件也是這兩個。

這篇沒有跑伺服器，也沒有量快取命中率。更早的種子比較過安裝說明，這次只讀鍵的命名空間、節點切開、插入時優先權取較大值，以及葉子怎麼被驅逐。

## 參考來源

- https://github.com/sgl-project/sglang
- 本機 clone 的 `python/sglang/srt/mem_cache/radix_cache.py`
', 'https://github.com/sgl-project/sglang', timestamptz '2026-12-15 18:50:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：MLX-LM 的 HTTP 伺服器用標準庫聽埠', 'mlx_lm.server 用 ThreadingHTTPServer。預設只綁 127.0.0.1 的 8080。POST 只認三條補全路徑，缺 Content-Length 回 411。', '檔案是當日 clone 的 `mlx_lm/server.py`，版權行是 2023 Apple Inc.。它不靠第三方 HTTP 框架，匯入的是 `http.server` 的 `BaseHTTPRequestHandler` 與 `ThreadingHTTPServer`。模型載入走同套件的 `load` 與 `sharded_load`，產生走 `stream_generate` 與 `BatchGenerator`。

## 指紋、工具呼叫與對話

`get_system_fingerprint` 把套件版本、`mx.__version__`、`platform.platform()` 與 `mx.device_info()["architecture"]` 用連字號接成一條字串。`ToolCallFormatter` 逐段解析工具文字。解析器丟任何例外都只記警告，文字寫工具呼叫可能在生成中途被截斷，然後 `continue`，這段不會進結果。成功時 `arguments` 用 `json.dumps`，`ensure_ascii` 是假。沒有 id 就用 `uuid4`。串流時每個呼叫帶遞增的 `index`。

`convert_chat` 在沒有自訂對照時使用內建句子。系統提示是一段英文，規定助理遵守規則。`system` 前綴是 `ASSISTANT''s RULE: `，`user` 是 `USER: `，`assistant` 是 `ASSISTANT: `，`stop` 是換行。未知角色的前綴是空字串。最後再補上助理前綴並 `rstrip`。`_image_url` 只認 `image_url`、`input_image`、`image` 三種 type。`_inline_image_urls` 的文件寫把 http 或 https 的圖片網址換成 data URL，讓所有 rank 讀到同一批位元組。

## 三條 POST 與健康檢查

`APIHandler` 在建構時記下 `int(time.time())`，指紋省略時呼叫 `get_system_fingerprint`。CORS 看命令列的 `allowed_origins`。清單裡有 `*` 就回 `Access-Control-Allow-Origin: *`。否則只有請求的 `Origin` 正好在清單裡才回那個來源，並加 `Vary: Origin`。方法與標頭都是 `*`。`OPTIONS` 用補全標頭回 204。串流回應的類型是 `text/event-stream`，並加 `Cache-Control: no-cache`。

`do_POST` 的表只有三條：`/v1/completions` 走文字補全，`/v1/chat/completions` 與 `/chat/completions` 走對話。其他路徑回 404，本文是 `Not Found`。沒有 `Content-Length` 回 411，JSON 錯誤是 `Content-Length header is required`。長度不是整數回 400，錯誤是 `Invalid Content-Length header`。JSON 解析失敗也會回錯誤，這段在 `json.JSONDecodeError` 的分支。文字補全要求本文有 `prompt`，否則斷言 `Request did not contain a prompt`。物件類型是 `text_completion`，識別是 `cmpl-` 加上 uuid。

`do_GET` 只對以 `/v1/models` 開頭的路徑列模型，`/health` 看 `response_generator.is_healthy`。健康回 200 與 `{"status":"ok"}`，否則 503 與 `unavailable`。其餘 GET 回 404。列模型時 `probably_mlx_lm` 要求倉庫類型是 model、有 `main` 這個 ref，而且三個檔都在：`config.json`、`model.safetensors.index.json`、`tokenizer_config.json`。路徑超過三段時，後面拼回 repo id 當過濾。`scan_cache_dir` 若丟 `CacheNotFound`，清單是空的。註解寫只服務本機路徑的機器可能根本沒有 Hugging Face 快取，那是沒有快取模型，不是請求失敗。若命令列有 `--model` 且路徑存在，再追加一筆，id 是 `resolve` 後的路徑。註解寫狀態碼現在等本文準備好才送。以前先送 200，掃描失敗時客戶端會拿到 200 卻沒有本文。

## 只有 rank 0 聽埠

`_run_http_server` 預設的伺服器類別是 `ThreadingHTTPServer`，處理器是 `APIHandler`。呼叫端若 `group.rank()` 是 0 才跑 HTTP，其他 rank 只 `join` 產生器。`main` 的說明是 `MLX Http Server.`。`--model` 是權重、分詞器與設定的路徑。`--adapter-path` 可選。`--host` 預設 `127.0.0.1`，`--port` 預設 8080。`--allowed-origins` 用逗號切開，預設是 `*`。`--draft-model` 給推測解碼，`--num-draft-tokens` 預設 3。`--trust-remote-code` 只寫它會信任分詞器的遠端程式碼。日誌等級預設 INFO，可選 DEBUG、WARNING、ERROR、CRITICAL。`--temp` 預設 0.0，`--top-p` 預設 1.0，`--top-k` 預設 0，說明寫 0 表示關掉 top-k。

本文解析成功後，若不是字典，回 400，錯誤是 `Request should be a JSON dictionary`。JSON 解碼失敗也是 400，錯誤前綴是 `Invalid JSON in request body:`。DEBUG 才會把整份本文寫進日誌。`stream` 預設假。模型名省略時用字串 `default_model`，草稿模型欄位同樣預設這個名字。`num_draft_tokens` 沒寫就用命令列，命令列預設是 3。`max_completion_tokens` 優先於 `max_tokens`，兩者都沒有再用命令列的 `max_tokens`。溫度、top-p、top-k、min-p 都先看本文，再退回命令列。重複、出現、頻率懲罰的預設是 0.0，對應的上下文視窗預設 20。`xtc_probability` 預設 0.0。

`ModelProvider` 的文件寫模型按需載入，並在整個行程裡留著。`mx.distributed.init()` 的 size 大於 1 且開了 pipeline 時，群組是管線群組。size 大於 1 且沒開 pipeline 時，群組是張量群組。對照表把字串 `default_model` 映到命令列的 `--model`、`--adapter-path` 與 `--draft-model`。分散式而且又給了 adapter 或草稿模型時，`_load` 丟 `ValueError`，訊息是分散式模式不支援帶 adapter 或草稿模型載入。換模型前先 `reset`、`gc.collect`、`mx.clear_cache`。註解寫丟掉參考只把權重還給 MLX 的緩衝池，不是還給作業系統，所以要清那個池，否則下一個不同的模型會把之前每個模型都留著。

非分散式的產生迴圈用牆鐘和預算比較，超時就 `StopIteration`。分散式則每隔 `_sync_frequency` 次用 `all_sum` 把各 rank 的迴圈時間加總，再除以 rank 數與同步頻率，用預算除以平均時間去調整下一次迭代次數，至少是 1。這段是讓各 rank 在同一段預算裡做接近的工作量，不是 HTTP 的逾時標頭。

這篇沒有載入模型，也沒有發請求。更早的種子寫的是 MLX 陣列框架 0.32.5 的發版，不是這個 HTTP 伺服器。預設綁的是迴環位址。若把 `--host` 改成對外，允許來源的預設仍是 `*`，CORS 會回星號。換模型會清 MLX 快取，但不會因此變成多行程安全。只有 rank 0 聽埠，其他 rank 不接受連線。工具呼叫解析失敗只丟那一段，前後的文字仍會繼續。缺少 Content-Length 與 JSON 不是物件是兩種不同的 4xx，客戶端不要混成同一種錯誤。`_apply_stop_words` 在還沒有結束原因時把文字餵進 reader，已有結束原因則呼叫 `finish`。reader 報告停了，結束原因改成 `stop`，並只回傳停詞之前的那段。這是補全串流的切段，不是 HTTP 連線的關閉。`_image_parts` 只走訊息裡型別是清單的 content，再留下有圖片網址的部分。字串 content 不會被當成圖片。系統指紋含 GPU 架構，所以同一份權重在不同機器上指紋不同。`ThreadingHTTPServer` 讓每個連線一個執行緒，但模型本體仍是行程裡那一個 `ModelProvider`。文件寫它跨整個行程留著，並沒有寫每個執行緒一份權重。分散式時 adapter 與草稿模型會在載入前就失敗，錯誤是 ValueError，不是 404。命令列沒給模型時，`default_model` 對到的路徑是空的，請求若也不改模型名，就會走到這張對照表的空值。這篇沒有把那個空值實際載入，所以不描述會出現哪一句檔案找不到。推測解碼的草稿數若請求沒寫，就用命令列的 3。top-k 的 0 在說明裡是關閉，不是只留第零名。日誌預設 INFO，本文要到 DEBUG 才印。健康檢查看的是產生器的旗標，不是重新載入模型。503 的狀態字串是 unavailable，200 是 ok。列模型時本機路徑會追加在快取清單後面，識別是解析後的絕對路徑。

## 參考來源

- https://github.com/ml-explore/mlx-lm
- 本機 clone 的 `mlx_lm/server.py`
', 'https://github.com/ml-explore/mlx-lm', timestamptz '2026-12-15 19:00:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：TGI 路由器把產生與健康檢查分成兩張表', 'router/src/server.rs 用 axum。API key 只包住產生路徑。健康檢查在另一張表，不健康回 503 與 unhealthy。', '倉庫 README 最上面是警告：text-generation-inference 進入維護模式，之後接受小錯誤修補、文件與輕量維護，並建議改用 vLLM、SGLang，以及可互通的本地引擎如 llama.cpp 或 MLX。正文仍寫它是 Rust、Python 與 gRPC 的文字生成伺服器，曾用於 Hugging Face 的聊天與推論端點。這篇不重寫那份功能清單，改讀 `router/src/server.rs` 怎麼掛路由。

## 健康與產生的狀態碼

`health` 呼叫 `infer.health().await`。真就回成功。假就回 503，JSON 的 `error` 是 `unhealthy`，`error_type` 是 `healthcheck`。OpenAPI 註解把 200 寫成一切正常，503 寫成推論服務掛了。`/generate` 的註解另列 424 生成錯誤、429 模型過載、422 驗證錯誤、500 生成不完整。對應的 `error_type` 依序是 generation、overloaded、validation、incomplete_generation。

`run` 收下後端、同時請求上限、best-of 上限、停止序列上限、top-n token 上限、輸入與總 token 上限、驗證工作執行緒數、可選的 API key、分詞器名稱與修訂、是否信任遠端程式碼、主機與埠、CORS 來源、ngrok 旗標、文法開關、客戶端批次上限、用量統計等級、本文大小上限、圖片抓取上限與 Prometheus 埠。CORS 把每個來源 `parse` 成標頭值再放進 `AllowOrigin::list`。解析用 `unwrap`，格式不對會在這裡失敗。

權杖先讀 `HF_TOKEN`，沒有再讀 `HUGGING_FACE_HUB_TOKEN`。`ApiBuilder` 關掉進度條。有權杖就 `with_token`。`HUGGINGFACE_HUB_CACHE` 存在就改快取目錄。`HF_HUB_USER_AGENT_ORIGIN` 存在就設使用者代理的 origin。分詞器路徑若帶了修訂，或本機路徑不存在、或不是目錄，就走 Hub API。

## 兩張路由表

`base_routes` 掛的是會產生或相容轉換的路徑：`POST /` 是 `compat_generate`，`/generate` 與 `/generate_stream`，`/v1/chat/completions` 與 `/v1/completions`，`/vertex`，`/invocations`（SageMaker），以及 `/tokenize`。有 API key 時，程式把字串接成 `Bearer ` 加上金鑰，再 `leak` 成 `''static`，註解寫這是為了讓閉包能當 `FnMut`。中介層讀 `AUTHORIZATION`。沒有標頭，或轉成字串失敗，或和金鑰的小寫比較不相等，回 `UNAUTHORIZED`。相等才 `next.run`。這層只套在 `base_routes`。

`info_routes` 是另一張表，之後才 `merge`。`GET /`、`/health`、`/ping` 都是 `health`。另外有 `/chat_tokenize`、`/info`、`/metrics`、`/v1/models`。因為 API key 中介層沒有套到這張表，這些路徑不走上面的 Bearer 檢查。Swagger 掛在 `/docs`，OpenAPI JSON 在 `/api-doc/openapi.json`。

`COMPUTE_TYPE` 環境變數省略時用 `gpu+optimized`。編譯帶 `google` 功能時，日誌寫會尊重 `AIP_PREDICT_ROUTE` 與 `AIP_HEALTH_ROUTE`。兩者若設了，分別再掛 vertex 相容與 health。埠在這個功能下先看 `AIP_HTTP_PORT`，解析失敗或沒設就用傳入的埠。kserve 功能另有 `/v2/health/ready`、`/v2/health/live` 與 `/v2`。

## 綁定、本文上限與 ngrok

層加在路由之後：推論、計算類型、Prometheus、OpenTelemetry、`DefaultBodyLimit::max(payload_limit)`、追蹤中介層，最後是 CORS。主機字串若解析不成 IP，警告 `Invalid hostname, defaulting to 0.0.0.0`，然後綁 `0.0.0.0` 與該埠。綁定失敗記錯誤並回 `WebServerError::Axum`。

`ngrok` 為真時，若編譯有該功能，函式直接 `panic`，訊息寫 ngrok 功能在 axum 0.7 與 hyper 1 上不能用，並指向 ngrok-rust 的 pull 137。沒編譯該功能則 panic：`text-generation-router` 在沒有 `ngrok` 功能下編譯。兩條都是啟動時中止，不是回 HTTP 錯誤。

沒有傳入 CORS 來源時，`allow_origin.unwrap_or(AllowOrigin::any())` 變成允許任何來源。有傳入才是那份清單。CORS 層只允許 GET 與 POST，標頭只放 `CONTENT_TYPE`。`Info` 帶回模型 id、sha、pipeline tag，以及同時請求、best-of、停止序列、輸入與總 token、驗證工作執行緒、客戶端批次這些上限。`router` 欄位是編譯期的 `CARGO_PKG_NAME`。註解裡有幾項被留空，包括 dtype、裝置類型、等待比例與批次上限，這份函式沒有把它們填進 `Info`。

指標名稱在啟動時用 `describe_histogram!` 登記。我讀到的包括 `tgi_request_duration`（處理請求的總時間）、`tgi_batch_decode_duration`（註解寫每個方法的解碼時間，方法是 prefill 或 decode）、`tgi_request_input_length` 與 `tgi_batch_next_size`。單位是秒或次數。這些是描述，不是我量到的數字。

驗證器在分詞器與設定就緒後建立，參數包含 best-of、停止序列、top-n、輸入與總 token、是否關掉文法，以及圖片抓取大小。圖片與本文的位元組上限是兩個參數，本文走 `DefaultBodyLimit`，圖片走驗證器。不要把其中一個數字說成兩個都適用。這次沒有讀預設數字從哪裡傳進 `run`，所以不寫 2MB 或任何具體位元組。

API key 比較前先轉小寫，所以大小寫不同仍算同一把鑰匙。比對的是整段 `Bearer ` 加上鑰匙，不是只比鑰匙本體。標頭缺失與內容不符都是 401，沒有分開的錯誤本文。`info_routes` 上的 `/metrics` 與 `/health` 不在這層裡。若你把路由器暴露到網路，健康檢查與指標可以不帶鑰匙，產生路徑則要帶。Swagger 的 `/docs` 也在 merge 進來的另一張表，同樣不在那層 Bearer 中介層上。

這篇沒有啟動容器，也沒有打 `/generate_stream`。更早的種子已經比較過維護模式與 Docker 例子。這裡確認的是路由器把產生路徑和健康檢查拆開、主機字串不合法時改綁所有介面，以及沒給 CORS 清單時允許任何來源。ngrok 兩種編譯結果都會 panic，不能當成可選的對外通道。維護模式的警告仍在 README 第一段，新部署不該忽略它。`encoding_to_tokens` 在偏移長度與 id 長度一致時，用位元組切片取出每個 token 的文字，再從有損 UTF-8 做成字串，並保留 start 與 stop。兩者長度不同時，文字是空字串，起點與終點都是 0。分詞結果與原文對不齊時，呼叫端仍拿得到 id，但拿不到對應片段。驗證用的分詞器註解寫只用來檢查本文，不一定是產生時那一份的全部行為。`use_api` 為真才向 Hub 要檔案。本機目錄已存在且沒有指定修訂時，不走這條。權杖只在走 Hub 時放進 builder。快取目錄與使用者代理的 origin 也是環境變數有值才改。沒設不代表匿名請求一定成功，那取決於 Hub 對該模型的權限，這篇沒有登入測試。`Info` 裡被註解掉的欄位不要從別的版本補回來。我讀到的建構式沒有填 dtype 與裝置。Prometheus 的描述字串是給指標系統的說明，`/metrics` 是否在 info 表上不帶鑰匙，和這些描述是否含有請求內容是兩件事。描述本身沒有請求本文。主機解析失敗時的 0.0.0.0 是所有 IPv4 介面。程式沒有改寫成迴環。要只聽本機，主機字串必須本身就是合法的迴環位址。埠在非 google 功能下就是傳入值，不會改寫成別的埠。

## 參考來源

- https://github.com/huggingface/text-generation-inference
- 本機 clone 的 `README.md` 與 `router/src/server.rs`
', 'https://github.com/huggingface/text-generation-inference', timestamptz '2026-12-15 19:10:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：LiteLLM proxy 在啟動時拒絕空的主鑰匙', 'proxy_server.py 的 FastAPI 在生命週期裡檢查 LITELLM_MASTER_KEY。沒設、空白或公開已知的雜湊會拒絕啟動，除非打開危險覆寫。', '這次讀的是當日淺層 clone 裡的 `litellm/proxy/proxy_server.py` 與 `litellm/proxy/auth/master_key_boot_check.py`。稀疏檢出只帶了 `litellm/proxy`。`app` 是 FastAPI。建構時 `docs_url` 與 `redoc_url` 都是空，註解寫 FastAPI 會在建構當下註冊 Swagger，必須先空著，Scalar 才能佔住文件網址。`openapi_url` 來自 `get_openapi_url()`。`lifespan` 是 `proxy_startup_event`。`strict_content_type` 是假。OpenTelemetry 的註解寫 `instrument_fastapi_app` 必須在應用建立時呼叫，生命週期一跑，中介層就凍結，之後再加會丟不能在啟動後加中介層。閘門 `LITELLM_OTEL_V2` 關掉或套件不在時，那個呼叫是空操作。

## 生命週期先看鑰匙

`proxy_startup_event` 包在 `GracefulShutdownManager.capture_sigterm()` 裡，再用 `AsyncExitStack` 跑 `_proxy_lifespan`。提示快取警報預設關。文件寫只有 `general_settings.prompt_cache_alerts` 是真、有資料庫、而且有共享鹽時才開。鹽來自 `get_salt_key`。沒有鹽就返回。生命週期結束時把回呼從清單拿掉。

`PROMETHEUS_MULTIPROC_DIR` 有值就 `mark_dead_workers`。`LITELLM_WORKER_STARTUP_HOOKS` 用逗號切開。每一段必須含冒號，格式是模組路徑加函式名，否則 `ValueError`。函式不可呼叫就 `TypeError`。掛鉤失敗會記錄並把例外再丟出去，啟動不會繼續。`premium_user` 若是假，改問 `_license_check.is_premium()`。

主鑰匙先用 `get_secret_str("LITELLM_MASTER_KEY")`。設定檔路徑是 `CONFIG_FILE_PATH`。檔案存在且是 YAML 才 `load_config`，這次呼叫把 `attach_coordination_redis` 設成假。另一條載入在 `ProxyConfig` 裡：`general_settings` 的 `master_key` 優先，否則 `get_secret("LITELLM_MASTER_KEY", None)`。值若以 `os.environ/` 開頭，再經秘密管理器解析。是非空字串就 `hash_token` 存進 `litellm_master_key_hash`。否則記一條 critical：主鑰匙沒設，所有請求會被當成 `INTERNAL_USER`，沒有管理員權限，正式環境要設 `LITELLM_MASTER_KEY`。資料庫網址同樣可以是 `os.environ/` 前綴。

## 三種不安全與覆寫

`master_key_boot_verdict` 用 `_unsafe_reason`。鑰匙是 `None` 就是 `NOT_SET`。去掉空白後是空字串就是 `EMPTY`。`sha256` 的十六進位若在 `PUBLICLY_KNOWN_MASTER_KEY_SHA256_DIGESTS` 裡就是 `PUBLICLY_KNOWN`。這個集合我讀到一筆摘要。其餘回傳空，判定是 `SafeMasterKey`，`enforce` 直接返回。

不安全時，若環境覆寫開著，或 `general_settings.dangerously_permit_weak_or_unset_master_key` 是真，判定是 `UnsafeMasterKeyAllowed`。警告寫這個設定開著，所以代理帶著不安全狀態啟動，絕不要在本機開發以外這樣跑。對應句子：沒有鑰匙會接受每一個不帶認證的請求、空鑰匙、或公開已知的鑰匙。沒有覆寫就是 `UnsafeMasterKeyRefused`。`enforce` 先把拒絕文字交給 announce，再丟 `UnsafeMasterKeyError`。例外訊息是 `LiteLLM proxy refused to start:` 加上標題，並寫修復方式會在伺服器離開時印一次。

標題三句：沒設鑰匙所以每個請求都會在沒有認證下被接受、鑰匙是空的、鑰匙是公開已知的預設。來源若是設定檔，空白或指向沒設的環境變數時，句子寫 `general_settings.master_key` 是空白或指向未設定的變數。否則寫鑰匙來自該檔的 `general_settings.master_key`。修復步驟包含產生 `sk-$(openssl rand -hex 32)` 並寫進 `.env`，或在 docker、Kubernetes、pip 安裝時改傳環境變數。已匯出的環境變數贏過 `.env`，所以不要只在 `.env` 再追加一行。資料庫已設定、有舊鑰匙、而且沒有 `LITELLM_SALT_KEY` 時，判定帶遷移物件。計數為 0 就拿掉遷移。重新啟動會用新鑰匙重加密，然後日誌說 `LITELLM_MIGRATE_FROM_MASTER_KEY` 可以移除。覆寫提示寫本機開發才設 `LITELLM_DANGEROUSLY_PERMIT_WEAK_OR_UNSET_MASTER_KEY=true`。`announce_on_stderr_at_exit` 的文件寫一般日誌會把像鑰匙的命令遮掉，生命週期的 traceback 也會把它埋住，所以改在離開時寫標準錯誤。

環境來源且沒設鑰匙時，句子是設定檔與 `LITELLM_MASTER_KEY` 都沒有。其他環境來源則寫鑰匙來自那個環境變數。設定檔來源的修復步驟要求檔案改成從環境讀：`general_settings` 底下 `master_key: os.environ/LITELLM_MASTER_KEY`。環境來源沒有這一步。步驟會編號。有遷移時，編號前面再加一段遷移說明。`with_stored_secrets_counted` 只在拒絕且已有遷移物件時去數資料庫裡用舊鑰匙加密的筆數。數到 0 就把遷移拿掉，避免對空資料庫還印重加密步驟。

`ProxyConfig` 那段在主鑰匙之前還看兩個旗標。`use_google_kms` 為真就用 Google KMS 初始化秘密管理器。`use_azure_key_vault` 不是假就用 Azure Key Vault。註解把 Azure 這條標成舊做法。我沒有讀這兩個初始化函式的本體，所以不描述金鑰怎麼被取出，只確認旗標會把管理器接上，然後主鑰匙才解析 `os.environ/` 前綴。`user_api_key_cache_ttl` 有設時，記憶體與從認證快取拆出去的快取都會套同一個秒數，Redis 那層也用同一個 TTL。`user_api_key_cache_max_size` 在設定裡才會調整認證快取大小。這兩個都不是主鑰匙本身。

工作啟動掛鉤的失敗會中止啟動，和主鑰匙拒絕是兩條路。掛鉤錯在匯入或執行，主鑰匙錯在判定之後的 `UnsafeMasterKeyError`。資料庫網址的 `os.environ/` 只是解析，解析失敗會怎樣這篇沒有往下讀。`load_config` 那次把協調用的 Redis 附件關掉，不代表整個代理沒有 Redis。提示快取警報若開了，仍會讀共享 Redis。鹽沒有就根本不註冊那個警報。

FastAPI 的文件網址被刻意留空，是為了讓別的 UI 佔住路徑，不是沒有文件。OpenTelemetry 必須在凍結前裝上。閘門關閉時那個呼叫不做任何事，不會因為沒裝套件而讓代理起不來。這篇沒有執行 `openssl`，也沒有把範例鑰匙寫進環境。摘要集合裡的那一筆十六進位是程式用來辨認公開預設值的雜湊，不是這篇建議你設定的鑰匙。正式環境要自己產生，並把覆寫留在本機。critical 日誌那句把沒設鑰匙描述成請求會變成 `INTERNAL_USER`。啟動判定則是直接拒絕，除非覆寫開著。兩段都在這次讀的檔裡。部署時以會丟例外的判定為準，不要只看日誌還在不在。

這篇沒有啟動代理，也沒有連資料庫。更早的種子只在別的工具的發版裡點到 LiteLLM 的設定 schema。這裡讀的是代理自己的啟動拒絕。覆寫旗標的名字裡就有 dangerously，警告也寫不要拿到本機開發以外。設定檔若仍寫死一把鑰匙，修復步驟要改成 `os.environ/` 那種引用，而不是把新鑰匙再提交進倉庫。空字串與沒設是兩種拒絕原因，請分開看。

## 參考來源

- https://github.com/BerriAI/litellm
- 本機 clone 的 `litellm/proxy/proxy_server.py` 與 `litellm/proxy/auth/master_key_boot_check.py`
', 'https://github.com/BerriAI/litellm', timestamptz '2026-12-15 19:20:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：llamafile 用一個檔案帶走 llama.cpp', '0.10 改用新的建置以便跟上 llama.cpp。專案授權是 Apache 2.0，對 llama.cpp 的修改維持 MIT。Windows 上超過 4GB 的執行檔不能跑。', '根目錄 README 寫 llamafile 用單一檔案散發並執行大型語言模型。它是 Mozilla Builders 的專案，後來由 Mozilla.ai 改版。做法是把 llama.cpp 與 Cosmopolitan Libc 收成一個不用安裝的執行檔，在多數作業系統與 CPU 架構上本機跑。同一套包裝還有 whisperfile，建在 whisper.cpp 上，做語音轉文字與翻譯。徽章寫基於 llama.cpp 的提交 `7f5ee54`，以及 whisper.cpp 的 `2eeeba5`。授權徽章是 Apache 2.0。

## 0.10 與舊版分開

`v0.10.*` 一節寫從 0.10.0 起換了建置系統，為了更容易對齊最新的 llama.cpp，因此支援較新的模型與功能，也可能少了你習慣的舊功能。細節指向 `README_0.10.0.md`。想要舊體驗就去 releases。預編的 llamafile 會標它包的是哪一版伺服器。Windows 要先把檔名加上 `.exe`。註記寫只有小於 4GB 的執行檔能在 Windows 跑，超過的要另下載 llamafile 二進位，再配外部的 GGUF。

授權段寫專案本身是 Apache 2.0，對 llama.cpp 與 whisper.cpp 的修改則用 MIT，以便和上游相容、將來送得回去。這兩句不要合成一個授權。`llama.cpp.patches/llamafile-files/README.llamafile` 另寫一份更早的來源說明：llama.cpp 授權 MIT，origin 提交是 `8b3befc0e2ed8fb18b903735831496b8b0c80949`，日期 2024-08-16。根 README 的徽章與 0.10 文件寫的是 `7f5ee54`。兩份檔案說的提交不同，這篇不把它們說成同一個版本。那份修改清單包括：拿掉 `MAP_POPULATE`，因為它會讓 mmap 一個小模型擋住 100 毫秒；用 `llamafile_open()`；把 main、server 與 llava-cli 收成一支 llamafile 程式；用 tinyBLAS 讓 cuBLAS 與 hipBLAS 變成可選；支援 Cosmo 的 `/zip/.args`；用 `pledge()` 做 SECCOMP；`GGML_ASSERT` 失敗時 `exit` 而不是 `abort`；在送進 K 量化前夾住 bf16 與 f32；伺服器避開連接埠 8080 的 `bind` 衝突。

## 補丁在對齊呼叫慣例

`llama.cpp.patches/README.md` 寫這些補丁讓 llama.cpp 配 Cosmopolitan，變成不用安裝、可在 Windows、macOS、Linux 與 BSD 跑的單一檔案。`apply-patches.sh` 把補丁打上子模組。還原是在 llama.cpp 目錄 `git reset --hard` 與 `git clean -fdx`。

`GGML_CALL` 這一節解釋為什麼要標呼叫慣例。GPU 後端用原生編譯器做成共享程式庫，主程式卻用 Cosmopolitan，在所有平台都走 System V AMD64 ABI，包含 Windows。主程式透過介面結構裡的函式指標呼叫後端時，慣例必須一致。`GGML_MULTIPLATFORM` 時，`GGML_CALL` 是 `__attribute__((__ms_abi__))`，標在後端介面的函式指標與實作上。補丁表寫 `ggml-backend-impl.h` 給五個介面結構的函式指標加上這個屬性，並含 v0.8.0 的 `alloc_buffer_n` 與 v1.1.1 的 `set_tensor_n`、`get_tensor_n`、`cpy_tensor_n`，另外有 `free_struct`。註解方向是跨模組記憶體：共享程式庫配置的緩衝要由它自己釋放。CPU 的 repack 補丁在 `GGML_CPU_GENERIC` 下編譯掉上游沒有 dotprod 的 Q4_0 與 Q8_0 分支，因為 `ggml_cpu_has_dotprod()` 看的是編譯旗標，基準建置會在每顆 AArch64 都走那條，而通用核心並沒有被編進來，也會繞過 `llamafile_sgemm`。

`README_0.10.0.md` 寫目標是從頭做出 cosmopolitan 的 llama.cpp 建置，同時留住把權重打進執行檔、以及跨系統的可攜性，並跟上較新的 llama.cpp。它列的更新包括 2026-03-17 把 llama.cpp 更新到 `7f5ee54` 並支援 qwen3.5、加上 whisper、以及 chat、cli、server 三種用法。2026-02-19 寫修了伺服器逾時，以及載入內嵌模型時的 mmap 錯誤。2025-12-18 寫 Metal：macOS ARM64 的 GPU 要先裝 Xcode 命令列工具，編一個小模組。Metal 同時用於當作 TUI 或加 `--server` 的 llamafile，以及 llama-server。2025-12-15 寫可以用 `--server` 跑 llama.cpp 的伺服器，或在終端機直接聊天。2025-12-09 寫建置用 cosmocc 4.0.2，依賴取自 llama.cpp 的 vendor，Linux 與 Mac 都能編，並用 `BUILD.mk` 而不用 cmake。

## 權重怎麼塞進執行檔

同倉庫的 `transcribefile/README.md` 寫模型可以照 llamafile 的方式嵌進執行檔，用 `.args` 當預設參數。例子先 `printf` 出 `-m` 與 `/zip/` 底下的 GGUF 路徑，複製執行檔，再呼叫 `zipalign -j0` 把 GGUF 與 `.args` 接上去。接好之後執行不必再給 `-m`。命令列參數仍會蓋過內嵌預設。`main.cpp` 的說明寫進入點處理當機回報、`--version`、`/zip/.args`，註冊 GPU 後端，再把 argv 交給上游 CLI。GPU 日誌預設關掉，`--verbose` 與 llamafile 同一個旗標。這段是語音檔工具的捆綁方式，不是我重新打出來的 llamafile。它說明兩套產品共用 zip 與 `.args` 這套做法。

補丁索引還寫到 CUDA、Metal、Vulkan 的實作都要帶 `GGML_CALL`，否則宣告與定義的慣例不一致。Vulkan 在 b11100 被拆成多個編譯單元，介面結構移到 `ggml-vulkan-buffers.cpp`，回呼不再是 static，所以標頭裡的宣告也要同一套屬性。Metal 的融合補丁把 `add_alloc_dep` 的函式指標也標上，並引入 `ggml-backend.h` 才能看到巨集。註解寫 lambda 不能帶這個屬性，所以排程器的 lambda 被改成有檔案範圍狀態的具名函式，Metal 後端從共享程式庫呼叫它們。`free_struct` 讓緩衝的釋放留在配置它的那個模組。

0.10 文件寫 2026-02-02 把 zipalign 加成子模組，以便跟上 Justine 的倉庫，並在 Linux 恢復 CUDA。同一天寫 TUI 接上 mtmd，可以直接用較新的多模態模型。測試過工具呼叫的模型例子包含 Qwen3 與 gpt-oss-20b，多模態例子包含 llava 1.6、Qwen3-VL 與 Ministral 3。這些是文件裡的測試句子，不是這篇重跑的結果。2025-12-08 還寫過更早的 llama.cpp 提交 `dbc15a79672e72e0b9c1832adddf3334f5c9229c`。之後又更新到徽章上的 `7f5ee54`。讀版本時要看你下載的檔案標的是哪一版，而不是把文件裡每一次更新都當成現在的執行檔。

`transcribefile` 的進入點說明寫 `/zip/.args` 提供預設參數，命令列仍可覆蓋。捆綁命令用 `zipalign -j0`，`-j0` 是那條範例裡的旗標，這篇沒有另讀 zipalign 的說明來解釋對齊位元組。`.args` 的例子把模型路徑寫成 `/zip/` 開頭，因為權重在執行檔自己的 zip 裡，不是在目前工作目錄。語音工具與 llamafile 分屬兩個進入點，但補丁說明都指向同一類 `GGML_CALL` 與 cosmocc 的 `BUILD.mk`。whisper 的 GGML 註解寫它自帶一份，API 已經和 llama.cpp 分叉，所以不要假設兩棵樹的標頭可以互換。

這篇沒有執行那個 Qwen 範例，也沒有在 Windows 上試 4GB 限制。根 README 的快速開始是下載 `Qwen3.5-0.8B-Q8_0.llamafile`，`chmod +x` 再執行。選這個檔是因為它是他們打好的最小一個。更大的模型要另看文件。0.10 文件自己寫還有功能想加回來，舊的 releases 仍可下載。跟上游 llama.cpp 伺服器比，這裡多出來的是單一檔案、呼叫慣例補丁，以及權重可以放在 `/zip`。伺服器路由本身不在這份補丁說明裡重寫。Metal 需要 Xcode 命令列工具，沒有那些工具就不要把 macOS GPU 當成已經可用。Windows 的 4GB 是 README 的限制句，超過就改走外部 GGUF，而不是把檔案改名。

## 參考來源

- https://github.com/mozilla-ai/llamafile
- 本機 clone 的 `README.md`、`README_0.10.0.md`、`llama.cpp.patches/README.md` 與 `llama.cpp.patches/llamafile-files/README.llamafile`
', 'https://github.com/mozilla-ai/llamafile', timestamptz '2026-12-15 19:30:00+00');

COMMIT;
