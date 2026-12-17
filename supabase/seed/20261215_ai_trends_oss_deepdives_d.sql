BEGIN;

-- 2026-12-15 第四批 AI 開源深度解析，第一組。
-- Haystack、Pydantic AI、Mastra、CrewAI、AutoGen、Open WebUI、Continue、Aider、OpenHands 已在既有 seed，這批改寫其他專案。
-- 架構與程式片段來自當日淺層 clone 後打開的原始碼。

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'smolagents：用程式碼思考的代理迴圈', 'CodeAgent 把每步行動寫成 Python，解析後交執行器，print 與錯誤寫回記憶，直到 final_answer。', '## 架構

smolagents 把一步行動定義成 Python。README 主標是 Agents that think in code。CodeAgent 寫程式片段；ToolCallingAgent 走 JSON 工具呼叫。下面只跟 CodeAgent。

run 把任務寫成 TaskStep。additional_args 接到任務文字並放進 self.state。_run_stream 在沒有最終答案且步數不超過 max_steps（預設 20）時繼續。planning_interval 先產生 PlanningStep，停止序列是 `<end_plan>`。

系統提示預設讀 prompts/code_agent.yaml，結構化模式改讀 structured_code_agent.yaml。標籤預設 `<code>` 與 `</code>`。提示要求 Thought、程式與 print 出的 Observation，最後呼叫 final_answer。to_code_prompt 把工具畫成函式簽名。

單步把記憶編成對話後生成，停止序列含 Observation: 與 Calling tools:。parse_code_blobs 抽出程式，fix_final_answer_code 改掉對 final_answer 的賦值，再包成名為 python_interpreter 的 ToolCall。觀察經 ActionStep.to_messages 回到下一輪。final_answer 拋 FinalAnswerException 後停止，run 回傳 FinalAnswerStep.output。步數用盡則 provide_final_answer 只再問一次模型，並記下 AgentMaxStepsError。

## 核心模組

executor_type 可為 local、blaxel、e2b、modal、docker，預設 LocalPythonExecutor。掛了 managed_agents 就不能走遠端。

Tool.forward 是本體。__call__ 先 setup，並把符合 inputs 的單一 dict 展開成關鍵字。output_schema 只進提示，不驗證回傳。@tool 依型別提示與 docstring 建 SimpleTool。遠端用 get_tools_definition_code 送工具原始碼，並改寫 final_answer.forward。

FinalAnswerTool 原樣回傳 answer，_setup_tools 一定放上它。python_interpreter 只加給 ToolCallingAgent，且每次用空 state。CodeAgent 的 evaluate_python_code 重用 state，以 ast.parse 與 evaluate_ast 解釋程式。名稱先查 state 再查工具，禁止賦值蓋掉工具名，也拒絕 dunder 屬性。逾時 30 秒，print 緩衝 50000。FinalAnswerException 繼承 BaseException。

基底 import 為 collections、datetime、itertools、math、queue、random、re、stat、statistics、time、unicodedata。parse_code_blobs 先對標籤做正則，再退 markdown，最後整段 ast.parse。版本 1.27.0.dev0。gh api：30830 星、Apache-2.0、pushed_at 2026-12-15T08:06:26Z。LICENSE 為 Apache License 2.0。

## 關鍵程式

src/smolagents/agents.py

```
        try:
            if self._use_structured_outputs_internally:
                code_action = json.loads(output_text)["code"]
                code_action = extract_code_from_text(code_action, self.code_block_tags) or code_action
            else:
                code_action = parse_code_blobs(output_text, self.code_block_tags)
            code_action = fix_final_answer_code(code_action)
            memory_step.code_action = code_action
        except Exception as e:
            error_msg = f"Error in code parsing:\n{e}\nMake sure to provide correct code blobs."
            raise AgentParsingError(error_msg, self.logger)
```

src/smolagents/local_python_executor.py

```
    if "final_answer" in static_tools:
        previous_final_answer = static_tools["final_answer"]

        def final_answer(*args, **kwargs):  # Allow arbitrary arguments to be passed
            raise FinalAnswerException(previous_final_answer(*args, **kwargs))

        static_tools["final_answer"] = final_answer
```

解析失敗是 AgentParsingError，記在該步後繼續；AgentGenerationError 才整次拋出。logs 取自 state["_print_outputs"]，再接 truncate_content，上限 20000。run 會 send_variables，並以合併 managed_agents 的字典 send_tools，故變數跨步保留。

## 適用情境

適合一步內要迴圈、比較或算術，並呼叫多次工具。README 舉 for 迴圈連續 web_search。提示要求沒有 output schema 的工具先 print，有 schema 的才在同一段讀欄位。code_agent.yaml 也示範查兩個城市的人口後比較，以及用 Python 做次方。

自訂工具實作 forward 或用 @tool，名稱須為合法 Python 識別字。子代理只在本機以 task 與 additional_args 呼叫。隔離用 e2b、blaxel、modal 或 docker。CLI 的 smolagent 跑多步 CodeAgent。

## 限制

LocalPythonExecutor 的說明寫明它不是安全沙箱。README Security 節寫明限制可被繞過，不能當作安全邊界。import 只限基底名單與 additional_authorized_imports；含星號時會記日誌。未安裝的 authorized import 在初始化就失敗。

單步預設 30 秒。程式區塊不合法時該步失敗，run 不中止。output_schema 不檢查真實回傳。工具與子代理名稱不可重複。遠端不能帶 managed agents。步數耗盡後是另一次純文字生成。README 寫 agents.py 不到一千行；這次讀到的檔案結尾在 AGENT_REGISTRY，行號到 1816。
', 'https://github.com/huggingface/smolagents', timestamptz '2026-12-15 14:00:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Swarm：函式回傳即交接的輕量編排', 'OpenAI 教學用的輕量多代理框架。Agent 以回傳另一個 Agent 的函式完成交接，客戶端迴圈呼叫 Chat Completions 並執行工具，兩次呼叫之間不保存狀態。', '## 架構

Swarm 是 OpenAI Solution team 的教學框架。README 標 experimental、educational，並寫明已由 OpenAI Agents SDK 取代。入口只匯出 Swarm、Agent、Response。pyproject.toml 只有 setuptools，openai 與 pydantic 見於 import。

未傳 client 就建立 OpenAI()，呼叫 chat.completions.create。與 Assistants API 無關，兩次 run() 之間不存狀態。run_demo_loop 把 response.messages 接回清單，agent 換成 response.agent。Agent 是 pydantic 模型，model 預設 gpt-4o，instructions 可為字串或函式，parallel_tool_calls 預設 True。沒有獨立路由器。交接是函式回傳 Agent 或 Result（value、agent、context_variables）。Response 帶回新增 messages、最後的 agent 與 context。

## 核心模組

get_chat_completion 把目前 instructions 做成唯一 system，再接 history。callable 一律傳入 defaultdict(str)，缺鍵為空字串。README 寫此參數可選，程式不看簽名。function_to_json 用 inspect.signature：docstring 當 description，無預設值進 required。型別只收 str、int、float、bool、list、dict、None，其餘當 string。context_variables 會從 schema 刪除。parallel_tool_calls 只在有工具時送給 API，本機 for 迴圈依序執行。

handle_tool_calls 以 __name__ 查表。找不到就寫入 Error: Tool {name} not found. 並繼續。找到則 json.loads，必要時注入 run() 的普通 dict。Result 原樣返回；Agent 收成 Result，value 為助手名字的 JSON；其他值轉字串，失敗拋 TypeError。context 以 update 合併，後寫覆蓋，空 dict 不刪鍵。有 agent 就覆寫，同一輪只留最後一次交接。

run 先 deepcopy。新增訊息數小於 max_turns（預設無限）且 active_agent 為真才繼續。計數含工具結果；README 稱此參數為 conversational turns。無 tool_calls 或 execute_tools 為 False 就停，後者有 test_execute_tools_false。交接後用新 agent 再呼叫。回傳 history[init_len:]，不含舊歷史與 system。stream=True 時回傳產生器。

## 關鍵程式

swarm/core.py

```
    def handle_function_result(self, result, debug) -> Result:
        match result:
            case Result() as result:
                return result

            case Agent() as agent:
                return Result(
                    value=json.dumps({"assistant": agent.name}),
                    agent=agent,
                )
```

回傳 Agent 時，tool 內容只有助手名字的 JSON。test_handoff 斷言隨後換成 agent2。

swarm/core.py

