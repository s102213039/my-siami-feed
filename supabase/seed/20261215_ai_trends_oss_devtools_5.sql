BEGIN;

-- 第五輪：MCP 生態原始碼導讀。程式與說明來自 /tmp 的當日淺層 clone。

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：Filesystem MCP 如何把目錄鎖在命令列上', 'filesystem 伺服器只碰命令列給的目錄。--read-only 會拿掉寫入工具，--read-only-dir 則讓寫入工具留下但拒絕受保護路徑。入口在 index.ts。', '這個伺服器是 Node.js 程式，npm 套件名是 `@modelcontextprotocol/server-filesystem`。README 寫它能讀寫檔案、建立與刪除目錄、搬移、搜尋與讀取中繼資料，但只能碰允許的目錄。允許目錄由命令列傳入。Roots 被寫成 2025 年客戶端的便利功能，協定版本 2026-07-28 已標成棄用，新連線不能用它。

## 入口怎麼啟動

`index.ts` 檔頭註解寫：這個檔是套件的 bin。它解析 `--read-only`、`--read-only-dir` 與允許目錄，解析路徑後，用 SDK 的 `serveStdio` 在標準輸入輸出上提供服務。同一支工廠同時回答 2026-07-28 客戶端（`server/discover`，沒有握手）與 2025 年客戶端（`initialize`，然後才有 Roots）。若加上 `--transport streamable-http`，改走 `http.ts`。註解寫這種傳輸到不了 Roots，目錄必須在命令列給定。`main()` 只在這個檔是行程入口時執行，測試匯入模組不會啟動伺服器。`main` 接收 argv 與標準串流，測試才能在行程內走真正的啟動路徑。

`resolveAllowedDirectories` 會展開家目錄、做成絕對路徑，並用 `realpathWithRetry` 解開符號連結。註解說明 macOS 上 `/tmp` 會指到 `/private/tmp`，所以同時保留原始絕對路徑與解析後路徑。路徑必須是合法 UTF-8。註解寫尾端空白或引號是 POSIX 檔名的一部分，不能修剪，否則會放行少了那個字元的兄弟路徑。目錄不存在時，解析失敗就用正規化後的絕對路徑，但 README 對 `--read-only-dir` 更嚴：讀不到的目錄會讓伺服器拒絕啟動。

## 唯讀怎麼落地

`--read-only` 只註冊標了 `readOnlyHint: true` 的工具。沒有這個註記的寫入工具，例如 `write_file` 與 `edit_file`，根本不會列出來，呼叫會變成未知工具。README 寫伺服器自己執行這條規則，不看客戶端允許什麼，npx 與 Docker 一樣，兩種協定年代都適用。

`--read-only-dir` 只保護指定目錄，其他目錄仍可寫，所以寫入工具仍會列出。寫入目標落在受保護目錄時拒絕，錯誤句子的形狀是 `Access denied - read-only directory:`。`move_file` 的來源或目的地在裡面、或包含它，都會拒絕，避免把上層目錄搬走。`copy_file` 可以從裡面複製出去，不能複製進去。`edit_file` 即使 `dryRun` 也拒絕。檢查用解析後的位置，可寫目錄裡的符號連結不能繞進去。寫入前還會用目錄身份比對，避免檢查後、寫入前目錄被改名換位。Windows 上 README 寫伺服器無法把寫入錨在已檢查的目錄，所以只是縮小窗口，不是關死。伺服器會一直開著這些目錄，因此所在磁碟區在伺服器停止前不能卸載。

## 怎麼跑、適合誰

建議命令是 `mcp-server-filesystem /path/to/dir1 /path/to/dir2`。選項可以出現在目錄前後。`--` 結束選項，所以真的叫 `--read-only` 的目錄要放在它後面。`--confine-roots` 把 2025 年客戶端的 Roots 限制在命令列給的目錄裡。README 寫 Roots 會整個換掉允許清單，但 Roots 不談寫入，所以不能解除唯讀。

適合把代理關在一個工作區裡讀寫檔案的人。不適合拿來當沒有邊界的全機檔案工具。命令列目錄是唯一在每個協定版本都有效的方法。這次只讀了 README 與 `index.ts` 的啟動段，沒有逐一打開每個工具實作，寫入工具的名字以 README 列出的為準。

## 啟動失敗與寫入拒絕要分開看

路徑不是合法 UTF-8，或解析後出現取代字元，伺服器會在啟動時拒絕，並指出是哪一個參數。README 要你把該目錄與它上面的每一層都改成合法 UTF-8。指到它的符號連結即使自己的名字合法也會被拒，因為目標會被解析。這和「目錄暫時不存在所以先用絕對路徑」不是同一條路。一般允許目錄解析失敗時，`index.ts` 的註解說改用正規化絕對路徑。`--read-only-dir` 則要求目錄現在就存在且是目錄，否則不啟動，避免一個釘不住的路徑被當成可寫。

