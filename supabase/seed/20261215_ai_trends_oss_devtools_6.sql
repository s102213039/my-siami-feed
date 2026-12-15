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

COMMIT;