```
            if not message.tool_calls or not execute_tools:
                debug_print(debug, "Ending turn.")
                break

            # handle function calls, updating context_variables, and switching agents
            partial_response = self.handle_tool_calls(
                message.tool_calls, active_agent.functions, context_variables, debug
            )
            history.extend(partial_response.messages)
            context_variables.update(partial_response.context_variables)
            if partial_response.agent:
                active_agent = partial_response.agent
```

無工具或關閉執行就 break；否則跑工具並改 active_agent，下一圈換 instructions，歷史保留。

## 適用情境

README 指向多組指令難以塞進單一 prompt、又要在客戶端測試的情況。agent_handoff.py 的 transfer_to_spanish_agent 只 return spanish_agent，docstring 為 Transfer spanish speaking users immediately.。兩邊 instructions 分別要求只說英語或只說西語。

triage_agent 用 transfer_to_sales、transfer_to_refunds 分流，兩邊可 transfer_back_to_triage。process_refund 與 apply_discount 回傳字串。docstring 要求 item_id 形如 item_... 並先確認，整段進入工具 description。evals.py 以 execute_tools=False 檢查函式名，另一測試呼叫 evaluate_with_llm_bool。context_variables.py 以 name、user_id 餵給 instructions 與工具，不進 schema；缺 name 時用 User。README 用 Result 同時帶回字串、代理與上下文。

## 限制

README 要求正式環境改用 Agents SDK。gh api：stars 22316，MIT，pushed_at 2026-04-15T17:10:28Z。LICENSE 為 MIT，Copyright (c) 2024 OpenAI。無對話儲存、無檢索、無記憶，預設模型 gpt-4o。REPL 不把 response.context_variables 傳回下一輪。README 寫缺函式、引數錯誤或執行錯誤會追加訊息。core.py 只處理名稱不在 function_map。json.loads 失敗與函式例外沒有接住。同一輪多交接只留最後一個。max_turns 以訊息筆數計算。run_and_stream 把累積訊息的 sender 設成進入時的 agent.name，merge 前彈掉 delta 的 sender，交接後 history 可能仍標成起始代理。
', 'https://github.com/openai/swarm', timestamptz '2026-12-15 14:05:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'SWE-agent：模型進容器修 GitHub issue', 'SWE-agent 用一份 YAML 把模型的單次工具呼叫收成容器裡的一條命令，在可重設的 Git 倉庫裡改程式，並以 model.patch 作為提交。', '## 架構

SWE-agent 用一份 YAML 接起模型、命令與 SWE-ReX 環境，讓語言模型自主修 GitHub issue。維護者來自 Princeton 與 Stanford。RunSingle.from_config 建立 DefaultAgent、RetryAgent 或 ShellAgent，環境是 SWEEnv.from_config。run 依序呼叫 env.start()、agent.run()、save_predictions 與 env.close()。

預設映像 python:3.11。start 開啟 deployment 與 bash session，startup_source 為 /root/.bashrc。reset 先 cd /，必要時 copy 倉庫，再執行 git fetch、git status、git restore .、git reset --hard、git checkout 到 base_commit、git clean -fdq。DefaultAgent.setup 安裝工具並寫入 PROBLEM_STATEMENT。預設模板把倉庫放在 uploaded_files、問題放在 pr_description，要求用 bash 重現、只改非測試檔。done 為假時反覆 step()。model.query 經 parse_actions 成為 action 後才執行。格式、封鎖與語法錯誤最多重問 3 次。上下文、費用、連續逾時或 SwerexException 會抽出 patch 並停止。

## 核心模組

命令來自 bundle 的 config.yaml，經 get_function_calling_tool 變成 function schema。預設另加名為 bash 的 BASH_COMMAND。parser 為 function_calling 時，LiteLLMModel._single_query 把 tools 送進 litellm.completion。

預設 bundle 是 registry、edit_anthropic 與 review_on_submit_m。str_replace_editor 的子命令為 view、create、str_replace、insert、undo_edit，state_command 是 _state_anthropic。install 上傳到 /root/tools/<名稱>，bin 加入 PATH。reset 寫 /root/.swe-agent-env 與空的 /root/state.json。SWEEnv.communicate 把字串包成 BashAction 交給 run_in_session，逾時預設 30 秒。check 為 raise 且失敗時先 close deployment。每步後 get_state 解析 /root/state.json。vim 與整句 python、bash 會被 should_block_action 擋下。

## 關鍵程式

FunctionCallingParser.__call__ 要求恰好一個 tool call，否則 FunctionCallingFormatError。_parse_tool_call 用 invoke_format 收成一條 shell。handle_action 把多行參數改成 heredoc 後送進同一個 session。

sweagent/agent/agents.py

```
        run_action: str = self.tools.guard_multiline_input(step.action).strip()
        try:
            step.observation = self._env.communicate(
                input=run_action,
                timeout=self.tools.config.execution_timeout,
                check="raise" if self._always_require_zero_exit_code else "ignore",
            )
```

連續逾時 3 次即停。累計超過 1800 秒則阻止下一步。str_replace_editor 改自 Anthropic computer-use 的 edit.py，狀態放在 json。old_str 沒出現退出碼 15，多於一次為 16，與 new_str 相同為 161，唯一才寫回。

review_on_submit_m 的 submit 以 git diff --cached 寫入 /root/model.patch。審查未完時印審查文並把 SUBMIT_STAGE 加一；走完才印 <<SWE_AGENT_SUBMISSION>>。handle_submission 見到記號且 patch 非空，才把 done 設為 True。外層迴圈是：

sweagent/agent/agents.py

```
        self._chook.on_run_start()
        step_output = StepOutput()
        while not step_output.done:
            step_output = self.step()
            self.save_trajectory()
```

## 適用情境

適合已有倉庫、base_commit 與問題敘述，要交出 git diff 的任務。Repo.copy 與 get_reset_commands 讓既有倉庫、本機路徑與 SWE-bench 類資料共用 reset。預設模板假設 Python 倉庫並排除改測試。換 bundle 即換工具，迴圈不變。EnIGMA 請用 0.7，README 寫明 1.0 仍在更新。

## 限制

README 寫明主力已轉到 mini-swe-agent，它已取代 SWE-agent，並建議往後改用。一次只能一個 tool call，重問用盡就以 exit_format 交出當時 diff。迴圈不跑專案測試。str_replace 要求 old_str 逐字且唯一。預設 submit 第一次只做審查。check 為 raise 的失敗會關閉整個 deployment。clone 的 HEAD 是 3ea751c。GitHub API 回報 stargazers_count 為 20984、pushed_at 為 2026-12-14T22:56:36Z、license.spdx_id 為 MIT。LICENSE 為 MIT，著作權人 John Yang、Carlos E. Jimenez、Alexander Wettig、Shunyu Yao、Karthik Narasimhan、Ofir Press，2024。
', 'https://github.com/SWE-agent/SWE-agent', timestamptz '2026-12-15 14:10:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'LanceDB：以 Lance 表做行程內向量檢索', 'LanceDB 以行程內的 Lance 表存放嵌入與原文，向量走 IVF 或平坦掃描，全文走 BM25，混合查詢再用 RRF 合併名次。', '## 架構

LanceDB 開源核心嵌在應用行程裡。README 寫明核心以 Rust 實作，SDK 有 Python、TypeScript 與 Rust。Embedded 與應用同一行程，資料放本機目錄或物件儲存；分散式索引與搜尋屬於 Enterprise。URI 以 `db://` 開頭時，`ConnectBuilder::execute` 走遠端，其餘交給 `ListingDatabase`。

`Table` 持有 `Arc<dyn BaseTable>` 與 embedding registry。本機 `NativeTable` 包著 `lance::Dataset`，並可掛 namespace client。`TableDefinition` 以 `Physical` 或 `Embedding` 標記欄位，`into_rich_schema` 寫入 metadata 鍵 `lancedb::column_definitions`。底層 Lance 檔把影像、文字、嵌入與中繼資料放在同一張有版本的表。

`Table::vector_search` 等同 `query` 之後的 `nearest_to`。沒有向量索引時對每一列算距離再排序，註解稱為 flat search；已有索引才做近似最近鄰。`QueryRequest` 預設 `prefilter` 為 true。

## 核心模組

