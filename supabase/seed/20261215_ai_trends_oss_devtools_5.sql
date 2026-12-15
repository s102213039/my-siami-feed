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

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：Fetch MCP 預設拒絕私網位址', 'fetch 伺服器把網頁收成 Markdown，預設拒絕私網與雲端中繼資料位址，每個重新導向再查一次。正文最多讀 5 MiB。', 'README 寫這個伺服器讓模型抓網頁，並把 HTML 收成比較好讀的 Markdown。它要求 MCP Python SDK 2.x，範圍是 `mcp>=2.3,<3`。Python 要 3.11.5 以上。`uvx` 會自己找解譯器。注意區塊寫它能碰到本機與內部位址，因此有風險。預設拒絕私人、迴路、鏈路本地與其他非公開位址，包括 `169.254.169.254`，每個重新導向都再查。`--allow-private-ips` 才關掉檢查。

## 參數、分段與錯誤

工具名是 `fetch`。`url` 必填。`max_length` 預設 5000 字元，`start_index` 預設 0。`raw` 預設否。`timeout_ms` 從 100 到 600000，沒另外設定時沿用伺服器的 30000。註記是唯讀、非破壞、冪等，且 `openWorldHint` 為真。同名 prompt 也要 `url`。

失敗的抓取，包括 robots、連不上、HTTP 錯誤、私網被拒、代理不能用、正文過大，以及參數不符，都是 `isError: true` 的工具結果，文字以 `Error executing tool fetch:` 開頭。不存在的工具是 JSON-RPC `-32602`。prompt 抓取失敗時，prompt 仍返回，訊息裡放原因。HTML 的 Markdown 開頭放標題，順序是 `og:title`，然後在標題包含它時用 `h1`，再否則用 `title` 或 `h1`。已經以它開頭、raw、或簡化失敗，就不加。請求先要 Markdown：`Accept: text/markdown, text/html;q=0.9, */*;q=0.8`。站台若直接回 `text/markdown`，原樣返回。`raw` 改要 `*/*`。

## 程式裡的上限

`fetch_url` 接收網址、使用者代理、是否強制 raw、逾時、代理、是否允許私網、允許主機、是否查 robots、是否用 readability。文件字串寫，打開 robots 時每個重新導向 hop 都查自己來源的 robots.txt，最初網址由呼叫端先查。伺服器只連檢查過的位址，避免換位址再取。走代理時由代理解析，伺服器查不到最終位址。自己解析不了的名字完全不查。正文最多 5 MiB，即 5242880 位元組，解碼後計算，解碼也在上限停。壓縮前另加 64 KiB 的餘裕。只收 gzip 與 deflate。`Content-Length` 超過就在讀正文前拒絕。`max_length` 只在已讀內容裡翻頁，不提高上限。兩代協定都說：新客戶端用 `server/discover`，舊的用 `initialize`，由第一個請求決定。`ping` 只在舊連線回答。

## 怎麼用

適合分段讀公開網頁。不適合假設預設能讀內網。代理與重新綁定的例外要讀完再關檢查。5 MiB 與 5000 字是說明數字，這篇沒有抓頁。工具與 prompt 的結構來自型別與欄位說明。大小限制擋的是記憶體，不是整個傳輸時間。說明寫逾時作用在每次讀取，不是整次傳輸，很慢的正文要靠客戶端取消。分塊標頭也不計入上限。這些句子決定你不能只靠 `max_length` 當安全邊界。

私網開關是全域風險，不是單一網址的允許清單。允許主機是函式的另一個參數，README 的自訂節這次沒有讀完，不補它的命令列寫法。預設拒絕已經點名中繼資料位址，打開開關前要知道雲端主機上的後果。robots 超過上限時不拒絕整份，規則只讀前 5 MiB。重新導向本身的正文不讀。這些細節都在說明的大小一節，和工具參數的 5000 字不是同一個限制。

程式與說明要對在一起讀。`fetch_url` 回傳的是給模型的內容，加上一段狀態前綴，不是原始套接字。重新導向的 hook 在第一個請求跳過 robots，因為呼叫端已經查過，其後每個 hop 才查。這表示你不能假設只有最終網址被檢查。私網檢查包在建立客戶端的地方，旗標為假時才套上。代理網址存在時，說明已承認最終位址不在伺服器手上。所以開代理等於把位址政策交給代理。沒有代理時，換位址的攻擊被「只連檢查過的位址」這句擋下。兩種部署的風險不同，不要用同一句話描述。

內容協商讓支援 Markdown 的站少一次轉換，忽略標頭的站仍走 HTML 簡化。raw 放棄這個偏好，是為了看到站台預設的內容。標題前置是為了抽取時被丟掉的重複標題還能留在開頭。這些都是可讀性，不是安全控制。安全控制是位址、大小、編碼與 robots。模型若只看前 5000 字，應用 `start_index` 往後翻，直到上限為止的內容都被讀進記憶體，只是沒一次交出去。這也是說明要把兩道限制分開的原因。

協定年代由第一個請求決定，工具行為兩邊相同。舊方法只在舊連線存在。新客戶端不要送 `ping` 並期待有回應。伺服器仍是 `MCPServer` 上的裝飾函式。未知名字走協定錯誤，已知工具的失敗走工具結果。代理要能分辨這兩種，才不會把私網拒絕當成伺服器壞掉。這篇沒有把安裝命令後段抄完，Python 版本與 SDK 範圍是已讀到的硬條件。安裝後先用公開網址試一次，確認私網位址會被拒，再決定要不要開開關。分段讀時把 start_index 往後加，不要以為把 max_length 加大就能超過正文上限。編碼不是 gzip 或 deflate 會被拒，這包含一次套用多種編碼。標題前置只為了可讀，不能當成頁面真的有那個標題標籤。兩代協定的工具行為相同，但舊方法不會出現在新連線。代理應把協定錯誤與工具錯誤分成兩條處理。這篇沒有測量延遲，也沒有列出全部命令列旗標。使用前把自訂逾時與代理那一節讀完，再放到會碰到內網的機器上。公開網站先確認被拒的是私網而不是 robots。分段索引從零開始。raw 與簡化是兩種正文，不要混著解析標題。代理例外要單獨做威脅模型，不能和直連的位址釘選說成同一道牆。先在公開網站驗證工具錯誤與協定錯誤長得不一樣，再決定代理怎麼分支處理。私網拒絕不應重試成放行。

