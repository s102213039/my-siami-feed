BEGIN;

-- 第四輪：橫向比較。事實來自當日淺層 clone 的 README 與已讀原始碼。

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '橫向比較：Aider、OpenCode、Cline CLI 與 goose', '四個都能在終端改程式，但核准、沙箱與安裝形態不同。Aider 會自動提交，OpenCode 明文沒有沙箱，Cline 單次執行預設跳過核准，goose 還能當別的程式的代理後端。', '這篇只比較 2026 年 12 月 15 日淺層 clone 裡讀到的說明與安全文件。四個專案都讓模型在終端碰你的程式，但它們預設替你做的事並不一樣。

## 各自在說明書裡的定位

Aider 的 README 標題是在終端裡做 AI 結對程式。它寫你可以和模型一起開新專案，或在既有程式庫上建造。功能區寫它會為整個程式庫做地圖，以便在較大的專案裡工作，並會用看得懂的訊息自動做 git commit，讓你用平常的 git 工具看差異與還原。它寫最適合 Claude 3.7 Sonnet、DeepSeek R1 與 Chat V3、OpenAI o1、o3-mini 與 GPT-4o，同時說可以接到幾乎任何模型，包含本地模型。

OpenCode 的 README 標語是開源 AI 編碼代理。套件描述寫版本 2.5.1，開發用 bun。安全文件把威脅模型寫成：它跑在你的機器上，工具包含 shell、檔案與網路。標題直接寫沒有沙箱。權限系統是讓你知道即將執行的動作，不是隔離。需要隔離就放進容器或虛擬機。伺服器模式要自己開，設了密碼環境變數才要求基本認證，否則不驗證並警告。

Cline 的命令列說明寫：在終端跑互動對話，或完全無頭給持續整合與腳本用。它和 VS Code 擴充、JetBrains 外掛與 SDK 共用代理核心，所以計畫與執行模式、外接工具、檢查點、規則與供應者設定在各表面上一致。快速開始旁邊寫明，單次提示預設是跳過核准的模式，並在回合結束時退出。若要先問人，要另外把自動核准關掉。

goose 的 README 把兩層分開。元件庫提供可重用的 Rust 零件，用來組狀態機、動作、工具與模型供應者。goose 是用這些零件做成的完整代理，可以當桌面、終端，或透過代理用戶端協定當你自己的程式的後端。說明寫元件庫仍在早期，Python 與 Kotlin 綁定目前只涵蓋模型供應者、串流與對話壓縮，完整執行環境在 Rust。

## 最小命令差在哪

Aider 的起步是先裝引導套件，再執行引導命令，進入專案後用模型旗標與金鑰啟動。例子分別是 deepseek、sonnet 與 o3-mini，金鑰寫在命令列的占位符裡。它假設你已經站在要改的程式庫裡，而且會自己做提交。

OpenCode 的 README 給了安裝腳本、brew 的兩種公式，並寫安裝到家目錄下的 bin。桌面是另一條 cask。開發腳本則是用 bun 直接跑命令列套件。安全文件沒有把「先問再改檔」寫成預設隔離。

Cline 是全域安裝發布套件。說明寫 macOS、Linux、Windows 的兩種處理器架構都有二進位，安裝當下不必先準備 Node、Bun 或 Zig。只打命令是互動。帶一句話是單次任務，預設跳過核准。管道可以把檔案送進去。若要核准，旗標表寫可以把自動核准設成否，或明確選計畫模式。

goose 的終端安裝是一條指向基金會組織發布檔的下載腳本。嵌入自己的程式則執行子程序模式：你送提示，收回串流、工具活動與權限請求。桌面安裝只給文件連結，平台寫了三種桌面系統，步驟不在這份正文。

## 核准、沙箱與版本管理