`AutoIndex::resolve` 對向量欄位選 `IvfPq`，對能做 B 樹的純量欄位選 `BTree`。向量索引只支援定長浮點清單。`IvfFlat` 用 k-means 分群並記錄重心，查詢先挑分區再比原始向量。分區數預設約為列數平方根，`sample_rate` 預設 256，最多 50 輪。`IvfPq`、`IvfSq`、`IvfRq` 再做量化；`IvfHnswPq`、`IvfHnswSq`、`IvfHnswFlat` 在分區內建 HNSW。PQ 子向量數預設為維度除以 16，不能整除則除以 8。`Index::FTS` 使用 BM25，區塊預設 128，256 使用實驗性 FTS V3。純量側還有 Bitmap、LabelList、ZoneMap、NGram、BloomFilter、RTree 與外掛。

`prepare_index` 只接受單一欄位，複合索引回 Schema 錯誤。未命名時一般欄位加 `_idx`。`build_index` 呼叫 `dataset.create_index_builder`，預設訓練；向量索引不支援 `train(false)`。`NativeTable` 建索引在呼叫返回前完成。距離預設 `L2`。`Cosine` 範圍 [0, 2]，零向量可能不被回傳。另有 `Dot` 與 `Hamming`。`ApproxMode` 目前只作用於 RQ 索引與 HNSW 子索引的預過濾搜尋。

## 關鍵程式

`nearest_to` 把輸入收成 `VectorQuery`。尚未指定筆數時寫入 `DEFAULT_TOP_K`，常數是 10。`add_query_vector` 轉成 Float32，拒絕 null 與非有限值。

rust/lancedb/src/query.rs

```
    pub fn nearest_to(self, vector: impl IntoQueryVector) -> Result<VectorQuery> {
        let mut vector_query = self.into_vector();
        vector_query.request.add_query_vector(vector)?;

        if vector_query.request.base.limit.is_none() {
            vector_query.request.base.limit = Some(DEFAULT_TOP_K);
        }

        Ok(vector_query)
    }
```

同時有全文條件時，`run_hybrid` 以 `try_join` 並行兩腿，保留 `_rowid`，offset 留到融合後。預設 `RRFReranker` 的 k 為 60，分數是各腿 `1/(k+rank)` 的加總。只有向量時，`execute_query` 在主分支、未釘版本且沒有 RTE 寫入規格時可推到 `query_table`；`order_by`、`scan_in_order`、`approx_mode`、`search_effort` 表達不了就留在本機。本機由 `create_plan_canonical` 產生 DataFusion `ExecutionPlan`，再串成 `RecordBatch`。有 RTE 規格且未關 `use_rte` 時改走 `lsm::create_lsm_plan`。否則開 `Scanner`，k 為 limit 加 offset，並經 `clamp_vector_top_k` 不超過存活列數。`use_index` 預設 true。

rust/lancedb/src/table/query.rs

```
    let mut scanner: Scanner = ds_ref.scan();

    if let (Some(vq), Some(query_vector), Some((column, vector_type, element_type))) =
        (vector_query, query_vector, vector_column)
    {
        let is_binary = matches!(element_type, DataType::UInt8);
        let requested_top_k = base
            .limit
            .unwrap_or(DEFAULT_TOP_K)
            .saturating_add(base.offset.unwrap_or(0));
        // Lance allocates candidates from k; no search can return more rows than the table.
        let top_k = clamp_vector_top_k(&ds_ref, requested_top_k).await?;
```

## 適用情境

適合嵌入、原文與結構化欄位共存在一張版本化 Lance 表，檢索庫隨應用部署。README 的快速開始用本機目錄或 `s3://` 建表，`add_columns` 追加特徵而不重寫，再以 SQL 過濾搭配向量搜尋。刪除、`tags.create` 釘版本，以及 `StreamingDataset` 送進 PyTorch，都在同一張表。數十萬筆以內可先 flat search；更大再對向量建 IVF、對過濾欄建 BTree 或 Bitmap。BM25 與向量並用時，以 RRF 在行程內合併兩腿名次。

## 限制

向量與混合查詢不支援游標分頁，也不支援 `total_hits`。row id 不穩定，註解指向 issue 1120；offset 只對目前版本有效。複合索引尚未支援，向量索引不能空建再訓練。大表上的 `IvfFlat` 訓練既慢又吃記憶體。FTS 的 JSON 三元組格式錯誤時，註解寫明目前 Lance 依賴可能 panic（lance issue 8812）。`scan_in_order(true)` 會關閉純量索引計畫。`optimize` 註解建議新增或修改達十萬列，或寫入超過二十次再整理。`prewarm_data` 在 `NativeTable` 回 `NotSupported`。未啟用 `remote` 時，`db://` 在 `execute_remote` 失敗。
', 'https://github.com/lancedb/lancedb', timestamptz '2026-12-15 14:15:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Agno：可自我管理的代理服務平台', 'Agno 把代理、團隊與工作流收進 AgentOS，用認證、暫停核准與排程做成耐久服務，再以 Company 的目標與例行工作讓代理持續執行。', '## 架構

Agno 3.3.4。README 稱為 self-managing agent platform。Build 用 Agno、Claude Agent 或 Codex SDK 寫代理，編成 team 與 workflow。Run 做成 AgentOS 上的耐久服務，附 API 與 MCP，處理認證、角色、resume/replay、核准、排程與持久執行。Company OS 把專案、任務與 routine 交給代理。授權 Apache 2.0。telemetry 不送 prompt 與輸出，`AGNO_TELEMETRY=false` 可關。

`Agent` 是 `dataclass(init=False)`。`run` 與 `arun` 只轉給 `run_dispatch` 與 `arun_dispatch`。`AgentOS` 是 FastAPI 組裝點；agents、teams、workflows、knowledge、filesystem、db、company 全空就 `ValueError`。goals 不能同時寫在程式與 config.yaml。

## 核心模組

`run_dispatch` 遇到 async db 就 `RuntimeError`，要求改 `arun`；`AsyncMediaStorage` 也不能配同步 `run`。它驗證輸入、正規化 hooks、建立 session。metadata 優先序是 agent、session、呼叫端。然後建 `RunContext` 與 `RunOutput`。串流走 `_run_stream`，否則 `_run`。

`_run` 嘗試 `retries + 1` 次，預設 0。每輪讀 session、載入 state、解析 dependencies、跑 pre-hooks，再定工具並組訊息。記憶與 learning 以背景 future 並行。`call_model_with_fallback` 送 messages、tools、`tool_choice`、`tool_call_limit`，溢位則 `_recompact_after_overflow`。有 `is_paused` 就 `handle_agent_run_paused`：狀態 `PAUSED`，入庫前蓋 approval_id，之後 `continue_run`。否則 `cleanup_and_store` 並 `log_agent_telemetry`。`finally` 斷開可連線工具。

`@tool` 產出 `Function`。確認、使用者輸入、外部執行互斥，快取 TTL 預設 3600 秒。`Toolkit` 需要連線時先 connect 再 close。`execute` 用 `_tool_authorization` 包 `_execute`，成功結果經 `_authorized_tool_result`。hook 前先丟注入的身分覆寫。帶媒體或授權敏感且已有 authorization 就跳過快取。`RunContext.authorization` 不從持久化 metadata 重建。`REGENERATED` 標被 `/continue?regenerate=true` 換掉的舊 run。

`CompanyConfig` 預設 cron `0 * * * *`、歷史 30 天，db 可繼承 AgentOS。`products` 是 goals 的舊名。排程器擁有 routine 執行。`_routine_message` 註明 run metadata 不進模型訊息，開頭只操作指定 Goal。檔案上限預設 1000000000 位元組。

## 關鍵程式

`_run` 把訊息與工具交給模型。原文：libs/agno/agno/agent/_run.py

```python
                model_response: ModelResponse = call_model_with_fallback(
                    agent.model,
                    agent.fallback_config,
                    recover_from_overflow=lambda: _recompact_after_overflow(
                        agent, agent_session, run_messages, run_response, _tools
                    ),
                    messages=run_messages.messages,
                    tools=_tools,
                    tool_choice=agent.tool_choice,
                    tool_call_limit=agent.tool_call_limit,
                    response_format=response_format,
                    run_response=run_response,
```

工具執行先套呼叫者權限。原文：libs/agno/agno/tools/function.py

```python
    def execute(self) -> FunctionExecutionResult:
        """Run the function with the caller authority appropriate to its owning component."""
        from agno.run.authorization import _authorized_tool_result, _tool_authorization

        with _tool_authorization(self.function) as authority:
            outcome = self._execute()
            if outcome.status == "success":
                original_result = outcome.result
                outcome.result = _authorized_tool_result(original_result, authority)
                if self.result is original_result:
                    self.result = outcome.result
            return outcome
```

