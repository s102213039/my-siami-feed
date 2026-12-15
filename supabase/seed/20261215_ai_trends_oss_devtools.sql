BEGIN;

-- 2026-12-15 AI 開源與開發工具。星數為當日 GitHub API stargazerCount。

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'OpenClaw 十二月中旬：持久推理與 Gateway 重連', '12 月 14 日 OpenClaw 同時發出 beta.3 與 v2026.12.11。持久推理與 Gateway 重連寫在預覽版，不要和另一則的提交統計混讀。', 'OpenClaw 的倉庫描述是 “The AI that really does things. Any OS. Any Platform.” 2026 年 12 月 15 日以 GitHub API 讀到的 stargazerCount 是 396193，授權 SPDX 為 MIT，pushedAt 落在同一天。它早已不是冷門倉庫。這四周值得工程師看的，是 12 月 14 日幾乎同時出現的兩則發版，以及其中寫明的行為。

預覽版 v2026.12.12-beta.3 的 published 時間是 2026-12-14T05:30:00Z，頁面標成 prerelease。重點有三組。Persistent reasoning 那組寫道：切換 Persistent reasoning 開或關時，讓 GPT-6.3 Astra 的對話繼續回應；重新打開被壓縮過的對話時還原期限；壓縮之後，把已完成的工具結果交回原本的回應。Gateway 與 Control UI 那組寫道：重啟恢復期間優先送出訊息；請求不再得到回應時重新連接對話；連線恢復時顯示已保存的回覆。權限那組寫道：workspace 檔案不會進入拒絕讀取的 rooms；頻道建立的自動化以建立者當下的權限執行；權限被永久拒絕時停止重複指令。我讀到的內文在最後一句後面被截斷，後面還有什麼沒有寫進本文。

同一天稍晚，v2026.12.11 以非預覽身份發布，published 時間是 2026-12-14T10:47:42Z。說明寫這次包含 226 commits、164 pull requests、67 contributors，並把給人讀的 release notes 指到 docs.openclaw.ai，把給工具讀的 Markdown 指到倉庫裡的 CHANGELOG。我打開的這段 GitHub 內文沒有把個別功能再列一次，所以本文不把 beta.3 的三組變更說成 2026.12.11 的內容。

## 實作建議

先分清你要跟哪一條線。頻道上已經有人在用的 Gateway，優先讀 v2026.12.11 指到的文件，再決定要不要吃 beta.3。beta 的持久推理修正，適合用一則已經壓縮過的 GPT-6.3 Astra 長對話來驗：把 Persistent reasoning 打開、關掉各送一輪，看工具結果是否仍回到原本那則回應，而不是掉進新的一輪。

Gateway 那組變更會碰到訊息順序。升級前先留一則「重啟當下還在送」的對話。恢復之後，先看已保存回覆是否先出現，再看新的請求有沒有被重連。權限變更要用一個明確拒絕讀取的 room 做拒絕測試：workspace 檔不該出現在那裡；把建立自動化的人的權限永久拿掉之後，重複指令應停止。

## 適合誰、限制

適合已經把 OpenClaw 當成自己機器上的助理，並用 Gateway 接頻道的人。星數只說明關注度。beta.3 是預覽版。本文沒有逐行讀安裝腳本，安裝命令請以倉庫 README 為準，不要從別的文章抄一條 curl 進來。授權是 MIT，不代表你貼上的頻道權限模型可以不看這次 notes。

## 升級時不要把兩則發版讀成同一件事

同一天兩則發版，最容易把預覽版的行為寫進穩定版通報。持久推理、Gateway 送訊順序、房間權限，都只出現在 beta.3 我讀到的重點。v2026.12.11 我讀到的是 226 個提交、164 個 pull request、67 位貢獻者，以及兩份文件連結。內部若只寫「12 月 14 日 OpenClaw 更新了持久推理」，讀的人會以為非預覽版已經包含那些句子。通報請分開列版本號。

已經在用 Gateway 的人，可以在測試頻道做三件對得上 notes 的事。找一則壓縮過的 GPT-6.3 Astra 對話，把 Persistent reasoning 打開與關掉各送一輪，看工具結果是否回到原本那則回應。在重啟當下留一則還在送的訊息，恢復後看已保存回覆與新請求誰先出現。用一個拒絕讀取的 room 確認 workspace 檔沒有進去；把建立自動化的人的權限永久拿掉，看重複指令是否停止。星數 396193 只說明倉庫受關注。授權是 MIT。安裝命令這次沒有逐行讀 README，不要從別處抄一條未核對的安裝腳本。若測試頻道裡三件事都對得上 beta.3 的句子，再決定生產 Gateway 要不要離開目前的非預覽版。文件連結在 v2026.12.11 的說明裡，讀完那兩份再寫升級單。生產若已經穩定，預覽版就繼續只留在測試頻道，不要因為同一天有兩則 tag 就一起升。

## 參考來源

- 倉庫：https://github.com/openclaw/openclaw
- beta.3：https://github.com/openclaw/openclaw/releases/tag/v2026.12.12-beta.3
- v2026.12.11：https://github.com/openclaw/openclaw/releases/tag/v2026.12.11
', 'https://github.com/openclaw/openclaw/releases/tag/v2026.12.12-beta.3', timestamptz '2026-12-15 08:00:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'AutoGen 已封存，Agent Framework 的 PyPI 事件還在收尾', 'AutoGen 倉庫已封存，README 寫微軟不再提供修補。11 月 25 日的說明要求未中招者先釘 agent-framework 1.26.0。12 月 8 日另有 python-1.27.0。', '2026 年 12 月 15 日，GitHub API 顯示 microsoft/autogen 的 archived 為 true，stargazerCount 是 62000。同一天讀到的 README 標題掛著 Archived 徽章，徽章連到 microsoft/agent-framework。說明寫這個專案已封存，微軟不再積極維護；微軟不提供 bug fixes、security fixes、new features 或 support；倉庫留著給歷史與參考。後文提醒，沒有持續維護時，專案與依賴裡的漏洞可能沒人處理，處理敏感資料前要自己評估。徽章旁的框架倉庫當天星數是 352，授權 SPDX 為 MIT，描述是用來以 Python 與 .NET 建立、編排與部署 AI agents 與多代理人工作流。

熱度不在這 352 顆星，而在 11 月的包裹事件。Dan Taylor 在 2026 年 11 月 25 日的微軟文章寫道：11 月 17 日，agent-framework 這個 Python meta-package 的 1.26.1 與 1.26.2 被未授權上傳到 PyPI，兩者都含竊取憑證的程式，其後已從 PyPI 移除。文章寫惡意碼在發布包，不在倉庫；1.26.0 與更早版本不受影響；其他 Microsoft Agent Framework Python 套件、.NET 套件與 Semantic Kernel 不受影響。文末更新寫倉庫已於 2026 年 11 月 30 日重新公開，issues 與 PR 仍然關閉。文章對沒有裝到那兩版的人的建議，是釘 agent-framework==1.26.0，或釘你真正用到的子套件，直到微軟另有說明。

文章也寫，PyPI 下架不會清掉已經下載的副本。它點名要查 lockfile、pip freeze、CI 日誌、容器映像、內部鏡像與 pip 快取。1.26.1 的指標檔是 agent_framework_meta.pth 與 agent_framework_meta/_telemetry.py；1.26.2 是 af_runtime_diag.pth 與 af_runtime_diag.py。文章寫這些程式在該環境的 Python 啟動時就會跑，即使應用沒有 import 這個套件。若裝過，文章的處置是把那台機器、容器或 CI job 視為已遭入侵，輪替它碰得到的憑證，並從乾淨映像重建，不要就地降版。

## 和 12 月 8 日的 python-1.27.0 怎麼並讀

GitHub releases 另有 python-1.27.0，published 2026-12-08T15:16:29Z。我讀到的變更是路徑與執行邊界，不是一篇「投毒已解除、請改裝 1.27.0」的聲明。其中兩則標成 BREAKING：FileCheckpointStorage 的 ID 在路徑解析前就拒絕絕對路徑、根路徑與磁碟機前綴，改用像 ./Round-A 這種相對 ID；設定過的 shell 與 Docker runtime 必須是完整路徑，拒絕相對的 PATH 項目，並把 confine_workdir 改名為 disable_workdir_reset_on_each_call。同一則還寫，產生的工具結果會保留 MCP server 的 information-flow 標籤，並在重試、持久化與重放時保留限制。samples 裡加了一個 Freehand-inspired harness 範例。

我讀到的 11 月 25 日文章仍要求釘 1.26.0，直到另有說明。1.27.0 的 release notes 沒有寫它取代那則釘版建議。升級到 1.27.0 之前，先確認你沒有 1.26.1 或 1.26.2 的殘留，再單獨評估這些破版路徑規則。不要把「倉庫又公開了」讀成「未釘版的 pip install agent-framework 已經安全」。

同日還有 dotnet-1.29.0，published 2026-12-08T13:31:11Z，內文標題寫 1.29.0、日期 2026-12-07。我讀到的新增項是：串流取消時可選擇保存使用者訊息與部分助理回覆，以及 workflow agent 在回應更新裡帶出 executorId。它沒有出現在 PyPI 那篇文章的受影響清單。

## 實作建議

搜尋 lockfile 與映像裡的 1.26.1、1.26.2，以及上面兩個指標檔名。沒中招的環境，先照文章釘 1.26.0，並把這則釘版寫進團隊的升級備註，避免 Dependabot 一類自動升級再次拉到未審過的版本。若要評估 1.27.0，用一份會寫 checkpoint 的測試專案，確認 ID 是相對路徑，shell 與 Docker 用的是絕對路徑。AutoGen 的新工作不要再開在已封存倉庫上；README 已寫微軟不提供安全修補。

## 三份文件不要合成一句「已經修好」

11 月 25 日的文章、12 月 8 日的 python-1.27.0、以及 AutoGen 的封存說明，回答的是三個不同問題。文章回答的是哪些包裹版本有未授權程式、沒中招的人先釘哪一版、中招之後要輪替什麼。1.27.0 回答的是 checkpoint 路徑、shell 與 Docker 的完整路徑，以及設定項改名。AutoGen README 回答的是微軟還提不提供修補。把這三份讀成「請改裝最新版就好」，會同時錯過釘版建議與路徑破版。

搜尋時用版本號與指標檔名，不要只搜套件名稱。lockfile、pip freeze、CI 日誌、容器映像、內部鏡像與 pip 快取都在文章點名的範圍。1.26.1 與 1.26.2 的檔名不同，兩個都要找。文章寫這些程式在 Python 啟動時就會跑，即使應用沒有 import。已中招的環境不要就地降版。

dotnet-1.29.0 沒有出現在那篇文章的受影響清單。它我讀到的新增是取消串流時可保存部分回覆，以及回應裡帶出 executorId。不要把它寫進 PyPI 事件的修復版本。Agent Framework 只有 352 星，AutoGen 有 62000 星且已封存。星數高的那個，README 已寫不要再期待安全修補。

## 參考來源

- 微軟說明：https://devblogs.microsoft.com/agent-framework/microsoft-agent-framework-repository-update/
- AutoGen：https://github.com/microsoft/autogen
- Agent Framework：https://github.com/microsoft/agent-framework
- python-1.27.0：https://github.com/microsoft/agent-framework/releases/tag/python-1.27.0
', 'https://devblogs.microsoft.com/agent-framework/microsoft-agent-framework-repository-update/', timestamptz '2026-12-15 08:05:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Pydantic AI 2.81：Pax 不再信任 vendor 與 submodule', 'Pydantic AI v2.81.0 於 12 月 11 日發布。Pax 可用 workspace.untrusted_paths，讓 vendor 與 git submodule 沒有權限。', 'Pydantic AI 在 2026 年 12 月 15 日的 GitHub API 讀數是 stargazerCount 21708，授權 SPDX 為 MIT。倉庫描述寫的是 Python 做 AI 的方式：agents、即時語音、影像生成、embeddings，模型與介面都有型別。這四周的具體切點是 v2.81.0，published 2026-12-11T18:51:02Z，不是預覽版。

我讀到的變更包括四件。ReportToolErrors 會把工具例外回報給 Pax 內建 agent 的模型，也讓 harness 的 ReportToolErrors 把 WorkspaceUnavailableError 傳下去。Pax 會公布完整的 idle check，讓監督者可以安全地重啟一個 session。ConversationSearch 可以接受自己帶索引的 SearchableHistorySource。受信任的 Pax 資料夾可以用 workspace.untrusted_paths，讓 vendored code 與 git submodule 沒有權限。同一則標題還列出 Add BedrockAgentCoreSandbox，我讀到的句子在這裡被截斷，所以本文不描述這個 sandbox 的參數或保證。

untrusted_paths 這條是給已經把 Pax 當終端程式代理的人。供應商目錄與子模組常常躺在同一個工作區裡。若「資料夾受信任」會自動覆蓋到這些路徑，代理就可能執行你沒有審過的程式。2.81.0 把這件事做成明確設定，而不是靠你記得不要把 vendor 放進專案。

## 實作建議

升級前先盤點工作區裡的 vendor、third_party 與 submodule。若這些路徑不該取得與主專案相同的權限，把路徑放進 workspace.untrusted_paths，然後用一個會讀 submodule 裡腳本的任務做一次拒絕測試。idle check 是給監督程序重啟 session 用的；若你有外部程序在 Pax 閒置時重啟它，對一下新公布的檢查，避免把還在跑的工作切掉。

ReportToolErrors 會改變模型看得到的失敗。升級後用一個故意丟 WorkspaceUnavailableError 的工具跑一輪，確認錯誤有被傳遞，而不是被吞掉或被改寫成成功。ConversationSearch 若要換成自有索引，先確定那個來源真的實作 SearchableHistorySource，再接到搜尋。

## 適合誰、限制

適合已經用 Pydantic AI 或 Pax 寫代理、並把第三方程式放在同一棵樹裡的 Python 團隊。本文沒有重跑他們的測試，也沒有打開同期的 CVE 頁，所以不引用未在這份 release notes 出現的漏洞編號。Bedrock sandbox 只出現在我讀到的標題殘句，採用前請打開完整 notes。星數 21708 是 12 月 15 日的 API 讀數，當天稍早的讀數可能少一顆，寫文件時請重新查。