四個裡，只有 Aider 的 README 把自動 git commit 寫成功能。你若不想讓模型的每一次修改都變成提交，要另外看它的 git 文件，這次沒有打開那一頁，所以不能說有一個預設開關叫什麼名字。能說的是說明書把自動提交當成賣點。

OpenCode 把「沒有沙箱」寫成安全模型的第一句。權限提示存在，但文件要求你不要把它當成隔離。伺服器若開了又沒設密碼，文件說會不驗證並警告。這和 Cline 的單次執行預設跳過核准是不同軸：一個談程序隔離，一個談工具呼叫要不要先問人。

Cline 的單次與管道模式預設是跳過核准，互動介面的預設則寫在旗標表：終端介面預設是執行模式，單次執行預設是跳過核准。所以同一支命令，有沒有帶提示，預設並不相同。在正式倉庫跑單次審計之前，應先看要不要把自動核准關掉。

goose 的子程序模式把權限請求交回你的程式。它不是替你決定隔離，而是把工具活動與權限事件串流出來，由呼叫端的介面處理。元件庫仍標早期，綁定語言的能力比 Rust 少。若你要用 Python 嵌入完整代理迴圈，說明書沒有說綁定已經涵蓋那一段。

## 怎麼選

想在現有 git 倉庫裡結對改碼，並接受模型會幫你做提交，Aider 的起步最短，而且說明書把本地模型列進可接範圍。想要開源的終端代理，並清楚知道它沒有沙箱、伺服器要自己加密碼，讀 OpenCode 的安全文件比只讀標語重要。想要和編輯器擴充共用同一套規則，又能在腳本裡無頭跑，Cline 的命令列是對的，但單次模式預設不先問人。想把代理嵌進自己的產品，或同時要桌面與終端，goose 的子程序協定是這四個裡說明書寫得最明確的嵌入方式，代價是元件庫仍在早期，非 Rust 的綁定不完整。

這四個都要模型鑰匙或本機模型。軟體授權不是模型費用。Aider 的許可檔是 Apache 2.0 開頭。OpenCode 是 MIT。Cline 的說明寫 Apache 2.0。goose 的徽章是 Apache 2.0。這篇沒有跑安裝，也沒有比較速度。

若只能先試一個，用這個問題選。你要的是模型幫你改完並留下 git 提交，選 Aider，並先在複本倉庫看提交訊息。你要的是知道權限提示不算隔離，選 OpenCode，並在打開伺服器前讀安全文件的密碼那段。你要的是同一套規則能在編輯器與腳本之間共用，選 Cline，但單次命令預設不先問人，正式目錄請先關自動核准。你要的是自己的程式去驅動代理並接收權限事件，選 goose 的子程序模式，並接受非 Rust 綁定還不完整。四個都不要在放著生產鑰匙的目錄裡做第一次實驗。第一次只在空的練習目錄跑通安裝與一則提示，確認核准行為符合你的預期，再把目錄換成真實專案。這篇沒有測量延遲，也不比較誰比較會寫測試。安裝腳本會改你的路徑，執行前先讀那一行指向的網址是不是你信任的發布來源。goose 的腳本指向基金會組織的發布，不是桌面安裝檔。OpenCode 的腳本與 brew 是兩條安裝，說明還要求先移除過舊的版本。Cline 的發布套件自己選二進位。Aider 先裝引導套件再進入專案。四條都不要混貼。

## 參考來源

- https://github.com/Aider-AI/aider
- https://github.com/anomalyco/opencode
- https://github.com/cline/cline
- https://github.com/block/goose
', 'https://github.com/Aider-AI/aider', timestamptz '2026-12-15 14:00:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '橫向比較：LangGraph、CrewAI、AutoGen 與 OpenAI Agents SDK', '四個都是 Python 多代理框架，維護狀態不同。AutoGen 已封存。LangGraph 要先編譯圖，CrewAI 用角色組隊，Agents SDK 用 Runner。', '這篇比較四份在同一天 clone 的 Python 代理框架說明，以及 LangGraph 圖類別文件裡寫明的執行條件。它們都能描述多個代理，但你第一天要寫的物件不一樣，維護狀態也不一樣。