## 參考來源

- https://github.com/modelcontextprotocol/servers/tree/main/src/fetch
- 本機 clone 的 `src/fetch/README.md` 與 `server.py` 的 `fetch_url`
', 'https://github.com/modelcontextprotocol/servers/tree/main/src/fetch', timestamptz '2026-12-15 16:10:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：GitHub MCP 的遠端位址與 stdio 設定', '官方伺服器用 Go 寫成。遠端位址在 api.githubcopilot.com。本機 stdio 會組 token、工具集、唯讀與鎖定模式，高風險 OAuth 範圍要另外打開。', 'README 寫這個伺服器讓 AI 工具連到 GitHub，讀倉庫與檔案、管理 issue 與 PR、看程式與工作流。案例包含 Actions、安全發現、Dependabot、討論與通知。Go 模組路徑是 `github.com/github/github-mcp-server/v2`。匯入必須帶此前綴。從倉庫編譯不需要一層 `v2` 目錄。既有 `v2.0.0` 標籤早於路徑修正，不能當模組，要等新標籤或用含修正的偽版本。

## 遠端最短，本機看得到旗標

遠端由 GitHub 代管。JSON 的類型是 `http`，位址是 `https://api.githubcopilot.com/mcp/`。VS Code 要 1.101 以上才寫了遠端與 OAuth。同一張表有 PAT 欄，這次沒有抄完每個鍵。主機不支援遠端時，說明叫你用本機版。本機安裝的後段這篇沒讀完，不補 Docker 命令。

`main.go` 用 cobra。根命令 Use 是 `github-mcp-server`。`stdio` 子命令短說明是 Start stdio server。我讀到的路徑組 `StdioServerConfig`：版本、host、token、工具集、工具、功能、唯讀、匯出翻譯、命令日誌、日誌路徑、內容視窗、鎖定模式、insiders、排除工具、倉庫存取快取 TTL。沒有靜態 token 時改走 OAuth。範圍預設是標準集合，`delete_repo` 這類高風險範圍要用 `--oauth-scopes` 明確加入。測試顯示 stdio 有 `app-id`，http 沒有。http 有 `authorization-server`，stdio 沒有。環境變數 `GITHUB_AUTHORIZATION_SERVER` 會進 viper。

## 兩種部署不要混

唯讀與鎖定在設定結構裡，不等於 OAuth 範圍自動變小。內容視窗的預設數字這次沒讀到，不補。TTL 是 duration，以指標傳入。版本、提交與日期由 ldflags 寫入，根命令把它們印出來。遠端路徑最短，但要主機支援，政策文件這次沒讀。本機路徑看得到 token 與 OAuth 分岔。高風險範圍不會因為登入就全開。`v2` 是匯入路徑，不是資料夾。PAT 與 OAuth 的 JSON 不要混貼。stdio 與 http 的旗標集合不同，測試已經斷言一部分旗標只在一邊。

適合把代理接到你有權限的 GitHub 資料。不適合假設遠端位址會接受任意自簽 token 格式，那不在我讀的段落。本機若沒有 token 又沒走完 OAuth，stdio 配置裡的 Token 欄位就是空的，後續行為要看 `ghmcp` 套件，這次沒打開。排除工具與啟用工具集是兩份清單，程式分別解析，不要合成一個旗標。鎖定模式與 insiders 也是布林設定，名稱在結構裡，語意要再讀使用文件，這篇只確認它們會被放進 stdio 設定。

快取 TTL 讓倉庫存取結果不必每次重查，時間由旗標決定。內容視窗限制一次交回多少內容，數字未讀就不寫預設。命令日誌與日誌檔路徑是除錯用，打開前記得日誌可能含倉庫內容。匯出翻譯是另一個布林，和唯讀無關。這些欄位一起出現，代表本機伺服器的行為主要由啟動旗標決定，而不是由遠端主機的政策決定。選遠端就走代管位址與主機支援的登入。選本機就把旗標寫清楚，尤其是唯讀與範圍。

本機設定結構把很多開關放在同一次啟動。工具集、個別工具與排除清單同時存在，代表可以先開一組再拿掉其中幾個。功能清單是第三份，和工具不是同一個鍵。程式對三份都做了解析錯誤處理，鍵名錯了會回傳錯誤而不是靜默忽略。這是我在 stdio 路徑讀到的行為。http 路徑的旗標集合不同，不能假設同一份設定檔兩邊都能用。測試已經用查找旗標的方式證明 `app-id` 只在 stdio，授權伺服器只在 http。寫部署文件時應分成兩節。

OAuth 的註解把高風險範圍隔開。登入成功不代表能刪倉庫。要刪除類操作必須在範圍旗標裡點名。這和唯讀模式是兩層：唯讀是伺服器少註冊寫入工具，範圍是權杖本身沒有那些權限。兩層可以同時開，也可以只開一層。遠端代管伺服器的範圍由主機的登入流程決定，不由這段 Go 的 stdio 註解自動套用。不要把本機註解抄成遠端的保證。

模組路徑修正是給用 Go 引用這個套件的人。只跑預編二進位的人不會寫 import。但若你在自己的程式裡引用，舊標籤會失敗，這是 README 寫明的。偽版本只是過渡。版本號印出的是建置變數，沒有 ldflags 時就是原始碼裡的占位字。除錯時先看印出的版本，再對倉庫。這篇沒有編譯，所以不報告一個實際的版本字串。日誌若打開，可能含命令與倉庫內容，路徑要放在你信任的位置。鎖定與 insiders 只確認被傳入設定，不在這裡解釋產品行為。遠端位址是說明書裡的完整 URL，路徑末尾的斜線也保留。VS Code 版本下限只針對遠端與 OAuth 那句，不表示本機 stdio 有同樣的編輯器版本要求。政策文件沒讀，就不能說哪些組織開關會擋伺服器。Go 模組的舊標籤問題只影響用原始碼當依賴的人。預編二進位的使用者看印出的版本即可。stdio 與 http 請分開寫啟動命令。高風險範圍、唯讀與排除工具是三個獨立開關。第一次用唯讀加上最小工具集，確認代理只做得到你允許的事，再逐項打開。這篇沒有登入，也沒有建立 issue。遠端與本機的設定檔請分開保存。工具排除與工具啟用同時存在時，先寫你要留下的最小集合。高風險範圍保持預設關閉，直到有人明確要求。版本印出若仍是占位字，代表這次執行沒用建置參數。遠端位址與本機命令不要寫進同一份設定，也不要共用同一組範圍假設。唯讀請在本機旗標裡明確打開。