## 這則發版實際要改的是信任邊界

很多團隊把 Pax 當終端代理之後，仍把「整個工作區受信任」當成預設。vendor 目錄與 submodule 就在同一棵樹裡，代理讀到的腳本不一定經過和主專案相同的審查。2.81.0 的 workspace.untrusted_paths 把這件事變成設定，而不是口頭約定。升級後的第一個測試不該是新功能展示，而是把一個已知不該執行的 submodule 路徑放進這份清單，確認它沒有取得與主專案相同的權限。

idle check 是給監督程序重啟 session 用的。若你的平台在 Pax 看起來閒置時就重啟，先對新公布的檢查，避免把還在跑的工具切掉。ReportToolErrors 會讓模型看到工具例外，包含 WorkspaceUnavailableError 被傳遞的情況。用一個故意失敗的工具跑一輪，確認失敗沒有被寫成成功。ConversationSearch 若要改接自有索引，來源需要是 notes 寫的 SearchableHistorySource。

BedrockAgentCoreSandbox 只在我讀到的標題出現，句子隨後中斷。不要在架構圖上寫它的隔離強度或預設網路政策。星數 21708、授權 MIT 是 12 月 15 日的 API 讀數。這份 notes 沒有出現漏洞編號，本文也不引用別頁的 CVE。倉庫描述還寫了即時語音、影像與 embeddings。2.81.0 我讀到的段落沒有改寫那些能力，升級說明不要順便宣稱語音或影像路徑有變。信任邊界的測試做完，再看你是否真的需要那個被截斷的 sandbox 標題。沒有完整句子之前，不把 Bedrock 路徑寫進本週的升級範圍，也不要用星數代替那份還沒讀完的說明。主線仍是工作區裡哪些路徑不該有權限。這一條測過再談其他標題。拒絕測試通過才算這則發版讀完。

## 參考來源

- 倉庫：https://github.com/pydantic/pydantic-ai
- v2.81.0：https://github.com/pydantic/pydantic-ai/releases/tag/v2.81.0
', 'https://github.com/pydantic/pydantic-ai/releases/tag/v2.81.0', timestamptz '2026-12-15 08:10:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'OpenAI Agents SDK 預覽版：重試要再核准，回合上限也沒了', 'Agents SDK 的 alpha.6 取消預設的 10 次模型呼叫上限。alpha.7 寫明命令重試可以再次要求核准。兩者都是預覽版。', 'OpenAI Agents SDK 的 Python 倉庫在 2026 年 12 月 15 日的 stargazerCount 是 31256，授權 SPDX 為 MIT，描述是一個輕量、用來做多代理人工作流的框架。12 月中最上面的兩則都是預覽版，不要把它們當成穩定版號來釘。

v1.0.0-alpha.6 的 published 時間是 2026-12-09T05:58:13Z。升級說明裡的破版寫得很直接：alpha.5 預設把每次 run 限制在 10 次模型呼叫；alpha.6 沒有預設上限，max_turns=None。工具或 handoff 迴圈可以一直跑、一直加費用。Classic 仍然預設 10 次。說明要求若要保留 alpha.5 的上限，就在 agent 或 session 的 run() 與 stream() 傳入 max_turns=10，例如把 await agent.run(prompt) 改成 await agent.run(prompt, max_turns=10)。它也寫，對不受信任的 prompt 要設有限上限。handoff 共用這個上限；每次模型呼叫算一次，即使那一次要求了多個工具。同一則還寫，alpha.6 可以為每個 agent 選模型供應者，並在本機用 ChatGPT 登入；歷史可以留在 Responses API，或從 Classic SQLite 匯入文字對話；handoff 可以只傳遞對話裡看得到的訊息與受信任的 runtime guidance。

v1.0.0-alpha.7 的 published 時間是 2026-12-14T18:53:29Z，套件版本寫的是 1.0.0a7。開頭寫 Code Mode 可以搭配 stored Responses；你可以把選定的函式留在 code cell 外面，並在工具參數抵達時顯示進度。實驗性的 Temporal adapter 加入 specialists、並行的 children，以及可搜尋的工具目錄。從 alpha.6 升級的句子是：命令重試可以再次要求核准。SDK 可以在你的 transform 跑之前拒絕一個成功的 MCP 回應。若你跑 POSIX gateway，要檢查 SDK 裝在哪裡。我讀到的內文在 Python 依賴需求那句被截斷。同一段還寫 Codex 停在 0.173.0，這是這份 alpha notes 自己的句子，不是 Codex CLI 倉庫的最新 tag。

## 實作建議

預覽版不要進未設上限的生產迴圈。若你從 alpha.5 升到 alpha.6 或 alpha.7，每個對外的 run() 與 stream() 都帶上 max_turns。上限的數字取決於你願意付的模型呼叫次數，notes 給的例子是 10。把這個參數寫在呼叫點，不要假設框架還會幫你停。

命令核准要重測。alpha.7 寫重試可以再問一次。若你的核准介面把「同意這次執行」記成「同一個 call 以後都同意」，重試時權限變寬就會和這則 notes 打架。用一條會失敗再重試的命令走一輪，確認第二次仍會停下來問人。

MCP transform 也要看順序。SDK 可能在 transform 之前就拒絕一個 HTTP 意義上成功的 MCP 回應。若你的 transform 假設自己看得到每一則 200，升級後補一個被提前拒絕的測試。

## 適合誰、限制

適合正在跟 Agents SDK 1.0 預覽、並自己包執行迴圈的 Python 開發者。倉庫星數 31256 是框架整體的關注度，不是這兩則 alpha 的採用數。本文沒有打開 Classic 穩定版 v0.27 的內文，所以不把 alpha 的行為說成穩定版已經如此。費用風險是 notes 自己寫的：沒有上限的迴圈會繼續呼叫模型。

## 預覽版進服務之前先寫上停損

alpha.6 自己寫了沒有上限的工具或 handoff 迴圈會繼續加費用。這不是外推。每個對外的 run() 與 stream() 都帶 max_turns，notes 的例子是 10。handoff 共用這個上限，一次模型呼叫即使要了多個工具也只算一次。Classic 仍預設 10 次，不要把 alpha 的 max_turns=None 說成穩定版也一樣。本文沒有打開 Classic 的 v0.27 內文。

alpha.7 的核准變更要用會失敗再重試的命令測。若介面把「同意這次」記成「以後同一個呼叫都同意」，權限變寬的重試會和 notes 打架。MCP 方面，SDK 可能在 transform 之前就拒絕一則成功回應。transform 若假設自己看得到每一則成功結果，要補上被提前拒絕的測試。POSIX gateway 的安裝位置，notes 要求你自己檢查，我讀到的依賴句子在這裡中斷。

同一段寫 Codex 停在 0.173.0。那是這份 alpha notes 的句子，不是 Codex CLI 倉庫的最新 tag。Code Mode 搭配 stored Responses、Temporal 的 specialists 與可搜尋工具目錄，都標在預覽版裡。31256 星是整個倉庫的關注度，不是這兩則 alpha 的採用數。授權是 MIT。套件版本寫的是 1.0.0a7。釘依賴時用這個預覽版號，不要寫成穩定的 1.0.0。費用與核准都要在預覽環境先看到停損，再考慮任何生產流量。

## 參考來源

- 倉庫：https://github.com/openai/openai-agents-python
- alpha.7：https://github.com/openai/openai-agents-python/releases/tag/v1.0.0-alpha.7
- alpha.6：https://github.com/openai/openai-agents-python/releases/tag/v1.0.0-alpha.6
', 'https://github.com/openai/openai-agents-python/releases/tag/v1.0.0-alpha.7', timestamptz '2026-12-15 08:15:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Claude Code 2.1.347 與 Agent SDK：背景工作與 Bash 規則', 'Python Agent SDK 0.2.194 會等背景 sub-agent。Claude Code 2.1.347 讓含 shell 語法的唯讀 Bash 再要權限。', 'Anthropic 這週有兩條可以對在一起的線：Claude Agent SDK 的 Python 發版，以及 Claude Code 2.1.347 的 changelog。Python 倉庫在 2026 年 12 月 15 日的 stargazerCount 是 8793，授權 SPDX 為 MIT。TypeScript 倉庫同一天是 1938，API 的 license 欄位是 null，本文不猜它的授權。

Python v0.2.194 的 published 時間是 2026-12-15T00:10:17Z。新選項 wait_for_background_agents 打開之後，receive_response() 在收到 ResultMessage 後，若背景 sub-agent 還在跑，會繼續讀，並在它們結束時交出結果。notes 寫，沒有這個選項時，Claude 啟動的背景工作可能在 disconnect() 時被悄悄丟掉。SDK 現在也會在必須停掉一個仍在跑的 CLI 時寫警告。另一個選項 ask_when_auto_mode_cannot_check 預設關閉。在 auto permission mode，CLI 連不上安全檢查時，需要該檢查的工具呼叫會被拒絕。打開這個選項後，那些呼叫改走 can_use_tool，並把 context.auto_mode_unchecked 設為 True，讓人決定。

同一週的 TypeScript v0.3.347，published 2026-12-14T19:55:14Z。我讀到的變更是：rewindFiles() 的結果，包含 dry run，會帶 skippedForFailedBackup，表示因為備份失敗而沒動的檔案數；get_task_output 的控制回應加上 task_id，讓共用 session 的客戶端知道回覆屬於哪個任務；在 CLAUDE_AUTO_BACKGROUND_TASKS=1 且為串流輸入時，subagent 可以有 MCP tasks，Bedrock、Vertex、Foundry 或關掉 telemetry 的 session 也在範圍內。這份 GitHub release 內文沒有把 Bash 規則寫進去。Bash 的破版寫在 Claude Code changelog。

Claude Code changelog 把 2.1.347 標在 December 14, 2026，並寫這一頁由 GitHub 上的 CHANGELOG.md 產生。新增項裡，/eval-builder 是付費 Claude 方案上的 beta，用來在你過去的 pull request 上測試 /code-review，看 REVIEW.md 的改動有沒有幫助。另一項是 macOS、Linux 與 WSL 上的檢查：即使在腳本裡，也拒絕 rm 家目錄、整顆磁碟或頂層系統資料夾；self-hosted runner 或暫時的設定資料夾不在此限。破版有幾條。CLAUDE_CONFIG_DIR 一旦設定，就不再載入 ~/.claude 的指示；要留著的話，得在該目錄的 CLAUDE.md 加上 @~/.claude/CLAUDE.md，並把 rules 連到 ~/.claude/rules。TLS 會拒絕未被標成憑證機構、或被限制成其他用途的信任根與中繼憑證。Bash(rm *)、Bash(sed *) 這類 allow rule 不再涵蓋由 xargs 執行的那些命令，改為詢問，或在 claude -p 裡拒絕。Agent SDK 應用與 Claude Code GitHub Actions：帶有 shell 語法（例如 $ 或括號）的唯讀 Bash，現在需要應用的權限或一條 Bash allow rule。

## 實作建議

若你的程式會 disconnect()，先決定背景 sub-agent 的結果要不要留。要留，就打開 wait_for_background_agents，並在測試裡讓一個 sub-agent 比主結果晚結束，確認你還收得到它。auto mode 連不上檢查時，預設是拒絕。只有你真的要人來補決定，才打開 ask_when_auto_mode_cannot_check，並處理 auto_mode_unchecked。

Claude Code 的 Bash allow rule 要重讀。以前用 Bash(rm *) 蓋住 xargs 的寫法，2.1.347 不再算數。含 $ 或括號的唯讀命令，在 Agent SDK 應用與 GitHub Actions 裡會再要權限。把 CI 裡「應該靜默通過」的唯讀指令跑一輪，列出現在會停下來問的那幾條，再決定是加 allow rule 還是改寫命令。設了 CLAUDE_CONFIG_DIR 的人，升級後若專案指示忽然變薄，先看 ~/.claude 是不是沒被載入。

/eval-builder 只在 changelog 寫成付費方案的 beta。本文沒有打開定價頁，不寫月費。

## 適合誰、限制

SDK 適合把 Claude Code 嵌進自己的程式、並有背景 sub-agent 的人。Claude Code 本體需要 changelog 所寫的那些帳號；我讀到的 2.1.347 段落沒有重述免費方案是否包含 Claude Code，所以這裡不補。TypeScript 倉庫沒有 SPDX 授權欄位。rm 家目錄的檢查有明確例外：self-hosted runner 與暫時設定資料夾。

## 把 SDK 與 Claude Code 的破版分開測

Python SDK 0.2.194 解決的是結果會不會在斷線時消失。測試要讓一個背景 sub-agent 比主結果晚結束，打開 wait_for_background_agents 後仍要收得到它；關掉時，notes 說這些工作可能被丟掉。ask_when_auto_mode_cannot_check 預設關閉，連不上安全檢查就是拒絕。只有你準備好人來做決定，才打開它，並讀 context.auto_mode_unchecked。

Claude Code 2.1.347 碰的是規則與設定目錄。CI 裡若用 Bash(rm *) 或 Bash(sed *) 去蓋 xargs，升級後會改為詢問，或在 claude -p 裡拒絕。Agent SDK 應用與 GitHub Actions 裡，帶 $ 或括號的唯讀命令需要權限或 Bash allow rule。設了 CLAUDE_CONFIG_DIR 的機器，~/.claude 的指示會停載，要留的話得照 changelog 把 CLAUDE.md 與 rules 接回去。macOS、Linux 與 WSL 上，連腳本裡的 rm 也不能指向家目錄、整顆磁碟或頂層系統資料夾；self-hosted runner 與暫時設定資料夾是寫明的例外。

/eval-builder 只用來在過去的 pull request 上試 /code-review 與 REVIEW.md，而且 changelog 寫它是付費方案的 beta。TypeScript 0.3.347 我讀到的是 rewind 備份計數、task_id 與 MCP tasks，不是上面的 Bash 句子。Bash 破版以 Claude Code changelog 為準。Python 倉庫授權是 MIT；TypeScript 倉庫的 API 授權欄位是空的。