## 說明書怎麼介紹自己

LangGraph 的 README 稱它是低階的編排框架，用來建立有狀態的代理。安裝是升級安裝 langgraph。它寫耐久執行可以在失敗後從停下的地方繼續，也可以在執行中途讓人檢查並修改狀態。提示寫若要更快做出會規劃、會用子代理、會用檔案系統的代理，可以看另一個更高階的套件。JavaScript 版在另一個倉庫。

CrewAI 的 README 寫它是開源 Python 框架，同時有高階抽象與低階 API，用來做可上線的多代理工作流。它把自主協作放在 Crews，把事件驅動的精確控制放在 Flows。Crews 用角色、目標與專長組隊。同一頁也指向商業控制面，提供託管部署、可觀測性、治理與企業支援。命令列安裝寫的是用 uv 把 crewai 裝成工具。徽章授權是 MIT。

AutoGen 的 README 仍寫它是用來建立可自主或與人協作的多代理應用，但標題掛著已封存徽章，連到另一個框架倉庫。注意區塊寫微軟不再積極維護，不提供錯誤修補、安全修補、新功能或支援，倉庫留作歷史參考。它建議新使用者改從 Microsoft Agent Framework 開始，既有使用者看遷移指南，並建議不要用於正式環境，尤其在處理敏感資料時。安裝段仍寫需要 Python 3.10 以上，並給了安裝 agentchat 與 OpenAI 擴充的命令。那是封存前的安裝說明，和「不要用於正式環境」同時出現在同一份檔案。

OpenAI Agents SDK 的 README 寫它是輕量但能做多代理工作流的框架，不綁單一供應者，支援 Responses 與 Chat Completions，以及一百個以上的其他模型。核心概念依序列了代理、沙箱代理、即時與語音、把代理當工具或交接、工具、護欄、人在迴圈裡、工作階段與追蹤。安裝要求 Python 3.10 以上，命令是 pip install openai-agents，或用 uv 加入依賴。語音與 Redis 是額外安裝群組。

## 第一個能跑的物件

LangGraph 的 StateGraph 文件寫節點讀寫一份共享狀態，簽名是狀態進、部分狀態出。它是建造器，必須先編譯，之後才有呼叫與串流。編譯時才傳入檢查點與要在哪些節點前後打斷。沒有編譯就沒有可執行物件。工具執行在另一個預先做好的套件裡，不會因為你安裝了圖就自動出現。

CrewAI 的說明把第一個心智模型放在角色。文件後段的例子用角色、目標與背景故事描述代理，例如資深市場分析師。Flows 則是事件驅動，用來把精確的流程控制和單次模型呼叫、以及 Crew 混在一起。這次沒有把範例程式跑完，所以不描述執行時的事件名稱。

AutoGen 若你仍打開安裝段，會看到套件名是 autogen-agentchat 加上擴充。但注意區塊的建議是不要把這個已封存專案放進正式環境。比較時應把「文件還留著安裝命令」和「維護者明確叫你遷移」分成兩句，不要合成「還能安心升級」。

Agents SDK 的第一個例子是建立一個名為助理的 Agent，給一段指示，再用 Runner 同步跑一句話，印出最終輸出。跑任何例子之前要設定環境變數裡的鑰匙。沙箱代理是另一條：當代理需要看檔案、跑命令、套用補丁，或在較長任務裡保留工作區狀態。文件寫 Unix 本地沙箱客戶端支援 macOS 與 Linux，Windows 要改用 Docker 沙箱客戶端或託管沙箱。

## 怎麼選