## 參考來源

- https://github.com/github/github-mcp-server
- 本機 clone 的 `README.md` 與 `cmd/github-mcp-server/main.go`
', 'https://github.com/github/github-mcp-server', timestamptz '2026-12-15 16:15:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：Playwright MCP 用無障礙快照操作瀏覽器', '@playwright/mcp 0.0.87 以無障礙樹操作頁面。cli.js 轉給 Playwright 的 MCP 命令。允許來源與檔案範圍都不是安全邊界。', '這份 clone 的套件名是 `@playwright/mcp`，版本 `0.0.87`，授權 Apache-2.0，`engines.node` 是 `>=20`。相依的 `playwright` 與 `playwright-core` 都釘在 `1.67.0-alpha-2026-12-14`。`mcpName` 是 `io.github.microsoft/playwright-mcp`。二進位 `playwright-mcp` 指向 `cli.js`。README 說它讓模型用結構化的無障礙快照操作網頁，不靠截圖，也不靠看圖的模型。

## 進入點做了什麼

`cli.js` 很短。若 argv 含 `install-browser`，它把那個字換成 `install`，交給 Playwright 的安裝程式。其餘情況讀 `package.json`，把版本印成 `Version ` 加上套件版本，再呼叫 `tools.decorateMCPCommand`。真正的工具實作在 `playwright-core` 的 bundle 裡，這份倉庫的進入點只負責把命令列交出去。README 的標準設定是 `npx` 配 `@playwright/mcp@latest`。這次讀的是 clone 裡的 `0.0.87`，`latest` 標籤當下指向哪一版，這份檔案沒有寫。

## 快照與命令列怎麼選

README 把這個套件和 Playwright CLI 分開。它寫，寫程式的代理愈來愈常走命令列加技能，因為命令列不必把整份工具綱要和冗長的無障礙樹塞進上下文。MCP 仍適合要維持瀏覽器狀態、反覆看頁面結構的迴圈，例如探索、自我修復的測試，或長時間自己跑的流程。三個特點寫在同一節：用無障礙樹而不是像素、不需要視覺模型、工具套用比較確定。需求是 Node.js 20 或更新，以及任何 MCP 客戶端。README 點名 VS Code、Cursor、Windsurf、Claude Desktop、Goose、Grok、Junie。

## 哪些旗標不是安全邊界

產生出來的選項表很長，這裡只記會影響邊界判斷的幾條。`--allowed-origins` 的說明寫：預設允許全部，它不是安全邊界，也不影響重新導向。`--blocked-origins` 在允許清單之前評估；沒用允許清單時，沒被擋的請求仍放行，同樣寫明不是安全邊界、不影響重新導向。`--allowed-hosts` 預設是 localhost、迴環位址，以及 `--host` 傳入的主機；其他主機要明確列出，`*` 會關掉主機檢查。`--allow-unrestricted-file-access` 允許工作區根以外的檔案，也允許任意 `file://`。預設只限工作區根，沒有根就用目前工作目錄，而且擋住 `file://`。設定檔註解把這道限制寫成方便用的護欄，故意繞過並不難，真正的安全要靠客戶端權限。`--no-sandbox` 關掉通常有沙箱的行程類型，對應環境變數是 `PLAYWRIGHT_MCP_SANDBOX=false`。`--sandbox` 則是把通常沒沙箱的類型打開。

瀏覽器預設是有視窗的。`--headless` 才改成無頭。`--idle-timeout` 在多久沒有完成的工具呼叫後關掉瀏覽器，下一次呼叫再啟動。說明寫無頭預設一小時，有視窗預設永不關閉，`0` 停用。設定檔的 `timeouts.idle` 再補一句：命令列會把整個工作階段關掉，而不是重新啟動。動作逾時預設 5000 毫秒，導覽 60000 毫秒，每次動作後等待 settle 預設 500 毫秒。`--caps` 的選項表列出 `vision`、`pdf`、`devtools`。工具一節另外用 `--caps=` 標出 config、network、storage、devtools、vision、pdf、testing。兩處用詞不完全同一份清單，寫設定時以你要開的那一節為準。

## 設定檔、逾時與使用者資料

`--config` 指向 JSON。瀏覽器名稱可以是 chromium、firefox、webkit。命令列的 `--browser` 還列出 chrome、msedge。`--isolated` 把設定檔留在記憶體，不寫磁碟。關閉瀏覽器後，這次的儲存狀態就沒了，可用 `--storage-state` 先載入 cookie 與 local storage。持久設定檔預設路徑：macOS 在 `~/Library/Caches/ms-playwright/mcp-{channel}-{workspace-hash}`，Linux 在 `~/.cache/ms-playwright/` 下同樣的目錄名，Windows 在 `%USERPROFILE%\AppData\Local\ms-playwright\`。雜湊來自客戶端的工作區根，不同專案會分開。README 用重要提示寫：同一份持久設定檔同時只能給一個瀏覽器，共用工作區的客戶端會衝突。要平行跑，額外的客戶端加 `--isolated`，或各用不同的 `--user-data-dir`。`--extension` 接到已開著的 Edge 或 Chrome，需要 Playwright 擴充功能。`--port` 開 HTTP。範例是 `npx @playwright/mcp@latest --port 8931`，客戶端 URL 寫 `http://localhost:8931/mcp`。說明寫，沒有顯示器或從 IDE 工作行程跑有視窗瀏覽器時，要在有 `DISPLAY` 的環境啟動，並加上這個埠。