## 適用情境

適合可暫停、可續跑、可排程的服務。產品走 REST，Claude 與 ChatGPT 走 `/mcp`，Slack 走 interfaces。`authorization=True` 看 token scopes；SQLite 或 Postgres 另開角色庫與 `/authz`。`user_isolation` 只看自己的 session 與 memory。背景 run 先 PENDING，同一 event loop 共享 `queue.max_concurrency`，否則環境變數或 32。`queue.redis` 才有跨容器取消與事件流。長對話用 compaction，工具結果 offload 預設 16000 字元。

## 限制

`set_checkpoint` 把仍是 None 的值改成 `"runs"`，只在終態寫入。`"tool-batch"` 每批多寫一次，但死掉的 run 不會恢復。`"tools"` 在 3.3.4 仍 `NotImplementedError`。沒給模型就用 `OpenAIResponses`，沒裝 openai 則 `ImportError`。Python 要求 `>=3.9,<4`。

`update_user_memory` 若同時來自 agentic memory 與 LearningMachine，先看到的留下，另一支無警告被丟。`store_history_messages=True` 造成二次方儲存。重試睡 `delay_between_retries` 秒，指數退避乘 `2**attempt`。`queue.redis` 為 process-global，最後設定者勝出，且 queue 不是訊息中介整合。排程器每 15 秒輪詢，預設打 `http://127.0.0.1:7777`。
', 'https://github.com/agno-agi/agno', timestamptz '2026-12-15 14:20:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Semantic Kernel：把模型接進應用的 SDK', '微軟模型無關 SDK。Kernel 註冊服務與 plugin，ChatCompletionAgent 把對話、工具呼叫與多代理編排接進應用。Python 1.48.0，MIT。', '## 架構

Semantic Kernel 是微軟把模型接進應用的 SDK。根 README 稱它 model-agnostic，可接 OpenAI、Azure OpenAI、Hugging Face、NVIDIA，以及 Ollama、LM Studio、ONNX。Python 3.11 到 3.14，另有 .NET 11.0 以上與 JDK 17 以上。

版本在 python/semantic_kernel/__init__.py，這次為 1.48.0。pyproject.toml 標 Production/Stable，requires-python 為 >=3.11，依賴 Pydantic 2。

Kernel 收下 plugins、services 與 ai_service_selector。plugins 以名稱為鍵，services 以 service_id 為鍵。connectors/ai 含 open_ai、anthropic、bedrock、google、hugging_face、mistral_ai、nvidia、ollama、onnx、azure_ai_inference。聊天基底 SUPPORTS_FUNCTION_CALLING 預設 False。

ChatCompletionAgent 接 ChatCompletionClientBase。service_id 或 ai_model_id 相同時，configure_service 會 overwrite。agents/__init__.py 以延遲載入提供五種編排類別與 InProcessRuntime。兩份 README 把 Microsoft Agent Framework 1.0 寫成後繼。

## 核心模組

kernel_function 用函式名與 docstring 當名稱和描述，參數寫入 __kernel_function_parameters__。生成器標成 streaming。include_in_function_choices 為 False 的參數不給模型，模型若填寫會被拒。

from_object 只收帶 __kernel_function__ 的方法。from_directory 只看一層，含 skprompt.txt、YAML 與 .py。from_openapi 讀 OpenAPI。add_plugin 會回呼 added_to_kernel。invoke_prompt 支援 semantic-kernel、handlebars、jinja2。plugin 名允許數字、英文字母與底線，fully_qualified_name 用連字號。

ChatCompletionAgent 預設 Auto()，自動呼叫上限 5 次。get_response 經 ChatHistoryAgentThread 進入 _inner_invoke，由 select_ai_service 選服務，instructions 變成 system 訊息後呼叫 get_chat_message_contents。工具以 asyncio.gather 平行執行 invoke_function_call，有 filters 先比對 fully_qualified_name。滿五輪後再要一次不含工具的回覆。最內層是 _inner_auto_function_invoke_handler。

model_post_init 把代理包成 kernel_function，可掛進別的 plugins。as_mcp_server 標 experimental，預設裸函式名。

## 關鍵程式

python/semantic_kernel/kernel.py

```
class Kernel(KernelFilterExtension, KernelFunctionExtension, KernelServicesExtension, KernelReliabilityExtension):
    """The Kernel of Semantic Kernel.

    This is the main entry point for Semantic Kernel. It provides the ability to run
    functions and manage filters, plugins, and AI services.

    Attributes:
        function_invocation_filters: Filters applied during function invocation, from KernelFilterExtension.
        prompt_rendering_filters: Filters applied during prompt rendering, from KernelFilterExtension.
        auto_function_invocation_filters: Filters applied during auto function invocation, from KernelFilterExtension.
        plugins: A dict with the plugins registered with the Kernel, from KernelFunctionExtension.
        services: A dict with the services registered with the Kernel, from KernelServicesExtension.
```

python/semantic_kernel/functions/kernel_function_decorator.py

```
def kernel_function(
    func: Callable[..., object] | None = None,
    name: str | None = None,
    description: str | None = None,
) -> Callable[..., Any]:
    """Decorator for kernel functions.

    Can be used directly as @kernel_function
    or with parameters @kernel_function(name=''function'', description=''I am a function.'').

    This decorator is used to mark a function as a kernel function. It also provides metadata for the function.
    The name and description can be left empty, and then the function name and docstring will be used.
```

## 適用情境

三條路見 python/README.md：直接用聊天服務與 ChatHistory；Kernel.invoke 或 invoke_prompt，參數走 KernelArguments；ChatCompletionAgent 加 plugins 做多輪與串流。工具可來自方法、prompt 檔、OpenAPI 或 as_mcp_server。根 README 把其他 agent 放進 plugins，並用 GroupChatOrchestration 與 InProcessRuntime。

模型呼叫與引數應視為不可信。Auto() 無 filters 時，已註冊函式都會執行。included_functions 格式是 PluginName-function_name。手動 invoke_function_call 要帶同一個 FunctionChoiceBehavior。

## 限制

後繼是 Agent Framework 1.0，FEATURE_MATRIX.md 已不放語言矩陣。FunctionChoiceBehavior 與 as_mcp_server 為 experimental。空的 included_functions 不限制選擇。filters 不核對使用者權限。await next 之後設 terminate，不能撤銷已執行的呼叫。未傳 function_behavior 時不做允許名單檢查。

引數不合法時多半把錯誤寫回對話並回傳 None。clone 淺拷貝 services 與 callable，改共用 client 會影響原 Kernel。from_directory 只到一層。instructions 當 prompt 渲染，與 prompt_template_config 衝突時採用範本。autogen-agentchat 排除 Python 3.14 與部分 Windows。
', 'https://github.com/microsoft/semantic-kernel', timestamptz '2026-12-15 14:25:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'CAMEL 角色社會的逐步對話與任務分工', 'CAMEL 以 ChatAgent.step 與 BaseMessage 驅動 RolePlaying，使用者代理先接話再交回助理，Workforce 再分派多個 worker。', '## 架構

CAMEL 版本 0.2.91a7，授權 Apache-2.0。README 要求代理靠資料與環境演化、協調撐大規模、記憶跨步保留，程式可當提示。任務自動化對應 RolePlaying 與 Workforce；世界模擬的 Oasis 在另一個儲存庫。

BaseAgent 只定 reset 與 step，ChatAgent 另有 astep。BaseMessage 把 role_name 與 RoleType 分開，後者含 assistant、user、system、critic、embodiment、default，並可帶圖片、影片與 reasoning_content。to_openai_message 才按後端角色轉字典。ChatAgent.step 一律以 USER 寫入記憶，字串會先變成 User 訊息，角色名仍留在物件上。

RolePlaying 一對一，預設 AI_SOCIETY、會細化任務、不跑規劃、不開批評者。Workforce 內部有協調者、任務規劃者，以及失敗後才新增的 worker。societies 只匯出這兩個類別。

## 核心模組

入口匯出 ChatAgent、TaskSpecifyAgent、TaskPlannerAgent、TaskCreationAgent、TaskPrioritizationAgent、CriticAgent，以及 RoleAssignmentAgent、SearchAgent、KnowledgeGraphAgent、MCPAgent、RepoAgent。這條路徑讀到 ChatAgent、TaskSpecifyAgent、TaskPlannerAgent 與 CriticAgent。