要自己控制狀態怎麼合併、在哪一個節點讓人插話、失敗後從檢查點續跑，LangGraph 的文件把這些放在編譯後的圖，而不是一個角色物件。要做「一組有角色的代理一起完成任務」，CrewAI 的 Crews 與 Flows 是說明書的兩個入口，另外還有商業控制面，開源套件與託管控制面不要混成同一個授權範圍。AutoGen 這次 clone 的說明已經把自己標成封存，並把後繼框架寫在注意區塊，新專案不該從它的安裝命令開始。要一個小的 Python 迴圈先跑通單代理，再加交接、護欄與工作階段，Agents SDK 的 Runner 例子最短，沙箱則要看作業系統，Windows 不能直接用它寫的 Unix 本地客戶端。

四個都是 Python。LangGraph 的根許可是 MIT。CrewAI 徽章是 MIT。Agents SDK 這次讀的是概念與安裝，沒有在這段重引許可全文。AutoGen 的重點不是許可，而是維護者寫不再提供安全修補。這篇沒有比較它們的速度，也沒有執行安裝。

再對一次第一天會寫到的名詞。LangGraph 要先有狀態結構，加節點，編譯之後才能呼叫，人為中斷是編譯參數。CrewAI 要先想角色與目標，協作走 Crew，事件驅動走 Flow，商業控制面是另一個產品。AutoGen 的安裝命令還在，但注意區塊叫新使用者不要從這裡開始。Agents SDK 先有一個 Agent 與 Runner，鑰匙放環境變數，需要改檔與跑命令時再看沙箱客戶端，並注意 Unix 本地客戶端不包含 Windows。選框架時先問維護者還接不接受修補，再問你要畫的是圖、角色還是一個迴圈。已封存的那個不應因為文件還能安裝就放進會碰到敏感資料的服務。

若團隊已經有 AutoGen 的舊程式，這份說明的建議是看遷移指南，而不是把封存倉庫繼續當上游。新的編排若需要檢查點與中途改狀態，從 LangGraph 的編譯步驟開始讀，不要從角色範例開始。新的編排若需要一組有職稱的代理分工，從 CrewAI 的角色欄位開始讀，並把開源套件與商業控制面分開採購。新的編排若只想先跑通一句話再加沙箱，從 Agents SDK 的 Runner 開始，Windows 上不要假設本地 Unix 沙箱可用。四個框架都還沒在這篇裡執行，所以沒有延遲、沒有正確率、也沒有「誰比較適合所有專案」這種結論。選擇先看維護狀態，再看你第一天要寫的是圖、角色還是迴圈。安裝命令都還在各自的說明裡，但能安裝不等於該放進會碰到敏感資料的服務。封存專案的風險是沒有人再修依賴裡的洞，這是說明書自己寫的，不是這篇額外推測的相容性問題。其餘三個仍在更新的說明裡，但這篇沒有核對它們的發布頻率，只核對了你第一天會碰到的物件名稱與安裝命令。速度與正確率都不在這篇，也不替四個框架排名。

## 參考來源

- https://github.com/langchain-ai/langgraph
- https://github.com/crewAIInc/crewAI
- https://github.com/microsoft/autogen
- https://github.com/openai/openai-agents-python
', 'https://github.com/langchain-ai/langgraph', timestamptz '2026-12-15 14:05:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '橫向比較：Ollama、llama.cpp、LM Studio 命令列與 LocalAI', '四個都能在自己的機器上跑模型，但介面不同。Ollama 與 llama 都有一鍵安裝與聊天命令。lms 是 LM Studio 附帶的命令列。LocalAI 強調一種 API 接多種後端。', '這篇比較四份 clone 的說明：Ollama、llama.cpp、lmstudio-ai/lms，以及 LocalAI。LM Studio 的桌面程式不在 lms 這個倉庫裡。lms 的說明寫它是 LM Studio 的命令列，隨 0.2.22 以後的桌面版附帶，也可用 npx 把命令加進路徑。所以這一格比的是命令列怎麼啟動本機服務，不是桌面介面的原始碼。