`--image-responses` 可為 allow、omit、only，預設 allow。only 時，帶圖的回應只留圖、不留文字。`--snapshot-mode` 是 full 或 none，預設 full。`--snapshot-boxes` 在快照裡加視埠相對的方框。`--redact-url-params` 把列出的查詢與片段參數值換成 `<redacted>`。`--secrets` 指向 dotenv 檔。`--codegen` 預設 typescript，也可選 python、java、csharp、none。`--mobile` 模擬通用手機，Chromium 用 Pixel 10、WebKit 用 iPhone 17，不能和 `--device` 一起用。

## 工具怎麼對到快照

核心工具裡，`browser_click` 的 `target` 是快照裡的元素參照，或一個唯一選擇器。`element` 是給人讀的說明，用來取得互動許可。唯讀標成 false。`browser_find` 在目前頁面的無障礙快照裡搜文字或正則，回傳少量上下文，README 寫這比整份快照便宜。`browser_navigate` 只收 URL。`browser_evaluate` 在頁面或元素上跑 JavaScript，回傳格式可選 json、string、default。`browser_tabs` 能列出、建立、關閉或選分頁；`isolatedContext` 讓同名上下文共享 cookie，不同上下文彼此隔離。network、storage、devtools、vision、pdf、testing 都要另外開能力才會出現。`browser_pdf_save` 在 pdf 能力下，沒給檔名就存成輸出目錄裡的 `page-{timestamp}.pdf`。testing 能力下有 `browser_generate_locator` 與 `browser_verify_element_visible`。config 能力下的 `browser_get_config` 回傳合併命令列、環境變數與設定檔之後的結果，標成唯讀。

## 容器與程式內嵌

安全一節開頭寫：Playwright MCP 不是安全邊界，並指向 MCP 的安全實務文件。Docker 註記目前只支援無頭 Chromium。映像是 `mcr.microsoft.com/playwright/mcp`。長駐範例把埠 8931 映出來，進入點是 `node /app/cli.js`，參數含 `--headless --browser chromium --no-sandbox --port 8931 --host 0.0.0.0`。自己建映像時，`NODE_VERSION` 從檔案 `NODE_VERSION` 讀。程式內嵌的範例從 `@playwright/mcp` 匯入 `createConnection`，配 `@modelcontextprotocol/sdk` 的 `SSEServerTransport`，連線時把 `launchOptions.headless` 設成 true。這篇沒有啟動瀏覽器，也沒有跑測試。工具名單以 README 產生段落為準，沒有逐一打開 `playwright-core` 裡每個處理函式。

`--init-page` 指向一支 TypeScript，在 Playwright 的 page 物件上執行。README 的例子先授予地理位置、再設經緯度與視埠。`--init-script` 是每個頁面在自己的腳本之前會跑的 JavaScript，例子只設一個全域旗標。`--init-page` 能呼叫 Playwright API，`--init-script` 跑在頁面裡。兩者都是啟動時的頁面狀態，和 `--storage-state` 的 cookie 不是同一層。`--ignore-roots` 不再向客戶端要工作區根，改用目前工作目錄。說明寫這是給會廣告 Roots、卻答不出 Roots 請求的客戶端。`--output-dir` 只影響沒有明確檔名的自動輸出，有明確檔名的檔案仍相對工作區根解析。`--console-level` 從 error 到 debug，每一級包含更嚴重的訊息。`--test-id-attribute` 預設 `data-testid`。這些旗標多數都有同名環境變數，README 寫在選項表的 env 欄。寫代理設定時，命令列、環境變數與 `--config` 會合併，最後結果要用 config 能力的讀取工具看，而不是假設某一層蓋過另一層。檔案上傳的 `paths` 要絕對路徑，省略則取消檔案選擇器。拖放檔案同樣要絕對路徑。相對路徑只出現在結果要存檔、且說明寫明相對工作區根的那些參數。

## 參考來源

- https://github.com/microsoft/playwright-mcp
- 本機 clone 的 `package.json`、`cli.js` 與 `README.md`
', 'https://github.com/microsoft/playwright-mcp', timestamptz '2026-12-15 16:40:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：TypeScript SDK 的 serveStdio 如何釘死協定年代', 'serveStdio 在連線開場選一次年代。initialize 走 2025，帶有效現代信封或後續請求才釘 2026-07-28。探測不會先釘死。', '`packages/server/src/server/serveStdio.ts` 的檔頭把這支函式定義成 2026-07-28 的 stdio 入口，同時讓用 `initialize` 開場的客戶端走 2025。入口擁有傳輸，也擁有這條連線的年代決定。它只在開場分類一次，用和 HTTP 入口相同的「以本文為主」規則，從呼叫者的工廠建出一個伺服器實例，釘在這條連線上，之後每則訊息直接轉交。釘死之後不再逐則重判年代。註解寫這和 `createMcpHandler` 在實例存在前先分類 HTTP 請求是同一套。

## 開場的四種結果

檔頭把開場分成幾條。`initialize`，或任何沒有信封聲明的訊息，開的是 2025 工作階段：工廠建舊實例，連線釘在上面。`legacy` 預設是 `serve`。設成 `reject` 時，開場請求會收到不支援的協定版本錯誤，錯誤裡列出支援的現代修訂；沒有聲明的通知被丟掉，連線仍開著，等現代開場。帶有效 `_meta` 信封、且信封裡的修訂是這支入口支援的現代版本時，連線釘到現代實例，並裝上只給現代用的處理器。`server/discover` 會用一個樂觀建出的現代實例回答，但還不釘連線。註解寫規格允許客戶端先探測，再繼續送現代請求（那時才釘成現代），或在沒有共同的現代修訂時退回 `initialize`。退回時，探測實例丟掉，另建一個新的舊實例來做握手。現代年代一旦釘死，之後沒有現代信封的 `initialize` 會被拒，錯誤同樣列出支援的修訂。註解寫規格建議在回給 `initialize` 的錯誤裡列出它們，而且現代年代確認後禁止退回。