未傳 model 時走 ModelFactory.create，DEFAULT 缺省為 openai 與 gpt-4.1-mini-2025-04-14。多後端由 ModelManager 以 round_robin 輪替。記憶是 ChatHistoryMemory 配 ScoreBasedContextCreator。summarize_threshold 簽名預設 50，超過 token 上限五成就摘要；summary_window_ratio 預設 0.6，再超過上限則 max_tokens_exceeded。

內部工具在同一步執行，外部工具交回呼叫端。未滿足 response_terminators 時寫入 Please continue. 再問。stop_event 的結束原因是 termination_triggered。from_sharegpt 只把單一 Hermes 工具呼叫改成 FunctionCallingMessage。程式圍欄沒合上時，extract_text_and_code_prompts 丟 ValueError。

TaskSpecifyAgent 的系統訊息是 You can make a task more specific.，word_limit 預設 50。run 先 reset 再 step，並換掉 task_prompt。AI_SOCIETY 與 MISALIGNMENT 會把角色名放進 meta。系統訊息來自 SystemMessageGenerator.from_dicts。現成雙代理的 system_message 不能是 None。

RolePlaying.step 先把助理訊息交給使用者代理，收成一則再交給助理代理，回傳順序是助理、使用者。使用者終止時，助理側是空列表且 terminated 為 False。init_chat 會 reset，預設開場是 Now start to give me instructions one by one. Only reply with Instruction and Input.。多候選只有批評者開啟才合法；角色名 human 用 Human，否則 CriticAgent 以 improving the task performance 挑選，兩次失敗後 random.choice。Workforce 共享記憶預設關閉，不含 RolePlayingWorker 與巢狀 Workforce。文件寫等待 600 秒，失敗三次後寬限 15 秒。

## 關鍵程式

camel/societies/role_playing.py

```python
        user_response = self.user_agent.step(assistant_msg)
        if user_response.terminated or user_response.msgs is None:
            return (
                ChatAgentResponse(msgs=[], terminated=False, info={}),
                ChatAgentResponse(
                    msgs=[],
                    terminated=user_response.terminated,
                    info=user_response.info,
                ),
            )
        user_msg = self._reduce_message_options(user_response.msgs)
```

camel/messages/base.py

```python
    role_name: str
    role_type: RoleType
    meta_dict: Optional[Dict[str, Any]]
    content: str

    video_bytes: Optional[bytes] = None
    image_list: Optional[List[Union[Image.Image, str]]] = None
    image_detail: Literal["auto", "low", "high"] = "auto"
    video_detail: Literal["auto", "low", "high"] = "auto"
    parsed: Optional[Union[BaseModel, dict]] = None
    reasoning_content: Optional[str] = None
```

## 適用情境

適合兩個具名角色互相下指令。AI_SOCIETY 會把角色名寫進任務細化與系統訊息。README 列出 Hugging Face 上的合成對話：AI Society、Code、Math、Physics、Chemistry、Biology。要拆程式塊時用 extract_text_and_code_prompts。內部工具在一步內執行，外部工具交回呼叫端。超過一對時用 Workforce 分派、拆解、重試或動態加 worker。快速開始是 ModelFactory、ChatAgent 與 SearchToolkit.search_duckduckgo，並設定 OPENAI_API_KEY。

## 限制

RolePlaying 只有一對代理。README 寫的一百萬代理沒有出現在 step 或 _step_impl。Workforce 的共享記憶不含角色扮演 worker 與巢狀社會。文件仍寫預設 GPT_4O_MINI，未傳 model 時走 ModelType.DEFAULT。summarize_threshold 文件寫 None、簽名是 50，一般建構會把原文收成摘要。批評者失敗後隨機選項。ShareGPT 轉換只處理單一工具呼叫。未閉合圍欄會丟錯。逾時時對執行中的 future 呼叫 cancel，沒有檢查是否生效。版本號帶 a7。
', 'https://github.com/camel-ai/camel', timestamptz '2026-12-15 14:30:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Void 工作台裡的編碼代理迴圈', 'Void 把聊天代理寫進 VS Code 分叉。側邊欄組訊息後由主行程直連供應商，agent 模式才跑改檔、終端與 MCP。', '## 架構

Void 是 vscode 的分叉，以 Electron 運行。README 寫明訊息直接送給供應商，Void 不留存內容。程式在 `src/vs/workbench/contrib/void/`。指南把行程分成 `browser/`（不能載入 `node_modules`）、`electron-main/`（Node 與 SDK）與 `common/`。送模型放在主行程，用來避開瀏覽器內容安全政策，本機端點才連得上。

側邊欄一句話進入 `ChatThreadService._runChatAgent`。`prepareLLMChatMessages` 與 `chat_systemMessage` 組出工作區、開啟檔與目錄摘要。瀏覽器只做 IPC。主行程 `sendLLMMessage` 依 `providerName` 查 `sendLLMMessageToProviderImplementation`，呼叫 `sendChat`，再以 `onText` 與 `onFinalMessage` 串回。遙測只記供應商、模型、長度與工具名，不含提示本文。`ChatMode` 為 `normal`、`gather`、`agent`，預設 `agent`。`specialToolFormat` 缺席就改走 XML。寫入打在文字 model 上，`voidModelService` 對齊磁碟，DiffZone 畫差異。Apply、編輯工具與 Cmd+K 都走 DiffZone。

## 核心模組

`_runChatAgent` 的 while 每輪送出歷史。最多嘗試 3 次。`_runToolCall` 先 `validateParams`，`edit_file` 與 `rewrite_file` 先 `_addToolEditCheckpoint`。核准把改檔標成 `edits`、終端標成 `terminal`、MCP 標成 `MCP tools`。`autoApprove` 預設空物件，未核准停在 `awaiting_user`。成功才寫回結果並再問一輪。`abortRunning` 把未完成的串流收成中斷。

`availableTools` 在 normal 不給工具，gather 去掉需核准者，agent 給全部內建並附 MCP。內建含 `read_file`、`edit_file`、`rewrite_file`、`run_command`。`read_file` 經 `getModelSafe`，每頁 500000 字元；搜尋走 `fileSearch` 與 `textSearch`，每頁 500 筆。`instantlyApplySearchReplaceBlocks` 吃 `<<<<<<< ORIGINAL`、`=======`、`>>>>>>> UPDATED`，開 DiffZone。`run_command` 靜默 8 秒逾時，持久終端 5 秒後續跑。

系統提示禁止改工作區外的檔。目錄摘要上限 20000 字元與 100 筆。`.voidrules` 與 `aiInstructions` 併入。多數 `sendChat` 走 `_sendOpenAICompatibleChat`，anthropic 與 gemini 另有專用函式。openai-style 放 `openAITools`；否則 `extractXMLToolsWrapper` 拆 XML。串流只留 `tool.index === 0`。`sendFIM` 只在一部分供應商有實作。`MCPChannel._callTool` 只收 `type === ''text''`。

## 關鍵程式

工具結果決定要不要再問一次模型。中斷就結束；等待核准則留在 `awaiting_user`；否則打開旗標，下一輪帶上工具輸出。

src/vs/workbench/contrib/void/browser/chatThreadService.ts

```
				if (toolCall) {
					const mcpTools = this._mcpService.getMCPTools()
					const mcpTool = mcpTools?.find(t => t.name === toolCall.name)

					const { awaitingUserApproval, interrupted } = await this._runToolCall(threadId, toolCall.name, toolCall.id, mcpTool?.mcpServerName, { preapproved: false, unvalidatedToolParams: toolCall.rawParams })
					if (interrupted) {
						this._setStreamState(threadId, undefined)
						return
					}
					if (awaitingUserApproval) { isRunningWhenEnd = ''awaiting_user'' }
					else { shouldSendAnotherMessage = true }
```

沒有原生工具格式時，送出函式改在串流回呼裡拆 XML。

src/vs/workbench/contrib/void/electron-main/llmMessage/sendLLMMessage.impl.ts

```
	// manually parse out tool results if XML
	if (!specialToolFormat) {
		const { newOnText, newOnFinalMessage } = extractXMLToolsWrapper(onText, onFinalMessage, chatMode, mcpTools)
		onText = newOnText
		onFinalMessage = newOnFinalMessage
	}
```

## 適用情境