## 說明書怎麼定義自己

Ollama 的 README 寫用開放模型在本地或雲端開始建造，並提到完整隱私。macOS 與 Linux 的安裝是同一條下載腳本，Windows 是另一條。也有官方 Docker 映像。聊天例子是 ollama run gemma4。REST 例子打本機 11434 的 api/chat，模型名同樣是 gemma4，串流設為否。另外有一條 ollama launch openclaw，把 Ollama 接到個人助理。模型清單指向網站，不在這份說明裡列完。

llama.cpp 的說明寫目標是用很少的設定，在很多硬體上做語言模型與多模態推論，本地與雲端都算。它建在 ggml 上，許可徽章是 MIT。快速開始可以下載腳本、PowerShell、預編二進位，或從原始碼建置。裝好之後有兩條命令：llama cli 從 Hugging Face 直接跑一個小模型，llama serve 用同一個模型啟動它寫的 OpenAI 相容 API 伺服器。說明還提到內建聊天介面對著 llama serve。HTTP 伺服器實作註明用了單頭檔的函式庫，名稱是 llama-server。

lms 的說明第一句就是 LM Studio 的命令列，並寫它用 lmstudio.js 建造。常見命令包括看狀態、啟動與停止本地 API 伺服器、列出已下載與已載入的模型、載入與卸載。載入可以加參數跳過確認並用最大顯示卡加速。也有建立專案與串流日誌。代理用途另有一組 link 命令，用來開啟或關閉讓其他裝置使用這台機器，開啟前會顯示存取警告，除非加上跳過確認。

LocalAI 的說明寫它在你自己的機器上跑開放模型，涵蓋聊天、影像、語音與視訊。API 說 OpenAI 與 Anthropic 格式。它可以在筆電、伺服器、容器或 Kubernetes 上跑，也有分散式把模型攤到多台機器。沒有顯示卡也能跑，有顯示卡會更快。後端各自是映像，模型需要時才拉。硬體寫了 NVIDIA、AMD、Intel、Apple Silicon、Vulkan、Jetson 或只有處理器。許可徽章是 MIT。

## 最短的啟動差在哪

Ollama 裝完直接 run 一個模型名，或用 curl 打已經在聽的連接埠。說明沒有在這段要求你先選顯示卡旗標。llama.cpp 的 serve 命令把模型位址放在同一行，用的是 Hugging Face 上的 GGUF。lms 要先有桌面版或先把命令列裝進路徑，然後 lms server start 才是開 API。它不在這份說明裡下載一個指定的權重檔名。LocalAI 的腳本安裝後要再執行 local-ai 才會啟動，說明寫腳本本身不啟動服務。瀏覽器開本機 8080 再裝模型，或用 local-ai run 帶一個小的 Gemma 名稱，並寫明那是給處理器的量化模型與下載大小。容器則是抓 compose 檔再 up。

## 怎麼選

想要一條命令聊天，並用固定連接埠的 REST，Ollama 的 run 與 curl 例子最完整，模型名直接寫在命令裡。想要同一個二進位既能聊天又能開相容 API，而且模型用 GGUF 位址，llama.cpp 的 cli 與 serve 是成對的。想要桌面程式管理模型，再用命令列看狀態、載入與開伺服器，lms 是 LM Studio 的遙控，不是獨立的推論引擎倉庫。想要一種 API 後面換很多後端，並包含語音與影像，LocalAI 的說明把後端映像與硬體列得很長，代價是安裝方式分腳本、容器與桌面，Windows 安裝檔標成實驗性。

四個都強調在自己的機器上跑。Ollama 同時寫了雲端。llama.cpp 同時寫了雲端硬體。LocalAI 寫檔案與模型留在你的機器。lms 的 link 命令則是把這台機器開放給其他裝置上的代理，開啟前有警告。這篇沒有比較每秒 token，也沒有執行安裝。顯示卡不是四個的共同前提：LocalAI 寫沒有顯示卡也能跑，llama serve 的例子沒有寫顯示卡旗標，lms 的載入命令可以選擇最大顯示卡加速。