`protocolEras.ts` 把年代寫死成兩段。舊年代是 2025-11-25 這一家以及更早，版本靠 `initialize` 協商。現代從 2026-07-28 起，沒有 `initialize`，伺服器用 `server/discover` 廣告版本，每個請求都帶 `_meta` 信封。`FIRST_MODERN_PROTOCOL_VERSION` 是字串 `2026-07-28`。`SUPPORTED_MODERN_PROTOCOL_VERSIONS` 目前只有這一筆。註解寫這份清單故意和舊的 `initialize` 支援清單分開，避免現代版本字串漏進 2025 握手。`initialize` 不會接受或回覆現代修訂，`server/discover` 的廣告也只含現代修訂。

## 分類函式看本文

stdio 沒有標頭，本文是唯一信號。`classifyOpeningMessage` 先看方法是不是 `initialize`，而且參數沒有有效的現代信封聲明。是的話回傳 legacy，原因是 initialize，若 `protocolVersion` 是字串就一併帶上。沒有信封聲明的訊息回傳 legacy，原因是 no-claim。有聲明就驗證，不會靜默忽略。格式錯的信封是 invalid-params，不會退回舊服務。註解寫這對齊 HTTP 入口的信封那一階。聲明的版本不在支援清單裡，包含未知的未來版本，或用信封機制送來的 2025 版本，都回 unsupported-revision。請求會收到 `UnsupportedProtocolVersionError`，通知則只記錄後丟掉。

## 探測實例為什麼可以丟掉

傳輸本身不交給實例。實例連的是 `StdioConnectionChannel`，寫出時再轉到入口擁有的線路。註解寫這樣才能關掉探測實例的通道，而不拆掉整條連線。丟掉前會等已交付的請求回答完，上限是 `DISCARD_ANSWER_TIMEOUT_MS`，常數是 3000。通常在 DiscoverResult 寫上線路時就結束；客戶端若已取消，交付的取消會先把請求結算掉，因為取消的請求可以不回答。逾時仍有未答請求時，入口回報錯誤並繼續退回，不會把連線卡在丟棄上。探測期間再來一次 `server/discover`，仍交給同一個樂觀實例，協商窗口保持開著。只有非 discover 的帶信封請求才把連線提交成現代。探測期間的帶信封通知，例如取消，也只交給探測實例，不釘年代。

工廠在探測後退回時會被呼叫兩次：一次給即將丟掉的探測實例，一次給舊實例。檔頭因此要求工廠便宜、建構時沒有副作用，和 `createMcpHandler` 對每次請求建構的期待相同。自己拿 `StdioServerTransport` 接上的伺服器不受這支入口影響，它們繼續提供當初寫定的 2025 協定。

## 釘死之後的訂閱

`subscriptions/listen` 只在現代連線由入口處理。已達上限時，在確認前以 `-32603` 與訊息 `Subscription limit reached` 拒絕。`maxSubscriptions` 預設來自 `DEFAULT_MAX_SUBSCRIPTIONS`，`listenRouter.ts` 把它設成 1024。現代實例送出的變更通知會改寫到已訂閱的對象上，沒有人要的變更類型不會主動廣播。舊連線的變更通知直接通過，註解寫 2025 的主動送達模型不變。現代的 listen 還會再驗一次信封：沒有信封時，問題文字寫 2026-07-28 必須有每個請求的信封。取消一筆 listen 之後，那個訂閱識別不再往下送。

`connectInstance` 先 `await factory({ era })`，再等擴充安裝完成。現代路徑會 `setNegotiatedProtocolVersion`，然後 `installModernOnlyHandlers`。連線被拆掉時，若工廠才剛建完，實例會被關掉，不會把協商窗口救回來。進入的訊息依到達順序排隊。工廠或連線在開場丟出例外時，請求會得到內部錯誤，程式碼是 `ProtocolErrorCode.InternalError`，訊息是 `Internal server error`。通知沒有 id，只回報。`onerror` 註解寫它只負責回報，不會改寫到線路上的內容。`close` 會先為每個有效訂閱送出空的 `subscriptions/listen` 結果，註解稱這是規格的優雅關閉信號，然後才關線路，讓客戶端分得清正常結束和傳輸斷線。

範例寫在函式註解裡：從 `@modelcontextprotocol/server/stdio` 匯入 `serveStdio`，工廠裡 `new McpServer({ name: ''my-server'', version: ''1.0.0'' }, { capabilities: { tools: {} } })`，同一支工廠服務兩個年代。自備傳輸可以是 Unix domain socket 或 TCP，預設是目前行程的 stdio。這篇只讀了 `serveStdio.ts`、`protocolEras.ts` 與 `listenRouter.ts` 的預設常數，沒有跑連線，也沒有把 `SUPPORTED_PROTOCOL_VERSIONS` 的舊清單逐項抄出。開場若先收到 JSON-RPC 回應，入口會丟掉並回報，因為此時還沒向客戶端問過任何事。線路自己的 onclose 若發生在關閉流程之外，會把已連上的實例關掉，不再送優雅關閉的訂閱結果。那條路徑和 `close()` 不同：後者會先把每個訂閱的空結果寫出去。寫伺服器的人若要兩個年代共用註冊，把工具註冊放進工廠，不要放在工廠外面的一次性副作用裡，否則探測後退回時第二次建構會漏掉，或重複執行不該重複的事。`legacy: ''reject''` 只拒絕舊開場，連線還在，客戶端仍可改送現代請求。這和現代已釘死之後拒絕 `initialize` 是兩個時機。第一個還沒選邊，第二個已經選了現代、規格不允許退回。

## 參考來源