gather 只留讀與搜尋。預設的 agent 可改檔、跑終端、呼叫 MCP，核准仍可手動。normal 建議改檔時輸出程式區塊，再由人按 Apply。`enableFastApply` 預設 true。金鑰留在本機，主行程直送 ollama、vLLM、LM Studio，以及 OpenAI 相容端點（設定文案含 llama.cpp）。雲端含 OpenAI、Anthropic、Gemini、Mistral、Groq、xAI。Bedrock 要經 LiteLLM 或 Bedrock-Access-Gateway。FIM 與聊天分開。檢查點回到改檔前的快照；持久終端用來掛開發伺服器。

## 限制

一次回應只准一個工具，而且必須放在結尾。`tool.index !== 0` 會被丟掉。沒有 `specialToolFormat` 就得寫 XML，格式一亂這輪沒有工具。註解寫明，相容端點的工具、推理與 FIM 都不保證正確。讀檔沒有核准類型，終端沒有命令白名單。MCP 的 image、audio、resource 會丟出尚未支援。靜默 8 秒即逾時。ORIGINAL 必須唯一且完全一致，否則套用失敗。同一檔案若正在串流，編輯會被拒絕。

GitHub 最新 Release 是 2025-04-15 的 v1.3.4 Beta。README 把下載指到舊版 Releases，並要讀者到 void-forks 看較新分叉。2026 年的提交訊息多為 README。檔頭著作權是 Glass Devtools, Inc.，授權 Apache-2.0。
', 'https://github.com/voideditor/void', timestamptz '2026-12-15 14:35:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Langfuse 代理觀測的 OTLP 寫入路徑', 'Langfuse 收 OTLP span，經物件儲存與 BullMQ 寫成 AGENT、TOOL 等 observation，再落入 ClickHouse。', '## 架構

README 把代理觀測放在 OpenTelemetry。resourceSpans 用 traceId、spanId、parentSpanId 串成樹。HTTP 不直接寫庫。

端點 web/src/pages/api/public/otel/v1/traces/index.ts 名為 OTel Traces，動作 traces:create，速率資源 ingestion。bodyParser 關閉。isIngestionSuspended 時丟 ForbiddenError。gzip 後進入 processOtelIngestion。

只收 JSON 或 Protobuf。後者用 ExportTraceServiceRequest.decode。validateOtelSpanIds 檢查 traceId、spanId，並要求 scopeSpans、spans、attributes、events 為陣列。OTLP logs 因欄位編號相同會變成無 id span，整批 400。version 大於 4 也 400。

publishToOtelIngestionQueue 上傳 JSON 後以 OtelIngestionQueue 入隊。分片鍵 projectId-fileKey，叢集未開則 shard 0。attempts 6，退避 5000 毫秒。

Worker 下載後 resolveOtelWritePath，順序為標頭、環境變數、scope、組織註冊日。標頭看 version 大於等於 4、Python SDK 4.0.0 或 JavaScript SDK 5.0.0。前述都未命中才是 dual：observation 走 mergeAndWrite，trace 走 processEventBatch。直接寫入進 events 表。

## 核心模組

SecondaryOtelIngestionQueue 的 attempts 為 5。prepareOtelBatch 遮罩失敗會丟檔。超過 128 KiB 或有媒體候選才 extractOtelMedia。

processToEvent 組時間、輸入輸出、用量、成本與工具欄位。processToIngestionEvents 先讀 Redis 近十分鐘的 trace，再 filterRedundantShallowTraces。

優先權 1 讀 langfuse.observation.type：agent、tool、chain、retriever、guardrail、evaluator、generation、embedding、span、event。優先權 2 的 openinference.span.kind 把 LLM 映成 GENERATION。優先權 3 的 gen_ai.operation.name 把 chat、completion、text_completion、generate_content、generate 映成 GENERATION，embeddings 映成 EMBEDDING，invoke_agent 與 create_agent 映成 AGENT，execute_tool 映成 TOOL。模型名稱可落到 GENERATION，都未對上則 SPAN。這十種即 ObservationType。AI SDK agent span 可略過重複的 model、usage、cost。

withoutUnstorableTimestamps 把存不了的 DateTime64 改成 null。寫入與評估分開捕錯。

## 關鍵程式

packages/shared/src/server/otel/OtelIngestionProcessor.ts

```ts
  async publishToOtelIngestionQueue(resourceSpans: ResourceSpan[]) {
    const fileKey = `${env.LANGFUSE_S3_EVENT_UPLOAD_PREFIX}otel/${this.projectId}/${this.getCurrentTimePath()}/${randomUUID()}.json`;

    // Upload to S3
    await getS3EventStorageClient(
      env.LANGFUSE_S3_EVENT_UPLOAD_BUCKET,
    ).uploadJson(fileKey, resourceSpans as Record<string, unknown>[]);

    // Add queue job
    const queue = OtelIngestionQueue.getInstance({
      shardingKey: `${this.projectId}-${fileKey}`,
    });
```

worker/src/features/otel-ingestion/otelWrites.ts

```ts
export const productionRustOtelWrites = (): RustOtelWrites => ({
  uploadMedia: uploadMediaForTrace,
  linkMedia: linkMediaToTraceOrObservation,
  evalWrites: productionEvalWrites,
  writeEvent: ({ event }) =>
    ClickhouseWriter.getNativeInstance().addToQueue(
      TableName.EventsFull,
      event,
    ),
});
```

第一段把 span 放進物件儲存，佇列只留檔案鍵。第二段是 Rust 寫入，列進入 EventsFull。TypeScript 改走 writeEventRecord。

## 適用情境

適合已送 OTLP traces 的代理。README 列出 Collector、Python 與 JS/TS SDK、LangChain、LangGraph、OpenAI Agents、Claude Agent SDK、Pydantic AI、Google ADK、CrewAI、Mastra、Vercel AI SDK。可依 AGENT、TOOL、GENERATION 看延遲與成本。

自架用 Docker Compose 或 Helm。物件儲存、Redis、ClickHouse、Postgres 分開。同一 worker 可排評估。

## 限制

ee/、web/src/ee/、worker/src/ee/、packages/shared/src/server/ee/ 不在 MIT Expat，改走 ee/LICENSE。遮罩 import 在該路徑。GitHub spdx 為 NOASSERTION。README 仍稱核心 MIT。

未帶 version 4 而走 dual 時，註解寫可見延遲約十分鐘。組織截止要有日期且 NEXT_PUBLIC_LANGFUSE_CLOUD_REGION 有值；自架看 LANGFUSE_MIGRATION_V4_NATIVE_OTEL_BEHAVIOUR。舊 SDK 留在 dual，合成 root observation 只在該路徑產生。

整批 400 連合法 span 一起拒絕。壞 id 試滿六次才丟。解密失敗不重試。schema 失敗只彙總 warn。壞時間戳變 null。自架預設送 PostHog，不含 trace 原文，TELEMETRY_ENABLED=false 可關。
', 'https://github.com/langfuse/langfuse', timestamptz '2026-12-15 14:40:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Phoenix 以 OpenTelemetry 寫入 span 並評估', 'Phoenix 以 OpenTelemetry 送出 span，經 gRPC 或 REST 排隊後由 insert_span 落庫，並用 Evaluator 對單筆或表格打分。', '## 架構

Arize Phoenix 是可自建的 AI 觀測平台。README 列出追蹤、LLM 評估、資料集、實驗、Playground、prompt 管理、PXI 與 `/mcp`。追蹤用 OpenTelemetry，語意用 OpenInference。指令 `phoenix` 指向 `phoenix.server.main:main`；應用可只裝 otel、client 或 evals 子套件。

`register` 建立 `TracerProvider`，專案名寫進 resource：先 `PHOENIX_PROJECT`，其次 `PHOENIX_PROJECT_NAME`，否則 `default`。`batch` 預設 False，走 `SimpleSpanProcessor`；True 才改 `BatchSpanProcessor`。`auto_instrument=True` 載入 `openinference_instrumentor`，沒有就警告後跳過。未指定協定時，帶 path 的位址或 `app.phoenix.arize.com` 用 HTTP，裸 origin 用 gRPC。空 endpoint 讀 `PHOENIX_COLLECTOR_ENDPOINT`，否則 `http://localhost:6006`。HTTP 接 `/v1/traces`，gRPC 預設埠 `4317`。API key 變成 Bearer。`.env.phoenix` 須為本人擁有的一般檔。

gRPC `Servicer.Export` 從 resource 取專案名，在 thread pool 呼叫 `decode_otlp_span` 後 `enqueue_span`。REST `create_spans` 是 `POST /projects/{project_identifier}/spans`，成功 202。一批有重複或無效 span 就整批 400；佇列滿為 503。解碼用 hex 與 unix nano，以 `setdefault` 補 `gen_ai.*`，已有訊息命名空間則整組跳過。`insert_span` 在 PostgreSQL 把描述欄 NUL 換成 U+FFFD。`span_id` 衝突為 `DO_NOTHING` 並回 None；子 span 晚到時用遞迴 CTE 把錯誤數與 token 加到祖先。