## 讀說明時不要把四個安裝腳本看成同一種東西

Ollama 的腳本與 Windows 的另一條命令是在裝一個會留下命令的程式，裝完的例子是直接跑模型或打已經在聽的連接埠。llama.cpp 的腳本、PowerShell、預編檔與自行編譯是四種拿到二進位的方法，真正和 Ollama 的 run 對得上的是裝好之後的 cli，和 REST 對得上的是 serve。兩條都把模型位址放在參數裡，而不是先假設你已經下載好一個名字。lms 的安裝前提是桌面版已經在，或你用 npx 把命令補進路徑。它的 server start 開的是桌面程式那邊的 API，不是這個倉庫自己實作的推論迴圈。LocalAI 把「腳本只安裝、不啟動」寫成一句，所以裝完還要再下 local-ai。容器路徑用 compose 把模型、後端、設定與資料放進具名磁碟區，升級是拉新映像再起來。桌面路徑則由應用程式幫你安裝、更新、啟動與停止，Windows 標成實驗性。

隱私與資料位置也要分開讀。Ollama 的開頭同時寫本地與雲端，以及完整隱私這幾個字，但沒有在我讀的段落定義雲端請求會留下什麼。llama.cpp 的目標句同時包含本地與雲端硬體，指的是同一套程式能跑在不同機器，不是一個必選的帳號。LocalAI 寫伺服器、模型與檔案留在你的機器，後端映像是模型需要時才拉，所以第一次跑某個模型仍會下載。lms 的 link 命令是把這台機器提供給其他裝置上的代理，有確認步驟，也有跳過確認的旗標。若你的需求是資料不要離開這台電腦，link 的開啟與 Ollama 寫到的雲端都要先讀完再決定，不能只因為標題有本地就當作沒有對外路徑。

硬體前提同樣不能抄來抄去。LocalAI 明確寫沒有顯示卡也能跑，有的話更快，並把廠牌列成一份清單。llama serve 的例子沒有顯示卡旗標。Ollama 的 run 例子也沒有。lms 載入模型時可以選擇最大顯示卡加速並跳過確認，那是可選旗標，不是四個工具的共同預設。第一次實驗請沿用各說明自己的命令，不要把 LocalAI 的 Gemma 檔名塞進 llama serve，也不要把 llama 的 Hugging Face 位址塞進 ollama run。模型名稱各自出現在各自的例子裡。Ollama 的例子是 gemma4，llama 的例子是一個小的 GGUF 位址，LocalAI 的 run 例子是另一個 Gemma 檔名並寫了下載大小，lms 的清單命令不綁一個檔名。把其中一個名字當成四個都能跑，會超出說明。連接埠也不相同：Ollama 的 curl 用 11434，LocalAI 的網頁用 8080，llama serve 與 lms server start 的連接埠不在我讀的那幾行裡，所以不補。第一次實驗只複製你選的那一份說明裡的命令。請再核對一次連接埠。四個許可也不完全相同：llama.cpp 徽章是 MIT，LocalAI 徽章是 MIT，Ollama 與 lms 的許可全文不在這次比較讀過的段落，不補成同一句。

## 參考來源

- https://github.com/ollama/ollama
- https://github.com/ggml-org/llama.cpp
- https://github.com/lmstudio-ai/lms
- https://github.com/mudler/LocalAI
', 'https://github.com/ollama/ollama', timestamptz '2026-12-15 14:10:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '橫向比較：vLLM、SGLang 與已進入維護模式的 TGI', '三個都是把模型做成服務。vLLM 與 SGLang 的說明仍在推新安裝。TGI 的說明第一句寫已進入維護模式，並建議改用 vLLM 或 SGLang。', '這篇比較三份伺服器說明：vLLM、SGLang，以及 Hugging Face 的 text-generation-inference。三者都能把權重變成可呼叫的服務，但說明書對「你還該不該用它當新專案」的態度不同。