- https://github.com/modelcontextprotocol/typescript-sdk
- 本機 clone 的 `packages/server/src/server/serveStdio.ts` 與 `packages/core-internal/src/shared/protocolEras.ts`
', 'https://github.com/modelcontextprotocol/typescript-sdk', timestamptz '2026-12-15 16:50:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：Python SDK 把 FastMCP 改名成 MCPServer', 'mcp 2 的 fastmcp 模組只會丟 ModuleNotFoundError。工具改註冊在 MCPServer.tool，回傳值依型別變成內容區塊。', '這次 clone 的套件名是 `mcp`，授權文字是 MIT，`requires-python` 是 `>=3.11`，分類器列到 3.11 至 3.15。`pyproject.toml` 把 `version` 設成動態欄位，所以這篇不寫一個版本號。命令列腳本 `mcp` 指向 `mcp.cli:app`，而且標了 optional extra `cli`。真正要看的伺服器類別不在舊的 FastMCP 路徑上。

## 舊模組現在只負責報錯

`src/mcp/server/fastmcp.py` 的模組字串寫：mcp 2 已移除，`FastMCP` 現在是 `mcp.server.mcpserver.MCPServer`。這個模組沒有 API。匯入它，或匯入它下面的任何東西，都會丟 `ModuleNotFoundError`。檔案存在，只因為裸的「找不到 mcp.server.fastmcp」不會告訴 v1 程式：裝到的是另一個主要版本。錯誤訊息原文是：

```
No module named ''mcp.server.fastmcp''. This is mcp 2.x, where FastMCP was renamed to MCPServer (from mcp.server.mcpserver import MCPServer) and other APIs changed; see the migration guide at https://py.sdk.modelcontextprotocol.io/v2/migration/#fastmcp-renamed-to-mcpserver or pin ''mcp<2'' to keep running v1 code.
```

訊息給兩條路：改匯入，或把依賴釘在 `mcp<2`。這篇沒有打開遷移指南網頁，只引用錯誤字串裡的網址。下面的行為全部來自 `mcpserver/server.py`，不是來自已刪除的類別。

## 建構子留下什麼

`MCPServer` 是泛型類別。`name` 可以省略，低階伺服器會用 `mcp-server`。`version` 預設空字串。`log_level` 的參數預設是 `INFO`；若傳入 `None`，設定仍寫成 `INFO`。工具、資源、提示的重複警告預設都是打開的。`dependencies` 還收，但會發 `MCPDeprecationWarning`：這個參數在 3.0 移除，請把伺服器做成套件，或在 `mcp dev`、`mcp install` 用 `--with` 傳依賴。

訂閱是 2026-07-28 的 `subscriptions/listen`。註解寫預設匯流排在行程內。傳入自己的 `SubscriptionBus` 才能把事件扇出到多個複本。`None` 與 `False` 都會新建 `InMemorySubscriptionBus`。差別在低階伺服器的回呼：`subscriptions is False` 時 `on_subscriptions_listen` 設成 `None`，否則是 `ListenHandler(self._subscriptions)`。註解寫 `False` 不提供 listen，匯流排仍留著，`ctx.notify_*` 還能叫，只是沒有人在聽。工具與資源的 `Context` 仍會拿到這個匯流排物件。

## 請求狀態與認證怎麼配

沒傳 `request_state_security` 時用 `RequestStateSecurity.ephemeral()`。有傳、而且沒有 `name`、對方也沒有 `audience` 時丟 `ValueError`。註解寫有人給了政策通常代表共享金鑰，audience 用來分開服務，沒名字的伺服器會蓋上占位。使用者的 middleware 接在 SDK 內建的後面，註解寫順序是 OpenTelemetry 再請求狀態邊界，使用者給的清單由外到內。`auth` 有值時，不能同時給 `auth_server_provider` 與 `token_verifier`，也不能兩個都不給。沒開 `auth` 卻給了其中一個，也會丟 `ValueError`，訊息分別是不能兩者都指定、必須指定其中一個、以及沒有 auth 設定就不能指定這兩個。只給 provider 時，會再用 `ProviderTokenVerifier` 包一層，註解標成向後相容。`log_level` 不是 `None` 才會呼叫 `configure_logging`。參數預設是字串 `INFO`，所以預設路徑會設定日誌。若明確傳 `None`，設定物件仍把等級寫成 `INFO`，但 `_configures_logging` 是假，就不會呼叫設定函式。這兩個預設不要看成同一件事。

完成建議有上限。`_MAX_COMPLETION_VALUES` 是 100。超過就截斷，設 `has_more`，並盡量保留 `total`。註解寫規格限制單次回應的筆數。

## tool 怎麼註冊、回傳變成什麼

`tool()` 是裝飾器。若有人寫 `@tool` 而不是 `@tool()`，函式會收到可呼叫物件當 `name`，然後丟 `TypeError`，提示要用 `@tool()`。名稱預設是函式名。`structured_output` 為 `None` 時依回傳註解自動判斷；`True` 在註解允許時做成結構化工具；`False` 一律非結構化。函式可以加一個標成 `Context` 的參數，用來寫日誌、回報進度、碰資源。裝飾器文件裡的例子有同步 `my_tool`、非同步 `tool_with_context` 呼叫 `ctx.info`，以及 `report_progress(50, 100)`。

回傳值怎麼變成結果的 `content`，文件逐條寫了：`str` 變文字區塊；`Image` 或 `Audio` 變對應區塊；內容區塊原樣使用；`list` 或 `tuple` 會攤平後逐項轉換；`None` 不加內容；其他東西（數字、布林、`dict`、`BaseModel`、dataclass 等）變成 JSON 文字，沒有 JSON 形式的型別用 `str()`。結構化工具另外把值放進 `structured_content`。要自己組整份結果就回 `CallToolResult`；要向客戶端再要輸入就回 `InputRequiredResult`。`add_tool` 走同一套參數。`remove_tool` 在工具不存在時丟 `ToolError`。

## run 的三種傳輸

`run` 是同步函式。`transport` 只能是 `stdio`、`sse`、`streamable-http`，預設 `stdio`。不認得的值丟 `ValueError`，訊息是 `Unknown transport:` 加上那個值。stdio 走 `anyio.run(self.run_stdio_async)`。`run_stdio_async` 用 `stdio_server()` 取出讀寫串流，再呼叫低階伺服器的 `run`，初始化選項來自 `create_initialization_options()`。sse 預設 host `127.0.0.1`、port `8000`、`sse_path` 是 `/sse`、`message_path` 是 `/messages/`，然後用 uvicorn 跑 Starlette。streamable-http 的多載列了 `json_response`、`stateless_http`、`event_store`、`session_idle_timeout`、`max_sessions` 等關鍵字，實作轉給 `run_streamable_http_async`。這篇沒有讀那些預設數字，所以不寫。`custom_route` 能掛額外的 HTTP 路由，文件例子是 `/health` 回 `{"status": "ok"}`。