## 核心模組

送出在 `packages/phoenix-otel` 的 `register` 與 HTTP、gRPC exporter。`decode_otlp_span` 把 OTLP 轉成內部 `Span`。`Export` 只解碼與排隊，`create_spans` 先整批驗證，`insert_span` 寫 span、trace 與 session；已刪除專案回 None。

`Evaluator.evaluate` 依 schema 或 `input_mapping` 重映射，缺一則丟 `ValueError`。`_traced_evaluate` 打 kind 為 `EVALUATOR` 的 span，trace id 寫進 `Score`。`ClassificationEvaluator._evaluate` 渲染 prompt 後呼叫 `generate_classifications`。只給標籤時分數為 None。LLM 需要 tool calling 或 structured output；`DecisionModel` 回標籤與機率。`evaluate_dataframe` 預設遇錯即停、重試 10 次。`ConcurrencyController` 約每 5 秒做 AIMD。`SpanEvaluations` 以 span id 接回 trace。

## 關鍵程式

`register` 依 `batch` 選擇處理器。

packages/phoenix-otel/src/phoenix/otel/otel.py

```python
    tracer_provider = TracerProvider(protocol=protocol, **tracer_provider_kwargs)
    span_processor: SpanProcessor
    if batch:
        span_processor = BatchSpanProcessor(endpoint=endpoint, headers=headers, protocol=protocol)
    else:
        span_processor = SimpleSpanProcessor(endpoint=endpoint, headers=headers, protocol=protocol)
    tracer_provider._set_default_processor(span_processor)
```

`Export` 逐筆解碼後排隊。

src/phoenix/server/grpc_server.py

```python
    async def Export(
        self,
        request: ExportTraceServiceRequest,
        context: RpcContext,
    ) -> ExportTraceServiceResponse:
        for resource_spans in request.resource_spans:
            project_name = get_project_name(resource_spans.resource.attributes)
            for scope_span in resource_spans.scope_spans:
                for otlp_span in scope_span.spans:
                    span = await run_in_threadpool(decode_otlp_span, otlp_span)
                    await self._enqueue_span(span, project_name)
        return ExportTraceServiceResponse()
```

## 適用情境

適合把 LLM、RAG 與 agent 執行留在自己的機器或叢集。README 列出 `phoenix serve`、Docker、Helm，以及 Railway、Render、Cloud Run、Azure 與 AWS。Azure 範本是純 HTTP，正式環境前面要加 TLS 代理。單筆用 `Evaluator.evaluate`，整表用 `evaluate_dataframe`，欄位不合先 `bind_evaluator`。編碼代理可接 `/mcp`，或執行 `npx @arizeai/phoenix-cli setup`。預設遙測不含 trace 與評估結果，設 `PHOENIX_TELEMETRY_ENABLED=false` 即關。

## 限制

LICENSE 是 Elastic License 2.0（ELv2），允許使用、複製、散佈與衍生，同時禁止做成代管服務供第三人使用一整組功能，也禁止規避 license key。GitHub API 的 `license.spdx_id` 是 `NOASSERTION`，`pyproject.toml` 寫 `Elastic-2.0`。README 註明部分程式受美國專利保護。

`requires-python` 為 `>=3.11, <3.16`。只有 PostgreSQL 替換描述欄 NUL；識別欄的 NUL 仍會被拒絕。`span_id` 衝突不更新舊列。REST 一批裡任一筆重複或無效就整批拒絕，gRPC `Export` 則解碼後即排隊。每次 `evaluate` 會再產生 evaluator span。同步批次遇錯預設停止。
', 'https://github.com/Arize-ai/phoenix', timestamptz '2026-12-15 14:45:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Kilo Code 編輯器代理的本機迴圈', 'VS Code 擴充套件拉起本機 kilo serve。SessionPrompt 依工具結果續跑、停止或壓縮，並用權限分開 code、plan、ask、debug。', '## 架構

Kilo Code 的編輯器代理分成擴充套件與本機伺服器。`ServerManager.getServer` 在工作區執行內建 CLI，參數是 `kilo serve --port 0`，並帶上 `KILO_CLIENT=vscode`、`KILO_ENABLE_QUESTION_TOOL=true`、`KILO_SERVER_PASSWORD` 與 `KILO_PARENT_PID`。`ServeCommand` 啟動 headless server：沒有密碼就警告未加保護，然後 `Server.listen`。伺服器依 `x-kilo-directory` 逐請求載入專案。父行程被硬殺時，`startParentWatchdog` 對自己送 `SIGTERM`。

README 寫 CLI 衍生自 OpenCode，可切換 Code、Plan、Ask、Debug。main 上的回合在 `SessionPrompt.run`：`while (true)` 累加 `step`，把工作階段標成 busy，用 `KiloSessionMessageOrder.latest` 取最後的使用者與助理訊息。助理已 `finish`、值不是 `tool-calls`、且沒有未結清工具時迴圈離開。`plan_exit` 完成後先 `askPlanFollowup`，只有 continue 才再呼叫模型。

## 核心模組

`agent.ts` 建表後由 `patchAgents` 改寫。上游 `build` 改名 `code`，並允許 `semantic_search`。`planGuard` 預設 deny，bash 唯讀，`edit` 只留計畫檔，`task` 拒絕 `general`。`askGuard` 預設 deny，開放讀取與搜尋並拒絕 `task`；`askEditGuard` 再設 `edit: deny`。唯讀模式不讓一般設定把執行權放大，要放行須寫 `agent.<name>.permission`。`debug` 允許 question、suggest 與 `plan_enter`。`explore` 的 bash 在使用者規則之後仍是唯讀。`orchestrator` 可派 `task`，但已 `deprecated`，bash 仍 deny。`disable` 的代理會刪掉。

`ToolRegistry` 內建 shell、read、glob、grep、edit、write、task、webfetch、todo、websearch、skill、apply_patch、plan。question 在 app、cli、desktop、vscode 加入；suggest 只給 cli 與 vscode。edit 與 apply_patch 依 `usePatch` 二選一。`execute` 是 Code Mode，網路受限的工作階段不提供。`SessionTools.resolve` 包成 AI SDK tool，先過 `GoalPolicy.available`，再跑 `tool.execute.before` 與 `SandboxPolicy.executeTool`。允許與拒絕經 `askPermission` 寫進工具 part。

`SessionProcessor.create` 在串流前 `snapshot.track`。`process` 只回 `compact`、`stop` 或 `continue`，並與 `offlineGuard` 賽跑。沒有父工作階段時的權限拒絕、問題被拒或建議被關，會依 `continue_loop_on_deny` 決定是否把回合標成 blocked 而回 stop。`malformedToolGuard` 判停時直接寫錯誤。最近三則工具名稱與輸入相同就詢問 `doom_loop`。溢位回 compact，外層用 `compactionAttempts` 限次數。請求超過 1_250_000 位元組先 `prune`。`agent.steps` 用盡時尾端改送 `MAX_STEPS_PROMPT`，要求只回文字。

## 關鍵程式

packages/opencode/src/session/processor.ts

```
            if (
              recentParts.length !== DOOM_LOOP_THRESHOLD ||
              !recentParts.every(
                (part) =>
                  part.type === "tool" &&
                  part.tool === value.name &&
                  part.state.status !== "pending" &&
                  JSON.stringify(part.state.input) === JSON.stringify(input),
              )
            ) {
              return
            }
```

packages/kilo-vscode/src/services/cli-backend/server-manager.ts

```
          KILO_SERVER_PASSWORD: password,
          // The CLI watches this PID and exits if the extension host is hard-killed without a
          // chance to run dispose(), so it is never orphaned. See parent-watchdog.ts.
          KILO_PARENT_PID: String(process.pid),
          KILO_CLIENT: "vscode",
          KILO_ENABLE_QUESTION_TOOL: "true",
          KILOCODE_FEATURE: "vscode-extension",
          ...indexingEnv,
          ...organizationEnv(this.context.workspaceState.get(WORKSPACE_ORGANIZATION_KEY)),
          KILO_APP_NAME: "kilo-code",
          KILO_EDITOR_NAME: vscode.env.appName,
          KILO_PLATFORM: "vscode",
```