## 說明書的第一句

vLLM 的標題是容易、快、便宜的語言模型服務。About 寫它是快速、好用的推論與服務函式庫，起源在柏克萊的實驗室，現在由很多機構維護。它列了高吞吐、與 Hugging Face 模型整合、多種平行、串流、結構化輸出、工具呼叫、OpenAI 相容伺服器，以及 Anthropic Messages 與 gRPC。硬體寫了 NVIDIA、AMD、Intel 與多種處理器，並用外掛涵蓋 TPU 等。安裝建議用 uv，命令是 uv pip install vllm，接著可下載預編核心以加快啟動。快速開始的其餘步驟指向文件，這次沒有打開那一頁，所以不補 serve 的完整旗標。

SGLang 的標題是給大型語言、視覺語言與擴散模型的快速推論。正文寫它是開源推論框架，針對代理工作負載、大規模服務與強化學習抽樣做了最佳化。擴散引擎包含在同一個 Python 套件。許可徽章是 Apache 2.0。安裝可以拉 Docker 映像 lmsysorg/sglang:latest，或在已啟動的環境裡用 uv 安裝，並允許預發布版本。同一段寫這會拿到 PyTorch 在 PyPI 上的 CUDA 13.2 建置，而 SGLang 自己測試的是 CUDA 13.4，測試過的安裝命令在文件裡。啟動模型的命令也指向快速開始與 Cookbook，不在 README 的程式區塊裡。硬體表從資料中心卡寫到消費級卡、Jetson，以及 Apple Silicon 的連結。

TGI 的 README 最上面是警告：專案進入維護模式，之後只收小錯誤修補、文件與輕量維護。它寫自己推動了讓最佳化引擎依賴 transformers 的模型架構，這個做法現在被下游採用，並建議改用 vLLM 與 SGLang，以及可互通的本地引擎如 llama.cpp 或 MLX。正文仍介紹它是 Rust、Python 與 gRPC 的文字生成伺服器，曾用於 Hugging Face 的聊天與推論端點。Docker 例子使用顯示卡、一吉位元組共享記憶體、把主機 8080 對到容器 80，映像標籤是 3.3.5，模型例子是 zephyr-7b-beta。請求打到本機的 generate_stream。AMD 的例子改用裝置旗標與另一個映像標籤。

## 新專案該讀哪一份

若你現在要開一個新的服務，TGI 的警告已經把讀者指向 vLLM 與 SGLang。那不是這篇的推測。維護模式仍接受小修補，所以既有部署不必在這篇裡被說成立刻不能用，但新的功能不該假設還會加進 TGI。vLLM 的說明把相容 API、工具呼叫與多種平行寫在功能清單，安裝是 Python 套件。SGLang 的說明把代理工作負載、擴散與多模態寫進定位，安裝可以是容器或 pip，並提醒 CUDA 小版本與測試環境不一致時要看文件。兩邊的實際啟動旗標這次都不在我讀完的程式區塊裡，上線前要打開它們各自的快速開始，不要把 TGI 的 docker run 套用到另外兩個映像。

## 硬體與介面不要混用

vLLM 寫 OpenAI 相容，另加 Anthropic Messages 與 gRPC。TGI 的例子是自己的 generate_stream 路徑，連接埠映射是 8080 對 80。SGLang 的 README 沒有在我讀的前段給出請求路徑。三個的 Docker 或顯示卡假設也不相同：TGI 的範例明確寫顯示卡與共享記憶體，vLLM 的安裝段是 pip，SGLang 同時給映像與 pip。消費級卡是否被點名，SGLang 的表有 RTX 系列與 Jetson，vLLM 的清單用廠牌與外掛描述，TGI 的 AMD 段點了 MI210 與 MI250。不要把一張表的型號抄到另一個專案。