低階伺服器與 `MCPServer` 的分工，在 stories 的 README 裡有幾句邊界，這裡只引用讀到的：分頁故事寫 `MCPServer` 忽略 `cursor`、從不設定下一頁，也就是單頁。獨立 GET 的故事寫 `add_resource` 不會自動發出變更，也不會在能力裡自動廣告 `resources.listChanged`。這些是範例說明，不是這次跑出來的測試結果。

低階 `Server` 同時接到清單與讀取回呼：工具、資源、資源模板、提示，以及取得提示。名稱、標題、說明、指示、網站、圖示、版本與 `cache_hints` 都原樣傳下去。`extensions` 依序呼叫 `_apply_extension`，然後安裝工具呼叫處理器。這篇沒有打開那兩個函式的函式本體，所以不描述擴充怎麼改能力。建構子裡有一則 TODO，寫 `MCPServer` 與 `Server` 的 lifespan 型別對不上，需要像 Starlette 那樣做成對伺服器型別的泛型。那是原始碼註解，不是這次執行到的例外。

`resource_security` 存成實例欄位，預設常數的內容這次沒有展開。完成建議超過 100 筆時，若原本沒有 `total` 且 `has_more` 為假，截斷前會把 `total` 設成原長度，再只留前 100 筆並把 `has_more` 設成真。已經標了 `has_more` 的清單不會用長度冒充總數。呼叫端若要全部建議，必須再要下一頁，而不是把這 100 筆當成完整集合。

適合還在 `from mcp.server.fastmcp import FastMCP` 的程式先看錯誤字串，再決定改類別名稱或釘舊版。從 v1 抄過來的裝飾器若寫成 `@tool` 而不是 `@tool()`，會在註冊前就失敗，錯誤文字直接問你是不是忘了呼叫。回傳 `dict` 會變成 JSON 文字區塊，不是自動變成結構化內容；要結構化得看回傳註解或把 `structured_output` 設成真。兩邊要一起看，不能只改類別名稱。stdio 仍是 `run()` 的預設，HTTP 要明確寫傳輸名稱。sse 的預設埠是 8000、綁在 127.0.0.1，不適合沒改 host 就當成對外服務。這篇沒有量過啟動時間，也沒有比較兩種 HTTP 傳輸的差異，只確認多載簽名與分派都在同一個 `run`。不適合把這篇當成 v1 到 v2 的完整遷移清單，因為遷移指南網頁沒有打開，其他 API 變更只知道錯誤訊息說「還有別的」。這次沒有安裝套件，也沒有啟動伺服器。

## 參考來源

- https://github.com/modelcontextprotocol/python-sdk
- 本機 clone 的 `src/mcp/server/fastmcp.py`、`src/mcp/server/mcpserver/server.py` 與 `pyproject.toml`
', 'https://github.com/modelcontextprotocol/python-sdk', timestamptz '2026-12-15 17:00:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：MCP Inspector 把密鑰放進鑰匙圈或檔案', 'Inspector 2.19.0 用同一支啟動器切 web、CLI、TUI。密鑰預設進鑰匙圈；探不到時寫進未加密的 secrets.json。', '套件名是 `@modelcontextprotocol/inspector`，`package.json` 版本 `2.19.0`。授權欄寫 `SEE LICENSE IN LICENSE`，這篇不另猜授權種類。`engines.node` 是 `^22.23.4 || ^24.22.1 || >=26.12.1`。README 把同一句要求再說一次，並註明是各支援線上的修補版。三個 bin：`inspector` 與 `mcp-inspector` 都指向 launcher 的 `clients/launcher/build/index.js`，`mcpdo` 指向 `clients/mcpdo/build/mcp-bin.js`。

## 四種介面與啟動器

README 說這個套件提供四種檢查方式。Web 是 Vite、React、Mantine 的單頁應用，加上 Node 後端。CLI 給自動化、CI 與代理的快速回饋。TUI 用 Ink。`mcpdo` 標成實驗性，是連線用的命令列：連一次，再對具名連線下很多命令，中間有隱含的本機 daemon。前三種走同一支 `mcp-inspector`，`mcpdo` 是套件裡的第二支二進位。文件給的命令是 `npx @modelcontextprotocol/inspector`（預設 web）、加上 `--cli` 或 `--tui`，以及 `npx -p @modelcontextprotocol/inspector mcpdo --help`。

launcher 的 `index.ts` 註解寫：依模式旗標選 web、CLI 或 TUI，在行程內動態匯入該客戶端已建好的 bundle，其餘 argv 原樣轉交。參數解析在 `parse-launcher-argv.ts`。`--web` 的說明是預設。`--version` 列在啟動器自己的說明裡，註解寫旗標會轉給選中的客戶端，由對方的 commander 印版本。若只有 `-h` 或 `--help`，而且前面沒有模式旗標，啟動器印自己的說明，並多印一行：模式旗標必須出現在應用選項之前，後面的參數原樣轉交。解析失敗印 `Error:` 與訊息，離開碼 1。堆疊只在 `MCP_DEBUG` 或 `DEBUG` 有意義時附加。`"0"`、`"false"` 與空白不算打開。CLI 失敗要走 CLI 自己的錯誤出口，註解寫這樣 `--cli` 仍會遵守離開碼對照，並送出 README 記載的 JSON `{"error":…}`，而不是落到啟動器最外層的一般失敗。

## 密鑰不放進 mcp.json

README 的警告寫：Inspector 管理 OAuth 權杖、OAuth 客戶端密鑰，以及 stdio 的 `env:` 值，預設放進作業系統鑰匙圈（若可用）。沒有鑰匙圈的機器，包括沒有 libsecret 或 Secret Service 的 Linux、無頭與 SSH、Termux、掛了磁碟區的容器，改存 `~/.mcp-inspector/secrets.json`，除非你提供金鑰，否則不加密。細節在 `docs/secret-storage.md`。