寫入時的拒絕發生在工具已經列出來之後。全域 `--read-only` 是另一種：寫入工具根本不註冊，客戶端列表裡看不到，呼叫變成未知工具。兩者不要混成一句「不能寫」。前者是路徑被拒，後者是工具不存在。巢狀在唯讀目錄裡的目錄也是唯讀，就算你又把它當成可寫目錄傳進去。標記在啟動時固定。2025 年客戶端用 Roots 換允許清單時，也不能把唯讀標記拿掉。`--confine-roots` 只限制 Roots 能換到哪些目錄，不負責寫入政策。

適合代理的工作區應該在命令列講死，並用作業系統權限或 Docker 的唯讀掛載再擋一層。README 把這句寫成縱深防禦。HTTP 模式沒有 Roots，目錄更只能來自命令列。測試匯入不會啟動，是因為 `main` 看自己是不是行程入口。你若在別的程式裡匯入這個模組，不該期待伺服器已經在聽。這次沒有讀完每個工具的實作檔，搜尋與中繼資料的參數表以 README 後段為準，不在這篇補上沒讀到的旗標。命令列是邊界，不是建議。少傳目錄時，解析函式的註解寫：若有給目錄但沒有一個能用，行程會結束。一個都沒給是否允許，要看函式後段，這次沒讀完，不猜。符號連結在啟動時解開，是為了之後用真實路徑比對，而不是為了讓代理跟著連結走到允許範圍外。尾端字元不修剪，是為了避免放行名字少一個字的路徑。這些都是安全註解，不是格式偏好。把伺服器放進容器時，允許目錄應是掛載進去的路徑，並用唯讀旗標再擋一層。宿主工作目錄與家目錄會被拼進相對路徑與波浪號，拼完還會再查一次是否為合法文字。代理不該假設自己看到的路徑字串等於伺服器解析後的路徑。

## 參考來源

- https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem
- 本機 clone 的 `src/filesystem/README.md` 與 `src/filesystem/index.ts`
', 'https://github.com/modelcontextprotocol/servers/tree/main/src/filesystem', timestamptz '2026-12-15 16:00:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：Git MCP 用型別簽名產生工具', 'git 伺服器是早期開發中的 Python 程式，建在 MCPServer 上。repo_path 不展開家目錄或環境變數。未知工具在進 MCPServer 之前就回 JSON-RPC -32602。', 'README 稱它是讓大型語言模型讀取、搜尋與操作 Git 倉庫的 MCP 伺服器。它要求 MCP Python SDK 2.x，範圍是 `mcp>=2.3,<3`。說明寫它建在高階 `MCPServer` 上：每個工具是有型別的 Python 函式，SDK 從簽名推出輸入結構。README 同時寫它仍在早期開發，工具可能再變。

## 工具契約寫在 README，工廠寫在 server.py

`repo_path` 照字面用。開頭的 `~`、`$NAME` 或 `${NAME}` 都不展開，相對路徑相對伺服器的工作目錄。README 列出的工具包括 `git_status`、未暫存與已暫存的 diff、跨分支或修訂範圍的 `git_diff`、`git_commit`、`git_add`。`git_diff` 的 `target` 可以是分支、提交，或 `a..b`、`a...b`。省略的一端是 `HEAD`，端點必須能解析，而且不能以 `-` 開頭。`context_lines` 預設 3，至少 0。

`git_commit` 在沒有暫存內容時會失敗，除非合併進行中、存在 `MERGE_HEAD`，那時 git 也允許空提交，而且這次提交會結束合併，父提交是 `HEAD` 與每一個 `MERGE_HEAD`，合併狀態會被清掉。若留下 `git merge --autostash` 的 `.git/MERGE_AUTOSTASH`，伺服器拒絕結束合併，也不會把暫存改動套回去，要改用真正的 `git commit`。`git_add` 的 `files` 是非空陣列，`["."]` 表示全部。索引沒變時，回傳說沒有東西被暫存。

`server.py` 的 `create_server` 建立名為 `mcp-git` 的 `MCPServer`。註解寫說明文字會同時出現在 2025-11-25 的 `initialize` 結果與 2026-07-28 的 `server/discover` 結果。工具清單不會變，所以不提供 `subscriptions/listen`，新協定的能力也標 `listChanged` 為假。若啟動時給了倉庫路徑，根目錄在此時固定，之後每次呼叫對這個紀錄檢查，不再重新解析設定路徑。

## 未知工具先被擋下

