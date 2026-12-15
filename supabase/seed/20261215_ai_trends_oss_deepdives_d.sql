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

COMMIT;