許可方面，SGLang 徽章是 Apache 2.0。vLLM 與 TGI 的許可全文這次沒有在比較段重讀，不改寫成同一句。這篇沒有跑吞吐測試，所以「快」只保留說明書的形容，不換成數字。TGI 建議的本地替代 llama.cpp 與 MLX 是另一篇本機工具的範圍，這裡只保留 TGI 自己寫出的名字。

## 既有服務與新專案要分成兩種決定

TGI 的警告放在檔案最上面，比 Docker 例子更該先讀。它說之後只收小修、文件與輕量維護，並點名 vLLM 與 SGLang 是建議改用的下游，另外也提到 llama.cpp 與 MLX 這類本地引擎。因此已經在跑 TGI 的人，可以繼續用文件裡的容器命令做既有模型，映像標籤、共享記憶體與連接埠映射都寫在那一節。新開的服務則不該把維護模式的專案當成還會加功能的上游。警告沒有說既有部署必須當天關閉，這篇也不補這句。

vLLM 與 SGLang 都還在說明裡教你安裝，但安裝形態不完全相同。vLLM 這段是 Python 套件，並多一步下載預編核心。它的功能清單包含相容的聊天 API、另一家的訊息 API、遠端程序呼叫、工具呼叫與多種平行。SGLang 可以先拉容器，或在環境裡安裝並允許預發布套件，同時提醒你拿到的 PyTorch CUDA 小版本和他們測試的小版本不同，測試過的命令在文件。擴散與多模態被寫進同一個套件，代理工作負載被寫進定位句。兩邊都沒有在我讀完的程式區塊裡給出和 TGI 同形的 curl。所以比較介面時，只能說 vLLM 的清單寫了哪些協定，TGI 的例子打的是 generate_stream，SGLang 的請求路徑要另開快速開始。

硬體表也不能橫向填空。SGLang 的表把資料中心卡、消費級卡與 Jetson 放在同一張 NVIDIA 列，並說支援範圍包含 TPU、NPU、CPU 與 Apple Silicon。vLLM 用廠牌與外掛描述，並說模型架構涵蓋解碼器、混合專家、混合注意力、多模態與嵌入。TGI 的 AMD 段只點了兩種 Instinct，並給了另一組裝置旗標與映像標籤。把某一家的型號寫成三家都能跑，會超出這三份說明。許可上 SGLang 徽章是 Apache 2.0。另外兩份的許可全文不在這次比較讀過的段落，不補。吞吐數字也不補，因為沒有跑測試。若只能記三句：新專案先看 TGI 已經把讀者指向另外兩家；vLLM 這段用 pip 並強調相容 API 與平行；SGLang 可以用容器或 pip，但 CUDA 小版本要對文件。三家的請求路徑只有 TGI 在我讀的區塊裡寫了 generate_stream。其餘兩家的啟動旗標留在它們的快速開始，這篇不發明。既有 TGI 部署可以繼續對照它自己的 Docker 例子，不必把別家的安裝命令套進去。維護模式的意思是小修還收、新功能不要假設還會加，不是這篇宣布它立刻不能用。選的時候先問這是新服務還是既有部署。新服務在 vLLM 與 SGLang 之間，再看你要的是說明裡已經點名的相容 API，還是同一個套件裡的擴散與多模態。既有部署就留在 TGI 自己的容器例子，不要為了比較把三個映像裝在同一台機器上互打。這篇沒有做那種互打。也沒有把三家的每秒輸出排成表。任何吞吐形容都只留在說明書原文，不換成比較結論。

## 參考來源

- https://github.com/vllm-project/vllm
- https://github.com/sgl-project/sglang
- https://github.com/huggingface/text-generation-inference
', 'https://github.com/vllm-project/vllm', timestamptz '2026-12-15 14:15:00+00');

COMMIT;