`reject_unknown_tools` 在中介層檢查。註解寫未知工具應是協定錯誤，JSON-RPC `-32602`。`MCPServer` 仍會把未知工具回成 `isError` 結果，所以這裡在它查表之前先看名字，呼叫即使沒有 `repo_path` 也回未知工具。這段註解還寫，等 SDK 自己做這件事就可以拿掉。`MCPServer` 會把同步工具放進工作執行緒，註解提醒兩個呼叫可以同時發生。另一段寫 `wraps` 保留簽名，因為 `MCPServer` 靠簽名做結構。

傳輸在 `transport.py`，`run` 接收 `MCPServer` 與傳輸字串。`__init__.py` 的 `main` 接收倉庫路徑、是否詳細與傳輸。這次沒有把每個 git 子命令的實作讀完，diff 與 commit 的行為以 README 與 `create_server` 附近的註解為準。

## 怎麼用、限制在哪

適合讓代理看狀態、看差異、暫存與提交，而且你接受路徑照字面解釋的人。不適合假設它會展開家目錄或環境變數。早期開發的句子表示工具名單還會變。Python SDK 必須是 2.x。未知工具不會被包裝成工具錯誤文字，而是協定錯誤。這篇沒有執行伺服器，也沒有列出 README 後段還沒讀到的工具。若要提交，先確認有東西被暫存，合併中的自動暫存不要交給這個工具收尾。

## 路徑、合併與錯誤碼要一起測

相對路徑相對的是伺服器行程的工作目錄，不是呼叫端編輯器開著的資料夾。代理若傳 `~/repo` 或 `$HOME/repo`，伺服器不會展開，多半會找不到倉庫。這是 README 寫明的字面規則。啟動時若給了一個倉庫，`create_server` 會把根記下來，之後不再對設定路徑做第二次解析。沒有在啟動時給倉庫，則每次呼叫自己帶 `repo_path`。兩種用法不要假設路徑規則不同，字面解釋仍然適用。

提交工具不是 `git commit --allow-empty`。沒有暫存就失敗。合併進行中是例外，因為 git 自己允許空提交來結束合併。自動暫存留下的 `MERGE_AUTOSTASH` 被明確排除：伺服器不套回那些改動，也不結束合併。這是為了避免代理以為合併已經乾淨，其實工作區還有被藏起來的修改。要收尾就改用真正的 git。`git_add` 傳 `["."]` 會暫存全部，索引沒變時回傳的是說明，不是錯誤。diff 的範圍語法有兩種點號，省略的一端是 `HEAD`，以減號開頭的端點會被拒，避免被當成旗標。

未知工具走協定錯誤，已知工具的失敗才是工具結果。代理若把所有失敗都當成「工具回了一段文字」，會漏掉 `-32602`。註解承認這層是補 SDK 的行為，SDK 改了之後這段中介可能拿掉。同步工具在工作執行緒裡跑，兩個呼叫可以重疊，所以不要假設倉庫鎖定由這個伺服器串行化。早期開發的句子表示名單還會變。這篇沒有把 README 後段的每一個工具名抄完，使用前應把工具清單讀完，不要只靠這裡的五個名字。簽名被保留是因為結構來自函式，不是手寫的 JSON。改參數名會改工具結構。同步函式進工作執行緒，代表慢的 git 不會堵住事件迴圈，也代表兩個寫入可能交錯。倉庫本身的鎖不由這段中介保證。傳輸層只負責把已建好的伺服器跑在選定的傳輸上，工具名單不在那裡決定。詳細旗標與預設倉庫路徑進 `main`，這次沒有讀完那個函式的每一行，所以不描述預設傳輸字串。使用前把 README 的工具表讀完，尤其是會改歷史或工作區的那些。早期開發的警告表示今天的參數明天可能改名。SDK 必須停在 2.x，3 尚未被這份需求接受。代理若要提交，應先看狀態與未暫存差異，再明確暫存，最後才提交。不要把三步合成一個沒有出現在工具表裡的命令。範圍 diff 的兩種點號意義不同，省略端點時不要自己補分支名。錯誤若是協定碼，就不要再把同一個名字重試成另一種參數。這篇的程式只讀到工廠與中介，沒有執行 git。倉庫路徑請用絕對路徑，避免工作目錄一變就指錯地方。合併與自動暫存的規則只在提交工具，不要套到 diff。

## 參考來源

- https://github.com/modelcontextprotocol/servers/tree/main/src/git
- 本機 clone 的 `src/git/README.md` 與 `src/mcp_server_git/server.py`
', 'https://github.com/modelcontextprotocol/servers/tree/main/src/git', timestamptz '2026-12-15 16:05:00+00');

COMMIT;