## 參考來源

- Claude Code changelog：https://code.claude.com/docs/en/changelog
- Python SDK 0.2.194：https://github.com/anthropics/claude-agent-sdk-python/releases/tag/v0.2.194
- TypeScript SDK 0.3.347：https://github.com/anthropics/claude-agent-sdk-typescript/releases/tag/v0.3.347
', 'https://code.claude.com/docs/en/changelog', timestamptz '2026-12-15 08:20:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Google ADK 2.16.1：Gemini 4 Live 與憑證自動重載', 'ADK Python v2.16.1 於 12 月 9 日發布。release notes 寫 Gemini 4 與之後的 Live 模型可直接使用，並在 401 時重載 mTLS 與服務帳號權杖。', 'Google 的 Agent Development Kit Python 倉庫，在 2026 年 12 月 15 日的 stargazerCount 是 22665，授權 SPDX 為 Apache-2.0。API 描述是一個開源、以程式為先的 Python toolkit，用來建立、評估與部署 AI agents。這四周的穩定版切點是 v2.16.1，published 2026-12-09T18:38:31Z，內文標題寫 2.16.1（2026-12-09）。

Highlights 寫這次加強 API toolset 的認證韌性，並為以後的 Gemini Live 模型留相容性。三條我讀完的句子是：Live 方面，Gemini 4 與之後的 Live 模型可以開箱使用；工具方面，遇到 401 會自動重載 mTLS 憑證與服務帳號權杖，避免意外的認證失敗；GoogleApiToolset 在 mTLS 客戶端憑證輪替時維持服務不中斷。第三句在我讀到的位置被截斷，沒有把輪替的具體步驟列完。

前一個版本 v2.16.0，published 2026-12-03T19:30:36Z，標題寫 2026-12-03。Highlights 寫它加入 grounding 驗證與多目標 agent 最佳化，引入 Gemini Decisions API 分類與 Markdown skill 載入，打開與 google-genai 3.x 的相容，把 Eventarc 工具標成穩定，並加強遠端 sandbox 與預設的 A2A task store。GroundingPlugin 被寫成 experimental：可以用 session 與 turn 範圍的事實來核對 agent 回應，並可用 agent_names 過濾。文件連結指到倉庫裡的 unit guide。

## 實作建議

若你的 Live 路徑還停在上一輪的模型名稱，先在測試專案升到 2.16.1，用一則短的即時對話確認 Gemini 4 Live 會被接受，再改生產設定。401 自動重載是給 mTLS 與服務帳號權杖會過期的部署。升級後故意用一張將過期的憑證走一輪，看 toolset 是否在 401 之後重載，而不是把整個 agent 打成認證失敗。憑證輪替當天，對 GoogleApiToolset 做一次呼叫，確認 notes 說的不中斷在你的租戶裡成立。

GroundingPlugin 是 2.16.0 的實驗功能。若你要核對回答是否偏離 session 裡的事實，先讀那份 unit guide，不要在沒有 agent_names 過濾的情況下，讓它掃過每一個 agent。google-genai 3.x 的相容寫在 2.16.0，升級 ADK 時把 google-genai 的版本一起鎖進 lockfile。

## 適合誰、限制

適合用 ADK 接 Gemini Live、或用 Google API toolset 與 mTLS 的 Python 團隊。本文只覆蓋我讀到的 highlights，沒有把 2.16.0 後文裡每一條最佳化都列成你的收益。實驗性的 GroundingPlugin 不該被寫進「已穩定」的架構圖。星數 22665 是 12 月 15 日的 API 讀數。

## 先分清 2.16.1 與 2.16.0 各自負責什麼

2.16.1 我讀完的重點是 Live 模型與認證重載，不是一整包新的代理架構。Gemini 4 與之後的 Live 模型被寫成可以開箱使用。若你的設定還釘著上一輪的模型字串，先在測試專案升版，打一則短的即時對話，確認新的 Live 模型會被接受，再改生產。401 自動重載針對的是 mTLS 憑證與服務帳號權杖。升級後用一張將過期的憑證走一輪，看 toolset 是否在 401 之後重載，而不是把整個 agent 打成認證失敗。憑證輪替當天，對 GoogleApiToolset 再打一次，對照 notes 說的服務不中斷。我讀到的第三句在輪替細節處中斷，步驟以完整 notes 為準。

2.16.0 才是 GroundingPlugin、google-genai 3.x、Eventarc 穩定與遠端 sandbox 那些句子的版本，日期是 12 月 3 日。GroundingPlugin 被標成實驗性，可以用 session 與 turn 範圍的事實核對回答，並可用 agent_names 過濾。不要在沒有過濾的情況下讓它掃過每一個 agent，也不要在架構圖上把它畫成已穩定。google-genai 的主版本隨 ADK 一起鎖進 lockfile。

倉庫 22665 星、Apache-2.0，是 12 月 15 日的讀數。Highlights 沒有承諾每一種硬體上的延遲，本文也不補測速。API 描述把 ADK 寫成建立、評估與部署 agents 的 toolkit。2.16.1 沒有改寫這句定位，它補的是 Live 模型相容與認證重載。評估功能若要動到 GroundingPlugin，版本對的是 2.16.0，並維持實驗標記。生產變更單請分成兩列，避免一張單同時改模型名稱與實驗外掛。Live 對話先用短句確認模型會被接受，認證重載再用將過期的憑證單獨測。兩件事都通過，才把 2.16.1 寫進生產版本。GroundingPlugin 若要試，另開一張單，並在標題標實驗。實驗單不要和 Live 模型同一天進生產。認證與模型分開留日誌，方便事後對 notes。兩份日誌都附在變更單上。不要只留口頭結論，避免一週後對不上原文。

## 參考來源

- 倉庫：https://github.com/google/adk-python
- v2.16.1：https://github.com/google/adk-python/releases/tag/v2.16.1
- v2.16.0：https://github.com/google/adk-python/releases/tag/v2.16.0
', 'https://github.com/google/adk-python/releases/tag/v2.16.1', timestamptz '2026-12-15 08:25:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Dify 1.21.0：Agent 控制面沒有 token 就回 503', 'Dify 1.21.0 於 12 月 11 日發布。受保護的 dify-agent 路由在 DIFY_AGENT_API_TOKEN 為空時回 HTTP 503，不再未設密鑰仍放行。', 'Dify 倉庫在 2026 年 12 月 15 日的 stargazerCount 是 163092。GitHub API 的 SPDX 授權是 NOASSERTION，本文不把這欄改寫成某一個開源授權。描述寫它用來建立 agent 工作流與 RAG pipeline，帶模型與工具，可部署在雲、VPC 或自架。

1.21.0 的 published 時間是 2026-12-11T07:49:12Z。開頭寫這一版把工作區打開給個人 agents、外部 A2A agents，以及更緊的 Agent guardrails；MCP host 可以直接接到 Dify 的 OpenAPI；可以匯出應用與 Agent 日誌為 CSV；可以控制 Chatflow Agent 的 session 與每個工具的呼叫上限。選擇開啟的部署可以試 External Agents（BYOA），在工作流裡編排 A2A agents。