## 適用情境

適合已在 VS Code 改專案，要代理讀寫、跑 shell、搜尋，並留下快照與 patch 的工作。`code` 依權限執行工具，`plan` 把修改收在計畫檔，`ask` 拒絕 edit，`debug` 做多步診斷，`task` 可派 `explore`。vscode 打開 question，模型能在迴圈裡發問。README 的 `kilo run --auto` 會自動核准提示，並要求只在受信任環境使用。

## 限制

預設萬用規則是 allow，`doom_loop`、工作區外目錄與 `.env` 才是 ask，所以 `code` 能跑 shell 與寫檔，除非規則或沙箱另限。`continue_loop_on_deny` 沒開時，權限拒絕、問題被拒或建議被關會結束該回合。`orchestrator` 已 deprecated。實驗旗標沒開時，clone、overview、lsp 與 context 工具不在表上。套件 README 寫 Apache License 2.0；根目錄 LICENSE、套件 LICENSE 與 GitHub `spdx_id` 都是 MIT。README 寫 main 不收新功能，新功能要送 v2。JetBrains 與雲端代理不在這次打開的迴圈檔裡。
', 'https://github.com/Kilo-Org/kilocode', timestamptz '2026-12-15 14:50:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'LibreChat 自架多供應商聊天後端', 'LibreChat 把聊天收成可恢復的 Agent 回合，再依 provider 對照表派到原生客戶端或 OpenAI 相容自訂端點。', '## 架構

`docker-compose.yml` 的 `api` 用 `registry.librechat.ai/librechat-ai/librechat-dev:latest`，埠 `${PORT}:${PORT}`。未設 `PORT` 時管理面板連 `http://api:3080`。Mongo `8.0.20` 以 `mongod --noauth` 聽 `mongodb://mongodb:27017/LibreChat`。Meilisearch `v1.35.1` 在 `http://meilisearch:7700`。`rag_api`（`librechat-rag-api-dev-lite`）使用 `pgvector/pgvector:0.8.0-pg15-trixie`。關閉寬限 75 秒。

`api/server/index.js` 把 `/api/agents` 交給先做 `requireJwtAuth` 的路由，`chat.js` 接 `POST /api/agents/chat`。`POST /resume` 寫在 `POST /:endpoint` 之前。斷線時 `GenerationJobManager` 留下 content parts，模型呼叫在 `initializeClient`。授權為 MIT。星數 48244。

## 核心模組

`packages/data-provider/src/schemas.ts` 的 `EModelEndpoint` 含 `openAI`、`azureOpenAI`、`google`、`anthropic`、`bedrock`、`custom`、`agents`。`agents` 是公開聊天端點。`Providers` 另有 `vertexai`、`deepseek`、`moonshot`、`openrouter`、`xai`。名單外的名稱到請求時才解析廠商。

`getProviderConfig`（`packages/api/src/endpoints/config/providers.ts`）依 `providerConfigMap` 派送：OpenAI 與 Azure 用 `initializeOpenAI`，Google 與 Vertex 用 `initializeGoogle`，Anthropic、Bedrock 各自一函式，xAI、DeepSeek、Moonshot、OpenRouter 用 `initializeCustom`。查無時先試小寫，再找自訂端點。命中後 `overrideProvider` 先是 `Providers.OPENAI`，只有 `provider: anthropic` 改走 `/v1/messages`。

`initializeCustom` 用 `extractEnvVariable` 展開 librechat.yaml 的金鑰與 base URL。使用者自備值來自 `getUserKeyValues`，自備 URL 要過 `validateEndpointURL`，且不轉送管理員標頭。非 Anthropic 走 `getOpenAIConfig`，`useLegacyContent` 為 true。

`fetchModels` 對自訂 Anthropic 先補 `/v1` 再打 `/models`，標頭用 `x-api-key`。名稱以 `ollama` 開頭才先打 Ollama API。Ollama、Lemonade、MLX、Bedrock 不能只靠主機辨識。對外端點要有 name、base URL、apiKey 與模型清單。

`initializeOpenAI` 讀 `OPENAI_API_KEY` 或 `AZURE_API_KEY`，反向代理是 `OPENAI_REVERSE_PROXY` 與 `AZURE_OPENAI_BASEURL`。Azure 用 `mapModelToAzureConfig` 依模型名選群組。`createInitializeClient` 套上授權後，`validateAgentModel` 只載入該 agent 的模型，再建立 `AgentClient`。`GET /api/models` 與 `GET /api/endpoints` 都要 JWT。

## 關鍵程式

packages/api/src/endpoints/config/providers.ts

```
export const providerConfigMap: Record<string, InitializeFn> = {
  [Providers.XAI]: initializeCustomWithReasoning,
  [Providers.DEEPSEEK]: initializeCustomWithReasoning,
  [Providers.MOONSHOT]: initializeCustomWithReasoning,
  [Providers.OPENROUTER]: initializeCustomWithReasoning,
  [Providers.VERTEXAI]: initializeGoogle,
  [EModelEndpoint.openAI]: initializeOpenAI,
  [EModelEndpoint.google]: initializeGoogle,
  [EModelEndpoint.bedrock]: initializeBedrock,
  [EModelEndpoint.azureOpenAI]: initializeOpenAI,
  [EModelEndpoint.anthropic]: initializeAnthropic,
};
```

packages/api/src/endpoints/config/providers.ts

```
  if (!getOptions && providerConfigMap[provider.toLowerCase()] != null) {
    overrideProvider = provider.toLowerCase();
    getOptions = providerConfigMap[overrideProvider];
  } else if (!getOptions) {
    customEndpointConfig = getCustomEndpointConfig({ endpoint: provider, appConfig });
    if (!customEndpointConfig) {
      throw new Error(`Provider ${provider} not supported`);
    }
    getOptions = initializeCustomWithReasoning;
    overrideProvider = Providers.OPENAI;
  }
```

## 適用情境

適合多家模型共用一套帳號，且回合會用工具、MCP、技能或子 agent。自訂端點有名稱、金鑰、base URL 與模型清單就進入 `initializeCustom`。README 寫登入可走 OAuth2、LDAP 或電子郵件，可恢復串流在單機可用，水平擴展要配 Redis。

## 限制

範例 Compose 的 Mongo 無驗證，pgvector 帳密寫死 `myuser` / `mypassword`，且 `api` 依賴 `rag_api`。未知 provider 會拋不支援；xAI、DeepSeek、Moonshot、OpenRouter 若沒有自訂端點設定，同樣不支援。缺欄位的端點不會被 `isServedCustomEndpoint` 提供。自備 URL 過不了 `allowedAddresses` 會被拒。大小寫兩筆同時命中就拋錯。`POST /api/agents/chat` 會先做模型驗證、工具、技能與 MCP，才建立 `AgentClient`。`chat.js` 把 `POST /` 註成 Public，父層已掛 `requireJwtAuth`。預設 `titleTiming` 是 `immediate`。
', 'https://github.com/LibreChat-AI/LibreChat', timestamptz '2026-12-15 14:55:00+00');
    getOptions = providerConfigMap[overrideProvider];
  } else if (!getOptions) {
    customEndpointConfig = getCustomEndpointConfig({ endpoint: provider, appConfig });
    if (!customEndpointConfig) {
      throw new Error(`Provider ${provider} not supported`);
    }
    getOptions = initializeCustomWithReasoning;
    overrideProvider = Providers.OPENAI;
  }
```

## 適用情境

適合把多家模型放在同一個有帳號的站，而且回合會用到工具、MCP 或子 agent。自訂端點具備名稱、金鑰、base URL 與模型清單，就會進入自訂初始化。上游若講 Anthropic 訊息格式，要寫 provider: anthropic。可恢復串流寫明單機可用，水平擴展要配 Redis。

## 限制

範例 Compose 的 Mongo 無驗證，pgvector 帳密寫死 myuser / mypassword，只做聊天也會帶上向量庫。對照表與自訂端點都找不到的 provider 會拋 Provider not supported。使用者自備 URL 過不了 allowedAddresses 會被拒絕。POST /api/agents/chat 會先做模型驗證、工具與 MCP，才建立 AgentClient。chat.js 把 POST / 註成 Public，父層已掛 requireJwtAuth。Ollama 探索看名稱是否以 ollama 開頭。預設 titleTiming 是 immediate，要等回合結束再取標題須設成 final。
', 'https://github.com/LibreChat-AI/LibreChat', timestamptz '2026-12-15 14:55:00+00');

COMMIT;