該文件列了算密鑰的值：伺服器的 OAuth client secret、EMA Resource AS 的客戶端私鑰、企業 IdP 的 client secret、每個 stdio 伺服器的 `env:` 值、取得的 access、refresh、ID 權杖、IdP 工作階段權杖、動態註冊產生的 client secret。它們被拿出 `mcp.json`，避免分享或提交時外洩。存進耐久儲存時，`env` 鍵留在 `mcp.json` 但值是空的，client secret 與私鑰則省略。`headers` 不搬走，照原樣寫在 `mcp.json`，所以標頭裡的憑證仍在檔案中。`oauth.json` 只留非密鑰狀態：流程紀錄、發現到的中繼資料、公開的 client id。權杖與以前放在那裡的 client secret 改放密鑰儲存。

每個狀態檔第一次寫入時蓋一個 `secretsNamespace` UUID。同一台機器上兩份狀態檔授權同一個伺服器，在共享的鑰匙圈裡仍是不同項目。舊版沒有命名空間的檔，第一次儲存會把舊項目移到新命名空間。這次搬移會刪來源，所以只在跨行程檔案鎖之下進行。鎖拿不到就失敗並可重試，而不是和另一個搬移者搶。文件寫，命名空間對版本是單向的：小於等於 2.9.x 的 Inspector 只解沒有命名空間的項目，採用之後降級會登出，下一次儲存還會剝掉戳記。交替使用舊新版本會每次重新採用。帳冊檔是狀態檔旁邊的 `<state file>.namespaces.json`。這段很長，這裡只保留讀到的行為，沒有實際跑一輪登入。

## 儲存怎麼選、檔案長什麼樣

每個行程只選一次儲存：web 後端在啟動時，CLI 與 TUI 在第一次碰到密鑰時。順序是：環境變數 `MCP_INSPECTOR_SECRET_STORE` 若為 `keyring`、`file` 或 `memory`（不分大小寫）就用它，空字串當未設定，其他值警告後繼續。其次是作業系統鑰匙圈：macOS Keychain、Windows Credential Manager、Linux 的 Secret Service。服務名稱是 `mcp-inspector`。探針要同時能讀和能列舉。Linux 上只剩核心 keyring、沒有 Secret Service 時，列舉做不到，會像完全沒有鑰匙圈一樣退回。文件寫較早版本只探讀取，存在核心記憶體裡的項目不會活過重新開機，退回的儲存也讀不到；要在這次開機內繼續用，設 `MCP_INSPECTOR_SECRET_STORE=keyring`。

探針失敗時的退回：在容器裡，而且密鑰目錄不在掛載的磁碟區上，用 `memory`，因為容器可寫層在 `--rm` 與映像更新時會消失。其他情況用 `file`。容器的判斷來自 `KUBERNETES_SERVICE_HOST`、Docker 的 `/.dockerenv`、Podman 的 `/run/.containerenv`，或行程的 cgroup。這個判斷只在 memory 與 file 之間選擇。選擇在行程記憶體裡做一次，執行中才裝上鑰匙圈要等下次啟動。

檔案路徑依序是：`MCP_INSPECTOR_SECRET_FILE`、`MCP_STORAGE_DIR` 裡的 `secrets.json`、最後才是 `~/.mcp-inspector/secrets.json`。預設路徑在預設儲存目錄旁邊，不在 `storage` 裡面。沒給通行詞時檔案不加密，模式 `0600`。給了 `MCP_INSPECTOR_SECRET_KEY` 或 `MCP_INSPECTOR_SECRET_KEY_FILE` 就用 AES-256-GCM，通行詞以 scrypt 對每次寫入重新產生的鹽伸展。文件寫 scrypt 成本刻意偏低，因為每次讀寫都要派生，拿到檔案的人可以離線快試，所以要產生高熵通行詞，不要用記得住的密碼。`memory` 只活在這個行程，結束就沒了。因為它不耐久，啟動期間不會把已經寫在 `mcp.json`、`client.json`、`oauth.json` 裡的明文清掉。新取得或刷新的權杖則只在這次工作階段有效。

## 倉庫怎麼分版、怎麼建

README 寫這是 v2 線。開發在 `v2/main`，v2 的 PR 都指向它，里程碑再合併進 `main`。`main` 是預設分支，放最新釋出的 v2，發到 npm 的 `latest`。v1 在 `v1/main`，只做安全修正，發到 `v1-latest`，命令是 `npx @modelcontextprotocol/inspector@v1-latest`。v2 不是 npm workspace。每個 `clients/*` 有自己的 `package.json` 與 `node_modules`。共用程式在 `core/`，用建置期別名 `@inspector/core`，而 `core/` 沒有自己的 `package.json`。`core/` 匯入的每個執行期依賴只在倉庫根宣告一次。cli、mcpdo、launcher 自己沒有執行期依賴。開發時根目錄 `npm install` 會連到每個客戶端，`npm run build` 的順序是 web、cli、mcpdo、tui、launcher。日常改 web 可以直接 `cd clients/web && npm run dev`。`npm run web` 用的是已建好的 launcher。

這篇沒有執行 Inspector，也沒有登入任何伺服器。密鑰行為以 README 警告與 `secret-storage.md` 前半為準。啟動器只讀了 `clients/launcher/src/index.ts` 的模式分派，沒有打開 web 的 React 元件。模式旗標要寫在應用選項前面，後面的參數才會原樣進到 web、CLI 或 TUI。`--version` 由選中的客戶端印，不是啟動器自己組版本字串。`mcpdo` 不經過這支分派，它是套件裡的另一個 bin。

## 參考來源

- https://github.com/modelcontextprotocol/inspector
- 本機 clone 的 `package.json`、`README.md`、`clients/launcher/src/index.ts` 與 `docs/secret-storage.md`
', 'https://github.com/modelcontextprotocol/inspector', timestamptz '2026-12-15 17:10:00+00');

COMMIT;