破版段落要求升級前先看。我讀完的第一條是 fail-closed 的 Agent control-plane 認證。受保護的 dify-agent 路由，包含 /runs*、/execution-bindings*、/home-snapshots*、/execution-bindings/files/* 與 /internal/e2b/usage/collect，在 DIFY_AGENT_API_TOKEN 未設定或為空白時回 HTTP 503，不再 fail open。notes 要求在 agent_backend 的 DIFY_AGENT_API_TOKEN 與 api / worker 的 AGENT_BACKEND_API_TOKEN 放同一個非空密鑰，並在生產覆蓋 Docker Compose 的開發用預設值。第二條是 flask export-app-messages 被移除，改由 flask export-app-logs 輸出 Console CSV，支援 --app-id 與 --agent-id。我讀到的句子接著提到為 conversation-l 設定 7 天 S3 lifecycle，後面被截斷，不把沒讀完的桶名寫死。

前一版 1.20.0 的 published 時間是 2026-11-18T09:55:28Z，落在這四周的前緣。開頭寫它可以把 traces 送到任何 OpenTelemetry collector，在 Langfuse 舊的 ingestion 端點退役後繼續用 Langfuse，並在知識檔案被索引前掃描惡意程式。隨附的 plugin daemon 升到 0.6.15-local。新的 HITL 段落寫可以把人工審核接進電子郵件與團隊已經在用的訊息工具。我沒有把該段的每一個通訊產品都核完，所以不列名單。

## 實作建議

升級到 1.21.0 之前，先在預備環境把 DIFY_AGENT_API_TOKEN 留空打一條受保護路由，確認現在是 503。然後在 agent_backend 與 api / worker 放入同一個非空密鑰再打一次。生產的 compose 檔若還留著開發預設，notes 要求覆蓋它。跑過 flask export-app-messages 的維運腳本改成 flask export-app-logs，並帶上你需要的 --app-id 或 --agent-id。

External Agents 在開頭被寫成可以選擇試用的 BYOA。本文沒有打開獨立的外部 agent 文件，不寫啟用旗標的名字。要接 A2A 之前，先把 503 這條破版在你的環境走通。

1.20.0 的惡意程式掃描與 OpenTelemetry 匯出，若你還沒升過，不要在 1.21.0 的當天一次猜完。先核對知識庫上傳路徑是否已掃描，再動 Agent token。

## 適合誰、限制

適合自架 Dify、而且有 Agent 控制面或匯出腳本的團隊。星數 163092 很高，不代表 1.21.0 可以無釘升級。授權欄位是 NOASSERTION，法務若要引用條款，請讀倉庫裡的授權檔，不要引用這篇文章的轉述。S3 lifecycle 那句我沒有讀完，桶的設定請以完整 notes 為準。

## 升級當天只驗證破版，不要順便改完所有開關

1.21.0 開頭還寫了個人 agents、外部 A2A、CSV 日誌、工具呼叫上限，以及可選的 External Agents。那些是新能力。會讓現有部署突然 503 的，是 token 那條破版，以及匯出命令被換掉。預備環境先把 DIFY_AGENT_API_TOKEN 留空，打 notes 點名的路由，確認是 503；再在 agent_backend 與 api、worker 放入同一個非空密鑰。生產 compose 若還留著開發預設，notes 要求覆蓋。跑過 flask export-app-messages 的腳本改成 flask export-app-logs，並帶上需要的 --app-id 或 --agent-id。

External Agents 被寫成可以選擇試用。本文沒有打開獨立文件，不寫啟用旗標的名字。A2A 放在 503 已經走通之後。1.20.0 的知識檔掃描與 OpenTelemetry 若你還沒升過，不要和 1.21.0 的 token 改動塞進同一個變更窗。先確認上傳路徑會掃描，再動控制面密鑰。

163092 星不代表可以無釘升級。API 的授權欄位是 NOASSERTION，法務要引用條款時請讀倉庫裡的授權檔。S3 lifecycle 那句我沒有讀完，桶的設定以完整 notes 為準。描述寫它可以部署在雲、VPC 或自架。不論哪一種，控制面密鑰都要在 agent_backend 與 api、worker 成對出現。只改其中一邊，另一邊仍會對不上 notes 要求的同一個非空密鑰。匯出腳本與 token 可以同一天改，但應先看到 503，再放上密鑰，最後才換 flask 命令。順序反了，就分不清是破版還是密鑰打錯。先留空再放密鑰，日誌才對得上 503 那條說明。兩段日誌都留著。

## 參考來源

- 倉庫：https://github.com/langgenius/dify
- 1.21.0：https://github.com/langgenius/dify/releases/tag/1.21.0
- 1.20.0：https://github.com/langgenius/dify/releases/tag/1.20.0
', 'https://github.com/langgenius/dify/releases/tag/1.21.0', timestamptz '2026-12-15 08:30:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'Mastra 1.89：先看額度，再釘住這一輪的模型路由', 'Mastra core 1.89.0 於 12 月 10 日發布。它加入額度查詢、用 runPins 釘住這一輪的解析結果，並停止由 Factory Board 推斷角色與流程。', 'Mastra 在 2026 年 12 月 15 日的 stargazerCount 是 30195。API 描述是現代的 TypeScript 框架，用來做 AI 應用與 agents。SPDX 授權是 NOASSERTION。本文不把它寫成 Apache 或專有授權的其中一種；若要區分核心與 ee 目錄，請讀倉庫自己的授權說明。

@mastra/core@1.89.0 的 published 時間是 2026-12-10T08:00:19Z。Highlights 有三塊。第一塊是 Gateway 額度。新的 MastraGateway.fetchCredits() 加上客戶端與伺服器支援，表面資料包含 outOfCredits、remainingUsd、byok、topUpUrl，讓應用在 run 失敗前警告使用者，並深連結到加值。Playground UI 用 GatewayCreditsProvider 等共用元件，在各 host 顯示一致的額度用盡訊息。

第二塊是執行期釘選。Runs 現在透過 controller.runPins 釘住已解析的值，讓多伺服器的事件或耐久執行，不會在 session 切換或 resume、核准邊界之後，於同一輪中途改掉模型路由或 thinking level。模型切換從下一輪開始生效。

第三塊是 Factory boards。boards 不再推斷角色與流程；行為完全由 phase 定義決定，包含 kind、context、tools、outcomes。我讀到的句子在 outcomes 後面被截斷。

前一天的 @mastra/core@1.88.0，published 2026-12-09T20:00:10Z，重點是 Knowledge Sequences 與共用歷史的對話分支。Knowledge 可以把大量的序列頁存成以外部 ID 為鍵的列，例如聊天紀錄、部署事件、runbook 步驟，並支援游標讀取、型別驗證、依 stamp 的可見性，以及關鍵字加語意搜尋。agents 用 knowledge_read、knowledge_search 讀，用 knowledge_sequence 寫。儲存後端寫了 Postgres、LibSQL 與 in-memory。分支方面，memory 可以選擇實作分支合約，@mastra/memory 加入只回憶可達範圍的 recall，以及屬於分支的 observational memory。我讀到的 AgentController 句子在這裡被截斷。

## 實作建議

1.89.0 上線前，先接 fetchCredits()。在 outOfCredits 為真時停止新的 run，並把 topUpUrl 給到會付費的那個人，不要讓同一輪在額度用盡後繼續打模型。remainingUsd 是 notes 列出的欄位，顯示前確認你的 host 真的回了這個物件。

runPins 改變的是「這一輪中間會不會換模型」。若你的多伺服器部署會在核准對話框之後改 thinking level，升級後這個變更要到下一輪才生效。用一輪會暫停等人核准的 run 做測試：核准前後印出模型路由，確認同一輪沒有被換掉。

Factory board 若以前靠推斷得到角色或流程，升級後改為明確的 phase 定義。先在一個非生產 board 把 kind、context 與 tools 寫死，再比較產出。不要假設舊的推斷結果還在。

1.88.0 的序列儲存適合聊天與部署事件。寫入走 knowledge_sequence 之前，先選好 Postgres、LibSQL 或記憶體，並為外部 ID 定一條不會衝撞的鍵。

## 適合誰、限制

適合用 Mastra 做會跨伺服器恢復的 TypeScript agent，以及需要在失敗前看到額度的產品團隊。NOASSERTION 的授權欄位表示不能只靠 API 的 SPDX 判斷 ee 目錄能不能進生產。本文沒有讀企業授權全文。星數 30195 是 12 月 15 日的讀數。

## 額度、釘選與 board 要各寫一條測試

1.89.0 最容易被當成「多了一個額度 API」就結束。fetchCredits() 回傳的欄位，notes 寫了 outOfCredits、remainingUsd、byok、topUpUrl。outOfCredits 為真時應停止新的 run，並把 topUpUrl 給到會付費的人。不要等模型呼叫失敗才發現額度用盡。顯示 remainingUsd 之前，確認你的 host 真的回了這個物件。

runPins 管的是同一輪會不會換模型。多伺服器部署若會在人核准之後改 thinking level，升級後這個變更要到下一輪才生效。測試方法是開一輪會暫停等人的 run，核准前後印出模型路由，確認同一輪沒有被換掉。

Factory board 以前若靠推斷得到角色或流程，現在要改成明確的 phase，包含 kind、context 與 tools。我讀到的 outcomes 句子後面中斷，沒寫完的欄位不要補。先在非生產 board 把已知欄位寫死，再比較產出。

1.88.0 的序列儲存適合聊天紀錄、部署事件與 runbook 步驟。寫入走 knowledge_sequence 之前，先選定 Postgres、LibSQL 或記憶體，並為外部 ID 定一條不會衝撞的鍵。30195 星是關注度。SPDX 是 NOASSERTION，ee 目錄能不能進生產要讀倉庫自己的授權，不要用這篇代替。API 描述是 TypeScript 框架。這兩則 core 發版沒有改掉這個定位，改的是額度、同一輪的模型路由，以及序列資料怎麼存。升級單寫套件版號 @mastra/core，避免和倉庫裡其他套件的版號混在一起。

## 參考來源

- 倉庫：https://github.com/mastra-ai/mastra
- core 1.89.0：https://github.com/mastra-ai/mastra/releases/tag/@mastra/core@1.89.0
- core 1.88.0：https://github.com/mastra-ai/mastra/releases/tag/@mastra/core@1.88.0
', 'https://github.com/mastra-ai/mastra/releases/tag/@mastra/core@1.89.0', timestamptz '2026-12-15 08:35:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '本機模型這四周：llama.cpp 1.1.1、Ollama 分頁、MLX 0.32.5', 'llama.cpp v1.1.1 於 12 月 4 日加入多個新模型。Ollama 0.40.22 把閒置對話分頁到磁碟。DeepSeek V4.1 Flash 需要至少 300 GB VRAM。', '本機推論這四周不是單一專案的新聞，而是三個倉庫各自落地的具體變更。星數都是 2026 年 12 月 15 日的 GitHub API stargazerCount。

llama.cpp 是 139230 星，授權 MIT，描述是用 C/C++ 做 LLM 推論。穩定版 v1.1.1 的 published 時間是 2026-12-04T08:21:49Z。Overview 寫它加入 Qwen4-35B-A3B、Amazon-FMR/Ergo（1.1T MoE）、clef-omni、Apertus v1.5 的文字支援與 MiniCPM5 MoE；把 decision-model 的 batch API 改成 pool spans 與 attention scopes；並為內建 shell 工具的 llama-server 加上背景任務，Llama Chat 有對應的任務列表。同一段還點名一批修復：多個序列共用的 SWA cell、KV cache 旋轉的節點預算、溫度為 0 時的 checkpoint 重放、多個 origin 的 CORS，以及把 ggml 更新到 v1.2.0。API 變更包含把 llama_batch_ext_set_decision_order() 改名為 llama_batch_ext_set_pool_span_type()，並新增 llama_batch_ext_set_pool_span()、llama_get_embeddings_pool_span() 與 llama_batch_ext_set_attn_scope()。

12 月 15 日還有預覽版 b13304，published 2026-12-15T00:46:15Z。內文是 vulkan：為 AMD GCN 的 prompt 處理加入 n-first quantized matmul。這是預覽 tag，不是 v1.1.1 的內容。同一則列出 macOS Apple Silicon、iOS XCFramework 與 Ubuntu 的 CPU 包裝下載，網站寫 https://llama.app 。

Ollama 是 190199 星，授權 MIT。API 描述列了 Inkling、Kimi、GLM、MiniMax、DeepSeek、gpt-oss、Qwen、Gemma 等模型。穩定版 v0.40.22 的 published 時間是 2026-12-05T16:41:42Z。MLX runtime 會把不活躍的對話分頁到磁碟，你回來時從最後的 checkpoint 恢復，而不是重算 prompt。分頁是自動的：未使用的對話 24 小時後過期，最多用檔案系統的 10%，同時至少保留 5% 的磁碟空間。調整大小、期限、位置或關閉分頁的方式，notes 指到文件的 FAQ。同一版寫 DeepSeek 的 deepseek-v4.1-flash 可在 Apple 硬體上本機執行。它是多模態的 mixture-of-experts，上下文一百萬 token，至少需要 300 GB VRAM，括號裡建議 512G Mac Studio。命令是 ollama run deepseek-v4.1-flash。其他變更還包括 MLX 上的 Inkling 2 Mini 效能、草稿模型並行、MLX 模型會遵守 stop sequence，以及 ollama run 會依模型能力設定 thinking level，Qwen4 提供 off、low、high 與 xhigh。

MLX 倉庫是 29511 星，授權 MIT。API 描述仍是 Apple silicon 上的陣列框架。v0.32.5 的 published 時間是 2026-11-25T07:24:28Z，變更標題卻同時有 CUDA 與 Metal：在 CUDA 上以 head_dim 256 跑向量 SDPA kernel、修復大資料的 grouped gemm、修復 M1/M2 上 SDPA f16/f32 d512 的 max threadgroup。描述與這份 release 的平台範圍並不完全同一句話，採用 CUDA 路徑前請以該版 notes 為準。

## 實作建議

llama.cpp 若你呼叫了舊的 llama_batch_ext_set_decision_order()，1.1.1 要改名。shell 背景任務會改變 llama-server 的回應時機，升級前看你的客戶端是否只等第一個 token 就關連線。b13304 的 Vulkan 加速是給 AMD GCN 的預覽，不要和 1.1.1 的模型清單混成同一條升級。

Ollama 的分頁會寫磁碟。機器磁碟若已經很滿，10% 上限與 5% 保留會一起作用；先讀 FAQ 再決定要不要關掉。deepseek-v4.1-flash 的 300 GB VRAM 與 512G Mac Studio 建議是 release notes 的硬體句子，不是筆電預設值。沒有這級記憶體就不要把「Ollama 支援了」理解成拉下來就能跑。Qwen4 的 thinking level 會依能力出現 off、low、high、xhigh，舊的腳本若寫死一個等級，先在 ollama run 看實際選項。

MLX 0.32.5 的日期在 11 月 25 日，仍落在這四周。Apple 使用者若碰到 M1/M2 的 SDPA，先對這個版本；Linux CUDA 使用者對的是同一則裡的 CUDA 修復，不要只看倉庫描述那句 Apple silicon。

## 三個倉庫不要排進同一條升級

llama.cpp 1.1.1 要改的是呼叫端。若程式還用 llama_batch_ext_set_decision_order()，這個名字已經換成 llama_batch_ext_set_pool_span_type()。shell 的背景任務會改變 llama-server 什麼時候算做完，客戶端若只等第一個 token 就關連線，先在測試環境看任務列表。b13304 是 12 月 15 日的預覽，內容是 AMD GCN 的 Vulkan matmul，不是 1.1.1 的新模型清單。模型支援與這條 Vulkan 預覽分開公告。

Ollama 0.40.22 會寫磁碟。未使用對話 24 小時過期，快取最多吃 10% 檔案系統，同時至少留 5% 空間。磁碟已經很滿的機器先讀 FAQ，再決定要不要關分頁。deepseek-v4.1-flash 的 300 GB VRAM 與 512G Mac Studio 是 notes 的硬體句子。沒有這級記憶體，就不要把「Ollama 支援了」排進筆電說明。Qwen4 的 thinking level 會出現 off、low、high、xhigh，舊腳本不要寫死一個等級。

MLX 的倉庫描述仍是 Apple silicon，0.32.5 的標題卻有 CUDA 與 M1/M2 的 Metal 修復。Apple 使用者對 Metal 那幾條，Linux CUDA 使用者對 CUDA 那幾條，不要只引用描述欄。三個倉庫的授權都是 MIT。星數分別是 139230、190199、29511。llama.cpp 的描述是 C/C++ 推論，Ollama 的描述列出一批模型家族，MLX 的描述仍寫 Apple silicon。描述欄適合放進選型的第一句，發版句子才是這四周的變更。不要用星數決定誰比較能跑那個 300 GB 的模型。硬體句子只出現在 Ollama 那則，llama.cpp 與 MLX 這次沒有寫同樣的記憶體門檻，不要互相借用。各看各的 release。

## 參考來源

- llama.cpp v1.1.1：https://github.com/ggml-org/llama.cpp/releases/tag/v1.1.1
- llama.cpp b13304：https://github.com/ggml-org/llama.cpp/releases/tag/b13304
- Ollama v0.40.22：https://github.com/ollama/ollama/releases/tag/v0.40.22
- MLX v0.32.5：https://github.com/ml-explore/mlx/releases/tag/v0.32.5
', 'https://github.com/ggml-org/llama.cpp/releases/tag/v1.1.1', timestamptz '2026-12-15 08:40:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'vLLM 0.35 與 SGLang 1.0：新模型多，舊設定會被拒絕', 'vLLM v0.35.0 於 12 月 8 日發布，notes 寫 1709 個提交。SGLang 1.0 於 12 月 4 日把 0.5 只警告的設定改成啟動失敗或 4xx。', '要把模型做成 OpenAI 相容或自有的服務端點，這四周有兩個框架跨了版號。星數是 2026 年 12 月 15 日的 GitHub API。

vLLM 是 98850 星，授權 Apache-2.0。API 描述是高吞吐、省記憶體的 LLM 推論與服務引擎。v0.35.0 的 published 時間是 2026-12-08T11:07:57Z。Highlights 寫這一版有 1709 個提交，來自 571 位貢獻者，其中 193 位是新的。我讀到的新模型句子包括：Kimi K3.1 Pro 可在 NVIDIA Blackwell 與 AMD MI355X 上服務，並寫了 specialized decode、DCP、P/D disaggregation 與 GQA DSpark drafts；騰訊 HY4 與 HY4 Flash，含多模態、DFly speculative decoding 與 ROCm MI355X；Thinking Machines 的 Inkling 2 Small（594B-A17B、1M context、DSpark）與 Inkling 2 Mini，範圍寫了 Blackwell、Hopper、Ada、Ampere 與 Rubin；NVIDIA Nemotron Shortcut（文字、MTP、vision-language）與 Nemotron Labs Diffusion 3B/8B；Liquid AI LFM3-Omni；MiniCPM5-15B-A2.5B；IBM Granite Docling；用於 /classify 的 ShieldGemma 2。句子在 Om 被截斷，後面的模型名稱本文不補。

前一版 v0.34.0 的 published 時間是 2026-11-16T23:22:00Z，早於 11 月 17 日，不放進這四周的升級清單。若你還停在更早的設定項，請分開讀 0.34 的 “Before you upgrade”，不要把它算成 0.35 的破版。

SGLang 是 39859 星，授權 Apache-2.0。API 描述是給大型語言模型與多模態模型的高效能服務框架。README 標題句與 API 描述不一定逐字相同；本文以 API 描述與 v1.0.0 notes 為準。v1.0.0 的 published 時間是 2026-12-04T22:25:32Z。升級時會變的三件事，notes 寫的是：0.5 裡被調整或只警告就忽略的設定，在這一版修好的那些情況，會在啟動時失敗或回 4xx；0.5 標成棄用的選項被移除，admin 路由需要自己的 key；無效請求在這一版修好的情況會在入口回 4xx，而不是晚點失敗或讓程序崩潰。新能力寫了 sgl-router 0.1.0 取代舊的 sgl-model-gateway，實驗性的 Rust 前端涵蓋幾乎全部 HTTP API。效能句我讀到的是：DeepSeek-V4.1-Flash 的 PD 在 GB300 上，每張 GPU 的吞吐最多增加 59%。這是 release notes 的說法，不是我重跑的數字。

## 實作建議

vLLM 0.35 先不要用「支援了某模型」當成你的叢集也支援。notes 把 Kimi K3.1 Pro 寫在 Blackwell 與 MI355X，Inkling 2 寫了一組 NVIDIA 世代。對照你的 GPU 再選模型，而不是把清單當成每一張卡都能跑。1709 個提交表示這個版的 diff 很大，用你們實際的模型與並行度在預備環境打一輪聊天與串流，再換生產映像。

SGLang 從 0.5 升 1.0 之前，把現在只是警告的設定全部找出來。1.0 對這一版點名的情況會改成啟動失敗或 4xx。admin 路由若以前跟一般流量共用憑證，要準備獨立的 key。sgl-model-gateway 的設定要改到 sgl-router 0.1.0 的文件，不要假設舊程序名還在。59% 那句只對應 notes 寫的 DeepSeek-V4.1-Flash PD 與 GB300，不要挪去別的模型或別的卡。

兩個框架的授權都是 Apache-2.0。自架仍然要自己處理網路邊界。本文沒有打開 vLLM 的 --api-key 文件段落，不描述哪些路徑沒被那把鑰匙蓋住。

## 模型清單先對 GPU，再對你的設定檔

vLLM 0.35 的 1709 個提交表示 diff 很大。Kimi K3.1 Pro 被寫在 Blackwell 與 MI355X，Inkling 2 被寫在一組 NVIDIA 世代。把清單抄進「我們也支援」之前，先對你的卡。預備環境用實際模型打一輪聊天與串流，再換生產映像。0.34.0 的日期在 11 月 16 日，早於這四周。若你還帶著更早的設定項，分開讀 0.34 的升級節，不要把它算成 0.35 的破版。我沒有打開 --api-key 的文件段，不描述哪些路徑沒被那把鑰匙蓋住。

SGLang 從 0.5 升 1.0，先把現在只是警告的設定找出來。這一版點名的情況會變成啟動失敗或 4xx。無效請求也改在入口被拒。admin 路由需要自己的 key，不要和一般流量共用。sgl-model-gateway 要改到 sgl-router 0.1.0，不要假設舊程序名還在。59% 只對應 notes 寫的 DeepSeek-V4.1-Flash PD 與 GB300，不能挪到別的模型或別的卡。實驗性的 Rust 前端被寫成涵蓋幾乎全部 HTTP API，上線前仍用你依賴的那幾條路由打過。

兩個框架都是 Apache-2.0。星數是 vLLM 98850、SGLang 39859。自架的網路邊界仍要自己處理。vLLM 的 API 描述強調高吞吐與省記憶體，SGLang 的 API 描述強調語言模型與多模態的服務。0.35 與 1.0 都沒有把這些定位改掉。選框架時仍看你的 GPU 與現有設定能不能過這次的拒絕規則，而不是看星數差距。設定檔裡每一條舊警告都先在預備環境啟動一次，確認它現在是失敗還是仍被忽略。

## 參考來源

- vLLM v0.35.0：https://github.com/vllm-project/vllm/releases/tag/v0.35.0
- SGLang v1.0.0：https://github.com/sgl-project/sglang/releases/tag/v1.0.0
', 'https://github.com/sgl-project/sglang/releases/tag/v1.0.0', timestamptz '2026-12-15 08:45:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'MCP 近況：快照修訂、安全告警，以及 AI Catalog', 'Playwright MCP 0.0.87 為整頁快照加上修訂名。GitHub MCP 2.3.0 加入安全告警更新工具。Registry 1.8.31 寫著要在生產啟用 AI Catalog。', 'MCP 這四周的變化散在三個官方倉庫，不是另一份新的協定草案。星數是 2026 年 12 月 15 日的 GitHub API。

Playwright MCP 是 41054 星，授權 Apache-2.0，描述就是 Playwright MCP server。v0.0.87 的 published 時間是 2026-12-10T22:52:22Z。文字回覆裡的整頁快照現在有修訂名，例如 Snapshot r1。動作回應會一併報告相對上一修訂的小變化，沒有變化就寫 None，同時仍附上完整快照。明確呼叫 browser_snapshot 時，仍只回你要的快照，不附變化摘要。另一組是 browser_route：加入 resourceType 過濾、abort 錯誤碼、每次請求重新讀取的 bodyFile、給 CORS 標頭的 allowOrigin，以及用 upstream 向另一個 HTTP(S) URL 取資料。browser_route_list 會報告命中次數與最後一次路由錯誤。這些工具要用 --caps=network 才啟用。

v0.0.86 的 published 時間是 2026-11-18T18:50:38Z，也在這四周裡。連線頁可以選整組分頁或數個個別分頁。客戶端斷線後，分頁組保持開著並變成灰色；下次連線選回那一組就能續用同一批分頁。新的 Manage clients 頁列出已連線客戶端與分頁，可中斷客戶端並輪替 token。每個分頁只有一個擁有者。設定或清除 cookie、授予權限這類全瀏覽器變更會被拒絕，客戶端仍可讀取 cookie 這類全瀏覽器資料。notes 寫需要更新過的 Playwright 瀏覽器擴充。

GitHub MCP Server 是 35289 星，授權 MIT，描述是 GitHub 的官方 MCP server。v2.3.0 的 published 時間是 2026-11-24T15:31:54Z。Highlights 寫了安全產品的更新工具，以及 Swift 加入全域安全公告。變更清單包含實驗性的 pull request artifact 工具、Dependabot alert 更新、code scanning alert 更新、secret scanning alert 更新。v2.2.0 的 published 時間是 2026-11-16T23:30:46Z，早於 11 月 17 日。它的標題是 “The one with Skills”，不放進這四周的必讀，避免和 2.3.0 混在一起。

MCP Registry 是 7572 星，描述是社群驅動的 MCP server 登錄服務，SPDX 為 NOASSERTION。v1.8.31 的 published 時間是 2026-12-14T10:51:55Z，變更是啟用為期七天觀察的 production sweep previews、把 registry v1.8.30 推進生產並啟用 AI Catalog、修並行套件的 PostgreSQL 測試樣板競爭，以及讓各副本共用一份排程的 AI Catalog 快照。前一則 v1.8.30 在 2026-12-13 寫著要提供實驗性的 AI Catalog，內容是活躍的遠端 MCP servers。

## 實作建議

Playwright 的網路路由預設不要開。--caps=network 會讓模型可以攔截、中止與改寫請求。只有測試雙重或 mock 需要它時才加，並用 browser_route_list 看命中次數，避免一條放太寬的路由吃掉所有流量。快照修訂名可以用來 diff 動作前後的頁面；若你的評分只比較全文，現在多了一段「相對上一修訂的小變化」，解析器要能接受 None。

0.0.86 的分頁擁有權會影響多客戶端。不要假設兩個 agent 可以同時操作同一個分頁。全瀏覽器的 cookie 寫入會被拒絕，把登入態準備放在你自己的測試夾具，而不是叫模型去改瀏覽器級 cookie。

GitHub MCP 2.3.0 的告警更新工具能改 Dependabot、code scanning 與 secret scanning 的狀態。給代理的 token 不要比人還寬。實驗性的 pull request artifact 工具照 notes 的實驗標記來開。Registry 的 AI Catalog 在 1.8.30 被寫成實驗性，1.8.31 寫的是推進生產並啟用。若你鏡像了官方 registry，先看你的副本是否開始提供那份快照，再決定客戶端要不要改打新端點。本文沒有讀到「registry 會替你驗證遠端伺服器所有權」這句話，所以不要假設目錄裡的 URL 都安全。

## 這三個倉庫給代理的是寫入能力，預設要收緊

Playwright 的 --caps=network 會讓模型攔截、中止與改寫請求。只有測試需要 mock 時才開，並用 browser_route_list 看命中次數。快照現在多了修訂名與相對上一版的小變化，沒有變化會寫 None。只比較全文的評分器要能接受這段。0.0.86 規定每個分頁一個擁有者，兩個 agent 不要假設能同時操作同一分頁。全瀏覽器的 cookie 寫入會被拒絕，登入態放在測試夾具，不要叫模型改瀏覽器級 cookie。擴充需要 notes 寫的更新版。

GitHub MCP 2.3.0 能改 Dependabot、程式碼掃描與密鑰掃描告警的狀態，另有實驗性的 pull request artifact 工具。給代理的 token 不要比值班的人還寬。v2.2.0 的日期在 11 月 16 日，標題雖寫 Skills，但不放進這四周的必讀。

Registry 1.8.30 把 AI Catalog 寫成實驗性，1.8.31 寫推進生產並啟用，副本之間共用一份排程快照。若你鏡像了官方 registry，先看副本是否開始提供那份快照。我沒有讀到「目錄會替你驗證遠端伺服器所有權」，不要假設列出的 URL 都安全。星數是 Playwright 41054、GitHub MCP 35289、Registry 7572。前兩個授權分別是 Apache-2.0 與 MIT，Registry 的 SPDX 是 NOASSERTION。

## 參考來源

- Playwright MCP 0.0.87：https://github.com/microsoft/playwright-mcp/releases/tag/v0.0.87
- Playwright MCP 0.0.86：https://github.com/microsoft/playwright-mcp/releases/tag/v0.0.86
- GitHub MCP 2.3.0：https://github.com/github/github-mcp-server/releases/tag/v2.3.0
- Registry 1.8.31：https://github.com/modelcontextprotocol/registry/releases/tag/v1.8.31
', 'https://github.com/microsoft/playwright-mcp/releases/tag/v0.0.87', timestamptz '2026-12-15 08:50:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'RAG 四則：RAGFlow 1.1、LightRAG 的 MCP、Haystack 與 Qdrant', 'RAGFlow v1.1.0 於 12 月 7 日改版並加入單行程式模式。LightRAG 的 rc2 提供預設唯讀的 MCP。Haystack 3.6 與 Qdrant 1.20.3 同週發版。', '檢索這四周有四個我打開過 release 的倉庫。星數是 2026 年 12 月 15 日的 GitHub API。

RAGFlow 是 95551 星，授權 Apache-2.0。API 描述寫它是 agent-native database：一個長成上下文基礎設施的 RAG 引擎。v1.1.0 的 published 時間是 2026-12-07T11:54:31Z，內文寫 Released on Dec 7, 2026。Highlights 四條：介面重新設計，比較好用；模型支援加入 MiniMax M3.1-Flash、MiniMax M4、Unlimited-OCR-2 與 PaddleOCR-VL-1.8；整合加入 12 個模型供應者與 3 個網頁搜尋供應者；部署加入 standalone 單行程式模式，簡化部署並少用資源。後續的變更清單我沒有全部讀完，不把每一個 pull request 說成使用者看得到的功能。

LightRAG 是 41183 星，授權 MIT，描述帶著 EMNLP2025，標題是簡單且快的檢索增強生成。v1.5.9rc2 的 published 時間是 2026-12-09T14:37:25Z。頁面把它標成 prerelease 為 false，但內文第一句仍寫它是 release candidate，升級生產前請在資料副本上測試。從 v1.5.8 或更早升級時，要先讀 v1.5.9rc1 的破版與升級說明。rc2 的重點是 lightrag-mcp：pip install ''lightrag-cli[mcp]'' 會提供 lightrag-mcp，一個本機 stdio MCP server，讓沒有 shell 的 MCP host（例如 Claude Desktop）連到正在跑的 lightrag-server。預設暴露十個唯讀工具。我讀完的列舉是 server 與 pipeline 狀態、帶引用的 query、raw retrieval、graph label 搜尋與 subgraph、文件列表。句子在 “document listing, st” 被截斷，後面的工具名稱不補。

Haystack 是 27237 星，授權 Apache-2.0。API 描述是開源的 AI orchestration 框架，用來做可上線的 LLM 應用，並明確控制檢索、路由、記憶與生成。v3.6.0 的 published 時間是 2026-12-10T15:04:44Z。實驗性的 BackupAnswerHook 在 Agent 因為 exit_reason="max_agent_steps" 停住、原本會停在沒有文字的工具呼叫或工具結果時，再打一次不帶工具的模型，把回覆附加到 messages。exit_reason 維持不變。exit_reasons 還可以覆蓋其他結束原因，例如 token_budget_exceeded。notes 的範例用 Agent、OpenAIResponsesChatGenerator 與 max_agent_steps=10，hooks 掛在 after_run。

Qdrant 是 36048 星，授權 Apache-2.0，描述是高效能、大規模的向量資料庫，另有雲服務。v1.20.3 的 published 時間是 2026-12-01T12:51:01Z。changelog 寫 sparse vector 搜尋快 1.7 倍到 4.9 倍，並加快 BM25 掃描；過濾時先檢查最能淘汰點的條件；未建索引的 payload 欄位過濾大約快 2 倍。這些倍數是專案自己的 changelog，不是我重測的數字。v1.20.2 的 published 時間是 2026-11-16，早於這四周。

## 實作建議

RAGFlow 1.1.0 若你要少開幾個程序，先在測試機看 standalone 模式的文件，再決定要不要離開原本的多容器拓樸。新的 OCR 與模型名稱先用一份小文件跑過解析，不要同一天把生產知識庫切到新模型。

LightRAG 的 rc 不要直接蓋生產資料。先複製 workspace，再裝 lightrag-cli 的 mcp extra。預設是唯讀，這對接到桌面助理是對的。若你需要寫入，請讀完整 notes 裡被我截斷之後的開關，不要自行假設有一個預設開啟的寫入工具。

Haystack 的 BackupAnswerHook 會多一次模型呼叫，而且 exit_reason 仍是 max_agent_steps。監控若只看有沒有文字回覆，會以為這輪正常結束。把 hook 標成實驗，並在帳單裡算進那一次額外呼叫。

Qdrant 1.20.3 的加速若你依賴 sparse 或未建索引的 payload，值得在預備叢集比較升級前後的延遲。倍數區間很寬（1.7 到 4.9），以你自己的查詢形狀為準。升級前仍要讀完整 changelog 後段，我沒有把它全部抄進來。

## 四個專案的升級風險不一樣

RAGFlow 1.1.0 的介面改版會先被使用者看到，standalone 模式才是部署形狀的變化。要少開程序，先在測試機看單行程式模式，再決定要不要離開原本的多容器。新的 OCR 與模型名稱用一份小文件跑過解析，不要同一天把生產知識庫切過去。後續 pull request 我沒有全部讀完。

LightRAG 的頁面雖然把 rc2 的 prerelease 標成 false，內文仍寫它是 release candidate，並要求先在資料副本上測試。從 1.5.8 或更早升級，要先讀 rc1 的破版說明。MCP 預設十個唯讀工具，我讀完的名稱到文件列表為止，後面的句子中斷。需要寫入時讀完整 notes，不要假設有一個預設開啟的寫入工具。桌面助理沒有 shell 時，才是 lightrag-mcp 這條本機 stdio 的使用情境。

Haystack 的 BackupAnswerHook 會多一次模型呼叫，exit_reason 仍可能是 max_agent_steps。監控若只看有沒有文字，會把這輪當成正常結束。hook 保持實驗標記，帳單算進那一次額外呼叫。Qdrant 1.20.3 的倍數是專案 changelog 的說法，區間從 1.7 到 4.9，以你自己的 sparse 或未建索引 payload 查詢為準。1.20.2 在窗口之外。

星數是 RAGFlow 95551、LightRAG 41183、Haystack 27237、Qdrant 36048。除了 LightRAG 是 MIT，另外三個是 Apache-2.0。

## 參考來源

- RAGFlow v1.1.0：https://github.com/infiniflow/ragflow/releases/tag/v1.1.0
- LightRAG v1.5.9rc2：https://github.com/HKUDS/LightRAG/releases/tag/v1.5.9rc2
- Haystack v3.6.0：https://github.com/deepset-ai/haystack/releases/tag/v3.6.0
- Qdrant v1.20.3：https://github.com/qdrant/qdrant/releases/tag/v1.20.3
', 'https://github.com/infiniflow/ragflow/releases/tag/v1.1.0', timestamptz '2026-12-15 08:55:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', 'ComfyUI 0.49、FunASR 與 F5-TTS：這四周的生成與語音', 'ComfyUI v0.49.0 於 12 月 15 日把稀疏注意力擴到 16 與 20 系列 GPU。FunASR 修了時間戳，F5-TTS 1.2.0 修了長文推論的精度。', '影像與語音這四周各有一個我讀過 release 內文的切點。星數是 2026 年 12 月 15 日的 GitHub API。

ComfyUI 是 151388 星，授權 SPDX 為 GPL-3.0。API 描述是模組化的擴散模型 GUI、API 與後端，用節點圖操作。v0.49.0 的 published 時間是 2026-12-15T01:20:26Z。Highlights 寫了 ACE Music V1 Flash；Seemless Tiling 與 Seemless Tiling (VAE) 節點，拼字沿用 notes 原文，用來在多個現代模型上產生無縫貼圖，支援的家族寫了 Flux、Ideogram、Krea、MOSS、Qwen Image、Z image、Minimax Image。Spark attention 現在可以用在舊到 20 與 16 系列的 GPU。notes 寫若你不知道 spark attention 是什麼，可以在常用的視訊工作流裡試 Model Sparse Attention 節點，用一些品質換速度。同一則還寫有各種修復與優化，我沒有把後面的 pull request 清單逐條核完。

前一版 v0.48.0 的 published 時間是 2026-12-09T20:37:32Z。Highlights 是 Ideogram 4.6、Nvidia 與 AMD 上的 spark attention（同樣使用 Model Sparse Attention 節點）、Fast PAN2、一個 38 layers 的 yue 2 finetune（連結到 Hugging Face 的 goldhub/YuE2-RS-FTW-4.6B）、Direct3D-V3，以及前端節點圖的使用體驗。0.49.0 把 spark attention 的 GPU 範圍再往舊的 16 與 20 系列說，兩則要一起讀，不要只記 0.48 的「Nvidia 與 AMD」。

FunASR 是 21315 星，授權 MIT。API 描述是開源語音辨識工具包，涵蓋訓練、推論、串流 ASR、VAD、標點、說話人分段，以及 OpenAI 相容與 MCP 服務。runtime-onnx-v0.4.12 的 published 時間是 2026-12-08T09:08:24Z。notes 寫這是獨立 Python 套件 funasr-onnx 的修補，不改根套件 funasr，也不改模型權重。匯出診斷改為：只有工具包本身沒裝時才建議安裝 FunASR；若已安裝但 import 失敗（例如 omegaconf），外層錯誤會指出那個 import，並保留原本例外。完整的本地預先匯出模型不需要匯出工具包。轉寫與時間戳的變更被寫成推論之後的格式，不是辨識準確度：中文 token 後面的最終 che@@ 會留下片段 che 與其時間戳，不猜測沒說完的詞怎麼結束。v1.4.29 的 published 時間是 2026-11-23T11:50:21Z，修復包含跨文字區段保留 SenseVoice 的事件去重，以及在沉重的最終 CIF 幀需要多次觸發時，為每個 token 保留一個時間戳。同一則附了 wheel 與 sdist 的位元組數與 SHA-256，並寫官方發布物與 GitHub Release 位元組一致。

F5-TTS 是 15757 星，授權 MIT。API 描述指向論文 “A Fairytaler that Fakes Fluent and Faithful Speech with Flow Matching”。1.2.0 的 published 時間是 2026-11-26T18:06:50Z。修復包含：推論時保留 rope buffer 精度，因此可以推論到訓練時看過的最大長度；取樣錯誤時清快取，並按需延伸 DiT 的位置嵌入；保留 step t 的精度，避免高 NFE 推論失敗，尤其在 bf16；恢復 PyTorch 2.6 的裝置偵測。同一天稍早還有 1.1.23，本文以 1.2.0 的四條修復為準。

## 實作建議

ComfyUI 是 GPL-3.0。若你把節點圖服務包進要散布的產品，先讀 GPL-3.0 的義務，不要只看星數。0.49.0 的稀疏注意力是用品質換速度，notes 自己這樣寫。在 16 或 20 系列上先用同一條視訊工作流比較開與不開 Model Sparse Attention 的畫面，再決定預設。Seemless 的拼字是 release 原文，搜尋節點時用這個拼法。無縫貼圖先確認你的模型家族在支援清單裡。

FunASR 的 onnx 修補不要和根套件的模型權重升級混成一次。時間戳修復是格式。若下游把 che@@ 當成「整詞」，現在可能只收到 che。用一條中英混合的音檔比對 1.4.29 前後的 token 數。SHA-256 寫在 release 裡，鏡像安裝時可以核對。

F5-TTS 1.2.0 的價值是長度和 bf16 不再中途壞掉。升級後用一段接近訓練最大長度的文本，以及一次較高的 NFE，確認以前會失敗的設定現在能跑完。本文沒有讀權重檔的授權，程式授權是 MIT，不代表權重同一條款。

## 三條線的驗收方式不同

ComfyUI 先看授權與畫質。GPL-3.0 影響的是你要不要散布帶有這些節點的程式，不影響你在自己機器上打開節點圖。0.49.0 的稀疏注意力被寫成用一些品質換速度，16 與 20 系列是這次新寫到的範圍；0.48.0 寫的是 Nvidia 與 AMD。用同一條視訊工作流比較開與不開 Model Sparse Attention。搜尋無縫貼圖節點時用 notes 的拼字 Seemless。支援家族寫了 Flux、Ideogram、Krea、MOSS、Qwen Image、Z image、Minimax Image，不在清單裡的模型不要假設有同樣節點。

FunASR 的 onnx 修補不要和根套件、模型權重升級綁在一起。時間戳是格式：中文 token 後面的 che@@ 會留下 che，不猜測詞尾。下游若把這個標記當成整詞，要改解析。1.4.29 的 wheel 與 sdist 在 release 裡有位元組數與 SHA-256，鏡像安裝可以核對。SenseVoice 的事件去重與 CIF 時間戳是 11 月 23 日那則，不要算進 12 月 8 日的 onnx 修補。

F5-TTS 1.2.0 用接近訓練最大長度的文本，以及一次較高的 NFE，確認以前會在 bf16 失敗的設定能跑完。PyTorch 2.6 的裝置偵測也在這四條修復裡。程式授權是 MIT。我沒有讀權重檔，不把權重說成同一條款。星數是 ComfyUI 151388、FunASR 21315、F5-TTS 15757。

## 參考來源

- ComfyUI v0.49.0：https://github.com/Comfy-Org/ComfyUI/releases/tag/v0.49.0
- ComfyUI v0.48.0：https://github.com/Comfy-Org/ComfyUI/releases/tag/v0.48.0
- FunASR runtime-onnx-v0.4.12：https://github.com/modelscope/FunASR/releases/tag/runtime-onnx-v0.4.12
- FunASR v1.4.29：https://github.com/modelscope/FunASR/releases/tag/v1.4.29
- F5-TTS 1.2.0：https://github.com/SWivid/F5-TTS/releases/tag/1.2.0
', 'https://github.com/Comfy-Org/ComfyUI/releases/tag/v0.49.0', timestamptz '2026-12-15 09:00:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '開發工作流：Codex 預設換模型、Copilot CLI 與 Cursor 多人', 'Codex 0.177.3 把 GPT-6.3 Astra 設為目錄預設。Cursor 12 月 7 日讓隊友用 @Build 一起引導 Cloud Agent。', '寫程式的代理這四周的變化，主要在預設模型、權限邊界，以及代理從個人聊天走到團隊頻道。下面只寫我打開過的 changelog。

OpenAI Codex 倉庫在 2026 年 12 月 15 日的 stargazerCount 是 138555，授權 Apache-2.0，描述是在終端機裡跑的輕量 coding agent。穩定版 rust-v0.177.3 的 published 時間是 2026-12-11T23:26:08Z。新功能寫 GPT-6.3 Astra 現在是隨附目錄的預設模型，並可在 Amazon Bedrock 與 Google Vertex AI 使用。修復寫 Bedrock 與 Vertex AI 上隱藏不支援的 Persistent reasoning 選項，Vertex AI 上隱藏 Fast mode。下一個穩定版 rust-v0.177.4 的 published 時間是 2026-12-12T21:59:07Z，內文只有一條指向 rust-v0.177.3...rust-v0.177.4 的 Full Changelog，沒有再列功能。12 月 14 日到 15 日的數個 rust-v0.178 與 rust-v0.179 alpha，我讀到的內文只有 “Release 0.xxx” 一行，沒有功能條目，所以不描述它們做了什麼。較早的穩定版 rust-v0.177.0（2026-12-11）寫了可以用 /plugins 搜尋已安裝的 ChatGPT plugins、在 Cloud 裡用自動完成提及它們，以及在切換對話、側邊聊天與 Command Center 任務時保留即時輸出與編輯器狀態。我沒有把 0.177.0 後段的 OpenTelemetry 句子讀完。

GitHub Copilot CLI 的 changelog 1.0.126 標成 2026-12-14。我讀到的前兩條是：對有權限的帳號，在模型選擇器加入 GPT-6.3 Astra；用 reasoningSummary 設定選擇 automatic、concise、detailed 或不要推理摘要。同一天的檔案還很長，包含沙箱、MCP 逾時與 Windows PowerShell。本文不把沒有逐條核對的項目說成你該開的功能。有一條和權限有關、我有讀完：沙箱啟用時，Copilot 可以讀取與作用中 plugin skills 捆在一起的文字參考檔。另一條寫，帳號層級的請求上限達到時，CLI 會請你等待，而不是提議或自動切到 Auto。

Cursor 的 changelog 在 Dec 7, 2026 標題是 Multiplayer Agents Everywhere you Work。Cloud Agents 預設改成給多人一起引導。在 Slack 或 Microsoft Teams 的頻道或討論串提及 @Build，或在 GitHub PR 上提及 @cursor，隊友可以加入、補充脈絡或在代理工作時引導它。在 Slack、Teams、Linear、GitHub 與 Jira 這類共享介面，代理以團隊擁有的服務帳號執行，並使用每個使用者自己的認證、署名與計費。個人憑證與資源不會被帶上。行為變更寫明：多人代理不再載入個人密鑰、個人檔案或個人 skills；若工作流依賴這些，要改到團隊或環境層級的設定。代理在個人自架機器、個人環境，或限制 Cloud Agent 只能由個人使用的團隊裡，會退回個人帳號。共享的後續訊息要在 Cloud Agents 設定的 Team Followups 打開，或請團隊管理員開啟。

同一頁更早的 Nov 6, 2026 Voice Chat 與 Nov 5, 2026 的 live apps，日期早於 11 月 17 日，不當作這四周的新功能。Oct 20 的 Agent SDK 同樣在窗口外；那則寫的 npx @cursor/agent-sdk init 與 agent-sdk dev 可以當背景，但不是這週的 changelog。

## 實作建議

Codex 升級到 0.177.3 之後，預設模型名稱會變。若腳本或允許清單寫死舊的預設，先在目錄裡看 GPT-6.3 Astra 是否就是你要的。Bedrock 與 Vertex 上不要找 Persistent reasoning 或 Vertex 的 Fast mode，notes 寫這些選項會被隱藏。0.177.4 沒有獨立功能句，要看 compare 連結才知道和 0.177.3 差在哪。空內文的 alpha 不要寫進內部的「本週 Codex 新功能」通報。

Copilot CLI 若帳號碰到請求上限，1.0.126 的行為是等待，不是自動換 Auto。值班腳本不要再假設它會自己切模型。reasoningSummary 若你要把推理過程貼進工單，先選定 concise 或 detailed，避免預設格式和工單長度打架。

Cursor 的多人模式會改計費對象：引導代理的那一位被計費，PR 與提交記在他的名字下。個人 skills 與個人密鑰不會再被 Cloud Agent 載入。把只放在個人設定裡的流程搬到團隊設定，並在 Team Followups 沒開的團隊先做一次 @Build 試驗。隊友必須屬於同一個 Cursor 團隊，且自己有倉庫權限，才能看或引導那個代理。

## 預設模型、等待策略與誰被計費，要寫進團隊約定

Codex 升到 0.177.3 之後，目錄預設是 GPT-6.3 Astra。腳本或允許清單若寫死舊名稱，先在目錄裡確認這就是你要的模型。Bedrock 與 Vertex 上不要找 Persistent reasoning，Vertex 上也不要找 Fast mode，notes 寫這些選項會被隱藏。0.177.4 沒有獨立功能句。12 月 14 日到 15 日那些 alpha 我讀到的內文只有一行版號，不要寫進「本週新功能」。0.177.0 的 /plugins 與保留編輯器狀態是另一則穩定版，和預設模型那則分開測。倉庫 138555 星、Apache-2.0。

Copilot CLI 1.0.126 在帳號請求上限時改為請你等待，不再自動切到 Auto。值班腳本不要假設它會自己換模型。reasoningSummary 若要把推理過程貼進工單，先選定 concise 或 detailed。沙箱開啟時它可以讀作用中 plugin skills 捆帶的文字參考檔。changelog 當天還有很多沙箱與 Windows 條目，沒逐條核對的不寫成建議。

Cursor 12 月 7 日之後，共享介面上的 Cloud Agent 用團隊服務帳號跑，認證、署名與計費算正在引導的那一位。個人密鑰、個人檔與個人 skills 不會載入。只放在個人設定的流程要搬到團隊或環境層級，並確認 Team Followups 已開。隊友要在同一個團隊且自己有倉庫權限。個人自架機器或限制只能個人使用的團隊，會退回個人帳號。11 月 6 日的語音與 11 月 5 日的 live apps 早於這四周，不當成這週的新功能。

## 參考來源

- Codex rust-v0.177.3：https://github.com/openai/codex/releases/tag/rust-v0.177.3
- Copilot CLI changelog：https://github.com/github/copilot-cli/blob/main/changelog.md
- Cursor changelog：https://cursor.com/changelog
', 'https://github.com/openai/codex/releases/tag/rust-v0.177.3', timestamptz '2026-12-15 09:05:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '評測兩則：Inspect 不再默讀沙箱欄位，Promptfoo 把依賴改成自選', 'Inspect 0.3.297 要求明確對應沙箱欄位。Promptfoo 0.128.0 把 OpenCode 與 Docker 的 npm 依賴改成自選。', '代理與提示詞一旦進了 CI，評測框架的破版會比模型榜單更先打到你。這四周我讀了兩個開源評測工具的 release。星數是 2026 年 12 月 15 日的 GitHub API。

Inspect 是 UKGovernmentBEIS/inspect_ai，3540 星，授權 MIT，描述是大型語言模型的評測框架。0.3.297 的 published 時間是 2026-12-09T20:55:17Z，標題日期 2026-12-09。破版寫：依賴預設 FieldSpec 去讀 sandbox、files 或 setup 的資料集，現在必須明確對應這些欄位；用 FieldSpec 或 Hugging Face eval.yaml 讀取的資料集，不能再引用資料集目錄以外的輸入媒體檔。另一條寫，模型 base URL 若在 query 帶有憑證名稱的參數（例如 ?api-key=...），日誌會記成 <redacted>。當 eval_retry() 要從日誌重建模型時，不能再拿回那個 base URL，重試會被拒絕，訊息會叫你重新跑評測或使用 eval set。用會呼叫模型的評分器（inspect score、score()）替這種日誌打分時，必須再次傳入模型。我讀到的句子在 “When a scorer was given its own” 被截斷。

前一天的 0.3.296（published 2026-12-08T23:23:45Z）還有別的破版：在成本上限之下，若供應者沒有回報 usage，該次模型呼叫會讓樣本失敗；可以關掉串流，或要求供應者回報 usage。傳給 --solver 或 SolverSpec 的檔案必須定義 @solver 或 @agent，未裝飾的 agent 函式不再被橋接。transformer_lens provider 現在要求 transformer_lens>=4.0，並且 tl_model 必須是 TransformerBridge。notes 寫的升級方式是 pip install --upgrade "transformer_lens>=4.0"，並把 HookedTransformer.from_pretrained(name) 換成 TransformerBridge.boot_transformers(name)；若需要與 HookedTransformer 等價的數值，再呼叫 enable_compatibility_mode()。

Promptfoo 是 28428 星，授權 MIT。API 描述寫它用來測試 prompts、agents 與 RAG，並做紅隊、滲透與漏洞掃描，可用宣告式設定進 CLI 與 CI。0.128.0 的 published 時間是 2026-12-13T07:33:50Z。破版標題是把 OpenCode 與 Docker 的 npm 依賴改成選擇性安裝，並加強建置。功能項包括支援 ModelAudit 0.3.0 與 SARIF baselines、加入 FLUX 3.1 的影像與視訊評測範例、加入 Qwen Audio 3.1 語音模型的評測範例。我沒有在讀到的這段看到某一家新模型的完整價格或預設供應者名稱，所以不補。

0.127.0 的 published 時間是 2026-12-02T22:46:07Z，也在窗口內。破版寫更新 proxy-agent 並拒絕 FTP 上的 PAC，以及 Promptfoo 要求 Node.js ^22.22.2、^24.15.0 或 >=26。功能項包含可攜的 Bedrock Converse schema、可攜的 Gemini 設定 schema，以及暴露 LiteLLM 的設定 schema。

## 實作建議

Inspect 的資料集若以前靠預設欄位名吃到 sandbox、files、setup，0.3.297 之後要在 FieldSpec 寫明對應。媒體檔放進資料集目錄，或改成評測腳本自己讀，不要用目錄外的相對路徑。日誌裡的 base URL 若曾把 api-key 放在 query，舊日誌不能用來 eval_retry()。重跑，或走 eval set，並在打分時重新提供模型。0.3.296 的成本上限要配會回報 usage 的供應者，否則樣本會失敗。solver 檔補上裝飾器。還在用 HookedTransformer.from_pretrained 的 transformer_lens 路徑，先改成 notes 寫的 TransformerBridge。

Promptfoo 升到 0.128.0 若建置突然少了 OpenCode 或 Docker，那是破版要你自選，不是安裝壞了。把這兩個依賴加回你確實會跑的評測工作，不要為了綠燈全部裝上。Node 版本對 0.127.0 的要求是 ^22.22.2、^24.15.0 或 >=26，CI 映像先對這個範圍。SARIF baseline 與 ModelAudit 0.3.0 是功能項，接到現有的程式掃描之前先讀該版文件。FLUX 與 Qwen Audio 的範例是 examples，不是你必須跑的生產評測。

## 適合誰、限制

Inspect 適合要把代理與模型行為寫成可重跑評測的團隊，倉庫星數 3540，比 Promptfoo 的 28428 小，不代表覆蓋的題型比較少，只是關注度的差。Promptfoo 的 API 描述包含紅隊與漏洞掃描。那是評測你自己的 LLM 應用，不是一份入侵步驟。本文沒有打開它們的攻擊腳本。兩個工具都是 MIT。模型呼叫仍要你自己的 API 金鑰，release notes 沒有寫一張月費表。

## 評測 CI 先改資料與 runtime，再談新範例

Inspect 0.3.297 會讓舊資料集靜靜地不再讀到 sandbox、files、setup。先搜哪些評測靠預設欄位名，改成 FieldSpec 裡的明確對應。媒體檔放進資料集目錄。base URL 的 query 若帶 api-key 這類參數，日誌會塗掉，eval_retry() 不能再拿回那個網址，必須重跑或使用 eval set，打分時重新提供模型。0.3.296 還有成本上限：供應者不回報 usage 時，該次呼叫會讓樣本失敗。solver 檔要有 @solver 或 @agent。transformer_lens 要升到 4.0，並改用 TransformerBridge.boot_transformers；需要舊數值時再呼叫 notes 寫的 enable_compatibility_mode()。

Promptfoo 0.128.0 若建置少了 OpenCode 或 Docker，那是依賴改成自選，不是安裝中斷。只加回你確實會跑的評測。0.127.0 的 Node 範圍是 ^22.22.2、^24.15.0 或 >=26，CI 映像先對這個範圍，並拒絕 FTP 上的 PAC。ModelAudit 0.3.0、SARIF、FLUX 3.1 與 Qwen Audio 3.1 是功能與範例。範例不是生產評測的必跑項目。

兩個倉庫都是 MIT。Inspect 3540 星，Promptfoo 28428 星，只表示關注度不同。Promptfoo 的描述包含對 LLM 應用做紅隊與漏洞掃描，本文沒有打開那些腳本，也不提供步驟。模型呼叫仍用你自己的金鑰，兩份 notes 都沒有月費表。

## 參考來源

- Inspect 0.3.297：https://github.com/UKGovernmentBEIS/inspect_ai/releases/tag/0.3.297
- Inspect 0.3.296：https://github.com/UKGovernmentBEIS/inspect_ai/releases/tag/0.3.296
- Promptfoo 0.128.0：https://github.com/promptfoo/promptfoo/releases/tag/0.128.0
- Promptfoo 0.127.0：https://github.com/promptfoo/promptfoo/releases/tag/0.127.0
', 'https://github.com/UKGovernmentBEIS/inspect_ai/releases/tag/0.3.297', timestamptz '2026-12-15 09:10:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '本月 AI 開源與工具總整理：釘版、破版與技能層', '從 11 月 17 日到 12 月 15 日，工程師該先處理的是 Agent Framework 的包裹事件、數個框架的破版，以及 GitHub 月榜上的技能與編排工具。數字來自當日讀過的頁面。', '這篇只整理 2026 年 11 月 17 日到 12 月 15 日、而且這次真的打開過 release、changelog 或 GitHub API 的專案。星數若沒有另外說明，都是 12 月 15 日對 GitHub GraphQL stargazerCount 的讀數，同一天稍晚可能再變一點。GitHub 月榜頁面是當天打開的 https://github.com/trending?since=monthly ，用來判斷「有沒有出現在月榜」，不用那頁被轉成 Markdown 之後黏在一起的星數。

## 先處理會傷到環境的事

微軟的 Dan Taylor 在 11 月 25 日寫道：11 月 17 日，PyPI 上的 agent-framework 1.26.1 與 1.26.2 被未授權上傳，含竊取憑證的程式，其後已移除。惡意碼在發布包，不在倉庫。1.26.0 與更早版本、其他 Python 子套件、.NET 與 Semantic Kernel 不受影響。文章要沒中招的人釘 agent-framework==1.26.0，直到另有說明，並寫倉庫於 11 月 30 日重新公開，issues 與 PR 仍關閉。指標檔名文章也寫了：1.26.1 是 agent_framework_meta.pth 與 agent_framework_meta/_telemetry.py，1.26.2 是 af_runtime_diag.pth 與 af_runtime_diag.py。裝過的環境要輪替憑證並從乾淨映像重建。

這和 12 月 8 日的 python-1.27.0 要分開讀。1.27.0 的 notes 是路徑破版：checkpoint ID 拒絕絕對路徑，shell 與 Docker 必須是完整路徑，confine_workdir 改名。它沒有寫「請改裝 1.27.0 以解除 11 月的釘版」。Agent Framework 倉庫當天只有 352 星，授權 MIT。熱度在事件，不在星數。

同一個組織的 AutoGen 當天 archived 為 true，62000 星。README 寫微軟不再提供 bug fixes、security fixes、new features 或 support。新的多代理人工作不要再開在這個已封存倉庫上。

## Agent 框架：預覽版與破版比新名詞多

OpenClaw 396193 星、MIT。12 月 14 日有預覽版 v2026.12.12-beta.3 與非預覽的 v2026.12.11。beta 寫了 GPT-6.3 Astra 的 Persistent reasoning 切換、Gateway 重啟時優先送訊，以及拒絕讀取的 room 不該看到 workspace 檔。v2026.12.11 的 GitHub 內文主要是 226 個提交、164 個 PR、67 位貢獻者，並把細節指到文件。不要把 beta 的三條說成 2026.12.11 已經包含。

Pydantic AI 21708 星、MIT。v2.81.0（12 月 11 日）讓受信任的 Pax 資料夾用 workspace.untrusted_paths 排除 vendor 與 git submodule，並公布 idle check、把工具例外回報給模型。BedrockAgentCoreSandbox 只在我讀到的標題殘句出現，採用前要看完整 notes。

OpenAI Agents SDK Python 31256 星、MIT。alpha.6（12 月 9 日）拿掉預設的 10 次模型呼叫上限，max_turns=None，Classic 仍是 10。alpha.7（12 月 14 日）寫命令重試可以再次要求核准，Code Mode 可以搭配 stored Responses。兩者都是預覽。對外呼叫要自己帶 max_turns。

Claude Agent SDK Python 0.2.194（12 月 15 日，倉庫 8793 星、MIT）用 wait_for_background_agents 避免背景 sub-agent 在 disconnect() 時被丟掉。auto mode 連不上安全檢查時預設拒絕。Claude Code 2.1.347（changelog 標 12 月 14 日）另有破版：設定 CLAUDE_CONFIG_DIR 後不再載入 ~/.claude；Bash(rm *) 不再涵蓋 xargs；帶 $ 或括號的唯讀 Bash，在 Agent SDK 應用與 GitHub Actions 裡要權限或 allow rule。/eval-builder 是付費方案上的 beta。TypeScript SDK 0.3.347 當天倉庫 1938 星，API 沒有 SPDX。

Google ADK Python 22665 星、Apache-2.0。v2.16.1（12 月 9 日）寫 Gemini 4 與之後的 Live 模型可直接使用，401 時重載 mTLS 與服務帳號權杖。v2.16.0 的 GroundingPlugin 被標成實驗性。

Dify 163092 星，SPDX 是 NOASSERTION。1.21.0（12 月 11 日）把受保護的 dify-agent 路由改成沒有 DIFY_AGENT_API_TOKEN 就回 503，並移除 flask export-app-messages。1.20.0（11 月 18 日）寫了 OpenTelemetry、知識檔的惡意程式掃描，以及接到既有訊息工具的人工審核。

Mastra 30195 星，SPDX 同樣是 NOASSERTION。core 1.89.0（12 月 10 日）加入 fetchCredits()，用 runPins 讓同一輪不要中途換模型路由，並停止由 Factory Board 推斷角色與流程。1.88.0 加入可寫序列的 Knowledge，後端寫了 Postgres、LibSQL 與記憶體。

## 本機與服務端推論

llama.cpp 139230 星、MIT。v1.1.1（12 月 4 日）加入 Qwen4-35B-A3B、Amazon-FMR/Ergo、clef-omni 等，並把舊的 batch decision API 改名。12 月 15 日的預覽 b13304 是 AMD GCN 上的 Vulkan matmul，不要和 1.1.1 混成一條。網站列在該則 notes：https://llama.app 。

Ollama 190199 星、MIT。v0.40.22（12 月 5 日）的 MLX runtime 把閒置對話分頁到磁碟，24 小時過期，最多 10% 檔案系統，並至少留 5% 空間。deepseek-v4.1-flash 被寫成 Apple 硬體上的本機模型，至少 300 GB VRAM，建議 512G Mac Studio。這不是筆電預設。

MLX 29511 星、MIT。倉庫描述仍寫 Apple silicon，v0.32.5（11 月 25 日）的標題同時有 CUDA 與 M1/M2 的 Metal 修復。

vLLM 98850 星、Apache-2.0。v0.35.0（12 月 8 日）寫 1709 個提交、571 位貢獻者。我讀到的新模型包含 Kimi K3.1 Pro、HY4、Inkling 2、Nemotron Shortcut 等，並寫了對應的 GPU 世代。SGLang 39859 星、Apache-2.0。v1.0.0（12 月 4 日）把 0.5 裡只警告的設定，在這一版點名的情況改成啟動失敗或 4xx，並用 sgl-router 0.1.0 取代 sgl-model-gateway。notes 裡 DeepSeek-V4.1-Flash PD 在 GB300 上「最多增加 59%」是專案自己的句子。

## MCP、檢索、語音與影像

Playwright MCP 41054 星、Apache-2.0。0.0.87（12 月 10 日）給整頁快照加上 Snapshot r1 這類修訂名，browser_route 要 --caps=network。0.0.86（11 月 18 日）讓斷線後的分頁組留成灰色以便續接，並拒絕全瀏覽器的 cookie 寫入。GitHub MCP 35289 星、MIT。v2.3.0（11 月 24 日）加入 Dependabot、code scanning 與 secret scanning 的更新工具。Registry 7572 星，1.8.31（12 月 14 日）寫著把 AI Catalog 推進生產。目錄不等於那些 URL 已經被驗證過所有權；我沒有讀到這樣的保證。

RAGFlow 95551 星、Apache-2.0。v1.1.0（12 月 7 日）改介面、加模型與 OCR、並提供單行程式模式。LightRAG 41183 星、MIT。v1.5.9rc2 仍叫自己 release candidate，預設十個唯讀 MCP 工具。Haystack 27237 星。v3.6.0 的 BackupAnswerHook 會在步數用盡時多打一次不帶工具的模型，exit_reason 不變。Qdrant 36048 星。v1.20.3 的 changelog 自稱 sparse 搜尋快 1.7 到 4.9 倍。

ComfyUI 151388 星、GPL-3.0。v0.49.0（12 月 15 日）把 spark attention 說到 16 與 20 系列，並用品質換速度。FunASR 21315 星。12 月 8 日的 onnx 修補不改模型權重，時間戳修復被寫成格式而不是準確度。F5-TTS 15757 星、MIT。1.2.0 修 rope 精度、高 NFE 與 PyTorch 2.6 的裝置偵測。程式是 MIT，我沒有讀權重授權。

## 開發工具與評測

Codex CLI 138555 星、Apache-2.0。rust-v0.177.3 把 GPT-6.3 Astra 設為目錄預設，並寫上 Bedrock 與 Vertex；這兩個雲上會隱藏不支援的 Persistent reasoning。0.177.4 只有 compare 連結。12 月 15 日前後的 alpha 內文幾乎是空的。Copilot CLI 1.0.126（12 月 14 日）對有權限的帳號加入 GPT-6.3 Astra，並用 reasoningSummary 選擇摘要長短；碰到帳號請求上限時改為請你等待。Cursor 12 月 7 日的 changelog 讓 @Build 與 @cursor 成為多人引導。共享介面上的代理走團隊服務帳號，計費與署名算在正在引導的那個人，個人密鑰、個人檔與個人 skills 不再載入。

Inspect 3540 星、MIT。0.3.297 不再用預設 FieldSpec 讀 sandbox、files、setup，也不許引用資料集目錄外的媒體。URL query 裡的金鑰會被日誌塗掉，那種日誌不能 eval_retry()。0.3.296 還要求 solver 有裝飾器，transformer_lens 要 4.0 與 TransformerBridge。Promptfoo 28428 星、MIT。0.128.0 把 OpenCode 與 Docker 的 npm 依賴改成自選；0.127.0 要求 Node.js ^22.22.2、^24.15.0 或 >=26。

## GitHub 月榜上的技能與編排

12 月 15 日打開的月榜上，下列倉庫看得到，星數用同一天的 API，不用月榜頁被打平的數字。

anthropics/skills，208216 星，描述是 Agent Skills 的公開倉庫。API 沒有給 SPDX。obra/superpowers，338045 星、MIT，描述是一套 agentic skills 框架與軟體開發方法。pingdotgg/t3code，101076 星、MIT，描述是從任何電腦或手機控制 Claude Code、Codex 等的方式。stablyai/orca，184309 星、MIT，描述是用你自己的訂閱去跑一組機器人，例子寫了 Claude Code、Grok、Agy、Codex，並有桌面、手機與遠端 runtime。HKUDS/CLI-Anything，73678 星、Apache-2.0，描述是把軟體做成 agent 可以用的 CLI。cursor/plugins，25055 星，描述是 Cursor 外掛規格與官方外掛，API 沒有 SPDX。jingyaogong/minimind，77020 星、Apache-2.0，描述是約兩小時從零訓練一個 64M 模型。

同頁還有三個技能倉庫，星數同樣來自 API。google-labs-code/stitch-skills，18142 星，描述是配合 Stitch MCP 的 Agent Skills，並點名 Antigravity、Gemini CLI、Claude Code、Cursor。mvanhorn/last30days-skill，84579 星，描述寫它會跨 Reddit、X、YouTube、TikTok、HN、Polymarket 等來源做主題研究。這是倉庫自述，本文沒有登入那些網站去驗證覆蓋範圍。kajisho5/ffmpeg-skill，16829 星，描述寫給 coding agent 的本機影片工具、機器可讀合約與 MCP，並寫不走雲、不需要 API 金鑰。p-e-w/heretic，47198 星、AGPL-3.0，描述是不經訓練就修改語言模型。本文不提供修改步驟。

月榜上的技能倉庫與前面的框架發版是兩層。框架決定權限、回合與沙箱。技能倉庫決定代理讀到哪一份流程。星數高的 skills 與 superpowers，不取代你對 Bash allow rule 或 PyPI 釘版的檢查。

## 這個月可以怎麼排升級

第一，搜尋 1.26.1 與 1.26.2，以及那四個指標檔。沒中招再決定要不要評估 1.27.0 的路徑破版。AutoGen 只留參考。

第二，所有還在 Agents SDK alpha 上的服務，補上 max_turns。Claude Code 的 allow rule 與 CLAUDE_CONFIG_DIR 在 2.1.347 之後重跑一輪 CI。Dify 先確認空 token 會 503，再放上成對的密鑰。

第三，Ollama 的分頁會寫磁碟；300 GB 那個模型不要排進一般筆電。SGLang 1.0 先清掉只靠警告才活著的設定。vLLM 0.35 用你自己的 GPU 世代對模型清單。

第四，Playwright 的 --caps=network 與 GitHub 告警更新工具都是寫入能力，token 收到人會批准的範圍。LightRAG 的 MCP 預設唯讀，rc 先複製資料。Inspect 的資料集欄位改成明確對應。Promptfoo 的 Node 版本與自選依賴寫進 CI 映像。

第五，Cursor 多人代理不再帶個人 skills。把團隊流程放到團隊設定，再打開 Team Followups。Codex 0.177.3 的預設模型名稱會變，允許清單要跟著改。空內文的 alpha 不要進值班通報。

## 按角色讀，而不是按星數讀

維護依賴的人先看釘版。agent-framework 的 1.26.1 與 1.26.2 有指標檔名，沒中招就照 11 月 25 日的文章釘 1.26.0。1.27.0 是另一份路徑破版，不要把它寫成事件的官方解除。AutoGen 已封存，62000 星只代表歷史關注。Dify 的空 token 會 503，Promptfoo 的 Node 版本與自選依賴會讓 CI 變紅，Inspect 的欄位對應會讓舊評測讀不到沙箱設定。這些都比「這個倉庫很紅」更接近下週的故障。

寫代理迴圈的人看上限與核准。Agents SDK 的 alpha.6 沒有預設回合上限，alpha.7 的命令重試可以再問一次。Claude Code 2.1.347 收緊 Bash allow rule 與設定目錄。Pydantic 的 untrusted_paths 用來排除 vendor 與 submodule。Mastra 的 runPins 讓同一輪不要中途換模型。Haystack 的額外回答仍保留原本的 exit_reason。Playwright 的網路能力要顯式打開。這些句子都來自我讀過的 notes，不是一份通用的安全清單。

管機器的人看硬體與磁碟。Ollama 的分頁會寫磁碟，DeepSeek V4.1 Flash 的 notes 寫至少 300 GB VRAM。llama.cpp 的 API 改名與預覽版 Vulkan 是兩條線。SGLang 1.0 會拒絕舊的警告設定。vLLM 0.35 的模型清單綁著 GPU 世代。ComfyUI 的稀疏注意力用品質換速度，而且是 GPL-3.0。

用團隊頻道跑編碼代理的人看計費與個人設定。Cursor 12 月 7 日之後，引導的人被計費，個人 skills 不載入。Codex 0.177.3 的預設模型名稱會變。Copilot CLI 碰到帳號上限時改為等待。空內文的 Codex alpha 不要進通報。

## 這次故意沒寫進去的

月榜上還有資安測試與漏洞相關的倉庫。那些頁面我沒有做成教學，也不在這篇提供步驟。heretic 只保留倉庫描述與 AGPL-3.0、47198 星，沒有修改模型的做法。last30days-skill 的跨站研究是倉庫自述，我沒有登入那些網站核對覆蓋範圍。ffmpeg-skill 描述裡的工具數量也是自述。

若干定價頁、Groq 的價格、Sakana 與 Proton 的產品文、以及第三方趨勢站的每週增星，這次沒有當成事實來源。星數一律用 12 月 15 日的 GitHub API。月榜頁只用來說明當天看得到哪些倉庫。OpenCode 倉庫當天是 233177 星、MIT，描述是開源 coding agent；我沒有打開它的 changelog，所以不寫版號。fish-realtime 當天只有約一百星且授權欄位是 NOASSERTION，沒有放進正文。

同一天的讀數會移動。OpenClaw、Orca、skills 這類倉庫，幾小時內可能差幾十到幾百星。引用時請寫觀察日，並重新查 API，不要把這篇的數字做成永久榜。

若只能排一個下午，順序仍然是：先搜尋那兩個 PyPI 版本與四個指標檔，再給 Agents SDK 補上回合上限，然後看 Dify 的 503 與 Claude Code 的 Bash 規則。本機模型與月榜技能可以排在依賴與權限之後。技能倉庫的星數很高，代表很多代理會讀到那些流程；它不代替你檢查 allow rule、token 與釘版。Orca 與 t3code 的描述都是在管既有的編碼代理，不是另一套模型。CLI-Anything 與 ffmpeg-skill、stitch-skills 則是把既有軟體或素材流程交到代理手上。接進生產前，仍要用這篇前面的權限與沙箱句子，看那個代理能不能讀、能不能寫、失敗時會不會繼續打模型。

ComfyUI 若會被包進要散布的工具，先處理 GPL-3.0。FunASR 的時間戳修復只改格式。F5-TTS 的程式授權是 MIT，權重另計。Qdrant 的加速倍數留在 changelog 的區間裡，用你的查詢形狀重測。LightRAG 先複製資料。Registry 的目錄不要當成安全審查。這些取捨都已經寫在各則 notes 裡，總整理只是把它們排成可以執行的順序。

寫給同事的版本可以更短。第一段只留三個動作：搜尋兩個壞版本、給預覽版代理加上回合上限、確認 Dify 空 token 會失敗。第二段用五行列出本週不要混讀的配對：OpenClaw 的 beta 與非預覽、llama.cpp 的穩定版與 Vulkan 預覽、ADK 的 2.16.1 與實驗性 GroundingPlugin、SGLang 的警告與 1.0 的拒絕、Cursor 的多人計費與個人 skills。第三段附上觀察日 2026-12-15，並註明星數會變。這樣一份通報不會把月榜星數寫成功能已經可用，也不會把 release 標題裡被截斷的 sandbox 或目錄服務寫成已驗證的安全邊界。

需要深入時，再回到各專案的 release 原文。這篇的句子都能在那些頁面找到對應，找不到對應的數字就沒有寫進來。下次若要更新月榜，重新打開 GitHub trending 與 API，不要沿用今天的 stargazerCount。

## 參考來源

- 月榜頁：https://github.com/trending?since=monthly
- Agent Framework 事件：https://devblogs.microsoft.com/agent-framework/microsoft-agent-framework-repository-update/
- OpenClaw releases：https://github.com/openclaw/openclaw/releases
- Claude Code changelog：https://code.claude.com/docs/en/changelog
- Cursor changelog：https://cursor.com/changelog
- Codex rust-v0.177.3：https://github.com/openai/codex/releases/tag/rust-v0.177.3
- SGLang v1.0.0：https://github.com/sgl-project/sglang/releases/tag/v1.0.0
- Ollama v0.40.22：https://github.com/ollama/ollama/releases/tag/v0.40.22
- Inspect 0.3.297：https://github.com/UKGovernmentBEIS/inspect_ai/releases/tag/0.3.297
- anthropics/skills：https://github.com/anthropics/skills
- obra/superpowers：https://github.com/obra/superpowers
- stablyai/orca：https://github.com/stablyai/orca
- pingdotgg/t3code：https://github.com/pingdotgg/t3code
', 'https://github.com/trending?since=monthly', timestamptz '2026-12-15 09:20:00+00');

COMMIT;
