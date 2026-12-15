BEGIN;

-- 第三輪：八篇開發工具實戰。命令來自本機 clone 的 README。

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '實戰上手：Aider 在終端裡跟模型一起改專案', 'Aider 是終端結對程式工具。README 的起步是 pip 裝 aider-install，再在專案目錄用模型與 API 金鑰啟動。', 'Aider 的 README 標題是 AI Pair Programming in Your Terminal。第一句寫它讓你和 LLM 結對，用來開新專案或改既有程式庫。LICENSE.txt 是 Apache License 2.0。這次讀的是安裝與 Getting Started，沒有把徽章上的安裝次數或每週 token 當成測量結果。

## 安裝

Getting Started 的第一段是：

```bash
python -m pip install aider-install
aider-install
```

然後進你的程式庫。同一段給了三個啟動例子：`aider --model deepseek --api-key deepseek=<key>`、`aider --model sonnet --api-key anthropic=<key>`、`aider --model o3-mini --api-key openai=<key>`。路徑 `/to/your/project` 是文件裡的占位，要換成真實目錄。

## 最小範例

在一個已經是 git 倉庫的小專案裡，先完成上面的安裝，再執行其中一條帶金鑰的 aider 命令。Features 寫它會為整個程式庫做地圖，以便在較大的專案裡工作，並會自動用看得懂的訊息做 git commit。你可以用平常的 git 工具看 diff 與還原。這些是 README 的功能敘述，不是我這次跑出來的日誌。

## 優點與限制

README 寫它最適合 Claude 3.7 Sonnet、DeepSeek R1 與 Chat V3、OpenAI o1、o3-mini 與 GPT-4o，但可以接到幾乎任何 LLM，包含本地模型。也寫支援一百種以上語言、可在 IDE 裡用、可加入圖片與網頁。軟體授權是 Apache 2.0 的 no-charge 條款，不表示模型 API 不計費。金鑰寫在命令列的 `--api-key`，文件用 `<key>` 占位。我沒有打開 llms.md 的全文，不補充那份檔案裡的其他模型排名。系統套件管理員是否會裝錯依賴，若只寫在別的安裝頁，這篇不以未讀頁面為準。

把 Getting Started 當成唯一的起步，不要先抄徽章。安裝是 python -m pip install aider-install，然後 aider-install。進專案後三條命令分別帶 deepseek、sonnet、o3-mini，金鑰旗標是 --api-key 加上供應者名稱與占位 <key>。Features 寫最適合的模型包含 Claude 3.7 Sonnet、DeepSeek R1 與 Chat V3、o1、o3-mini、GPT-4o，同時說可以接幾乎任何 LLM 與本地模型。它會做程式庫地圖並自動 git commit，方便用 git diff 還原。這些是功能說明。Apache 2.0 不包含模型費用。徽章上的安裝量與每週 token 是首頁生成的圖，這篇不把它當成實測。系統套件管理員的警告若在別頁，未讀就不引用。
把起步區的兩段命令當成今天唯一要照做的事。先用語言自帶的安裝器裝那個引導套件，再執行引導命令，然後進入你的程式目錄。三個例子分別對應三家的模型簡稱與金鑰旗標，占位符要換成你自己的鑰匙，不要把角括號留在命令裡。功能區說明它會畫出程式庫的地圖，並自動做出容易讀的提交，方便你用版本管理看差異與還原。最適合的模型名單與「幾乎都能接、也含本地」同時成立，代表名單是建議而不是唯一入口。授權是不收費的軟體條款，模型呼叫仍可能計費。首頁徽章上的次數與每週用量是生成出來的圖，這篇不把它寫成我核對過的統計。更細的模型排行在另一份文件，沒打開就不引用。
再補使用時的判斷。引導安裝與三條帶金鑰的啟動，是這份說明裡能直接複製的全部起步。模型簡稱不同，金鑰旗標的前綴也不同，不要把一家的前綴套到另一家。功能說明承諾地圖與自動提交，方便事後用版本管理回頭看，但那是產品描述，這篇沒有附上一次真實提交的訊息。軟體可以不另收費，模型仍要鑰匙。本地模型被寫進同一句「幾乎都能接」，所以沒有雲端鑰匙時應去安裝文件找本地接法，而不是在這三條雲端例子裡留空鑰匙。徽章數字不採用。
最後記一次範圍。這篇的命令只來自說明書的起步區，功能只來自同一份說明的功能區，授權只來自許可檔的開頭。沒有執行安裝，沒有產生提交，也沒有採用首頁徽章上的次數。若三條雲端例子都不符合你的鑰匙，請去安裝文件找本地模型的接法，不要在金鑰位置留空。

## 參考來源

- https://github.com/Aider-AI/aider
- 本機 clone 的 README.md Getting Started 與 Features、LICENSE.txt
', 'https://github.com/Aider-AI/aider', timestamptz '2026-12-15 12:00:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '實戰上手：Cline CLI 用一句話審計套件', 'Cline 的 README 稱它是 IDE、終端與桌面裡的開源編碼代理。CLI 的最小例子是 npm 全域安裝後執行 cline。', '根 README 寫 The open source coding agent in your IDE, terminal, and desktop。授權頁寫 Apache 2.0，並註明 Apache 2.0 © 2026 Cline Bot Inc.。CLI 的說明在 apps/cli/README.md，我讀了安裝與 Quick start。

## 安裝

根 README 的 CLI 區塊是 `npm i -g cline`。apps/cli 寫的是 `npm install -g cline`，nightly 是 `npm install -g cline@nightly`。同一段寫平台二進位涵蓋 macOS、Linux、Windows 的 arm64 與 x64。cline 套件會用 optional dependencies 選對二進位，安裝時不需要已裝好的 Node、Bun 或 Zig。這句是在說發布物，不是在說你用原始碼開發時的工具鏈。

## 最小範例

Quick start 有三種。互動是只打 `cline`。單次提示是：

```sh
cline "Audit this package and propose fixes"
```

也可以 `cat file.txt | cline "Summarize this"`。完整旗標看 `cline --help`。CLI 寫它和 VS Code 擴充、JetBrains 外掛、SDK 共用代理核心，所以 plan/act、MCP、checkpoints、rules、skills 與供應者設定在各表面上一致。JetBrains 外掛目前不開源，這是 README 的另一句，不影響上面的 CLI 命令。

## 優點與限制

終端可以互動，也可以無頭跑在 CI。單次 `cline "..."` 的核准行為若在後文寫成預設自動核准，以你打開的旗標說明為準；我讀到的 Quick start 只示範這三條命令。模型與金鑰要另備，文件列了多種供應者與環境變數名稱，我沒有把整張表抄完。沒讀到產品月費。e2e 文件若提到每次評估的 API 費用，那是測試條件，不是標價。桌面版 README 寫的是 macOS 與 Windows 的原生應用，和 CLI 的三平台二進位不要混成同一份支援矩陣。

根 README 的 CLI 是 npm i -g cline。apps/cli 寫 npm install -g cline，以及 cline@nightly。平台是 macOS、Linux、Windows 的 arm64 與 x64，發布套件用 optional dependencies 選二進位，安裝當下不要求已有 Node、Bun 或 Zig。Quick start 是 cline、帶一句話的 cline，以及 cat 檔案再管道進去。例子句子是 Audit this package and propose fixes，以及 Summarize this。CLI 與 VS Code、SDK 共用核心，所以 rules 與 MCP 的行為被寫成一致。JetBrains 外掛不開源。沒讀到月費。單次命令的自動核准若在更後面的旗標節，使用前打開那一節，不要只靠 Quick start 的三行假設它一定會先問你。
今天能照做的是全域安裝與三種啟動。根說明與命令列說明的安裝字串幾乎相同，一個用簡寫，一個用完整子命令，每晚建置則在套件名後加標籤。發布物會按作業系統與處理器架構選二進位，所以安裝說明才說當下不必先裝某幾個執行環境。這句不要理解成從原始碼開發也不需要那些工具。最小的三種跑法是打開互動、給一句審計提示、以及把檔案從管道送進去做摘要。它claim與編輯器、開發套件共用同一套核心，因此規則與外接工具的行為被寫成一致。某一家整合式開發環境的外掛不開源，不影響終端命令。月費沒讀到。若後文把單次提示寫成預設自動同意，請在使用前打開旗標說明，不要只靠快速開始的三行決定要不要在正式倉庫裡跑。
再補三種跑法的差別。只打命令是進入互動。帶一句話是單次任務，例子是請它審計套件並提出修法。管道是把檔案內容交進去做摘要。這三種都在快速開始，旗標細節在說明叫你去看幫助。發布物按平台選二進位，所以安裝說明才說不必先準備某幾個語言執行環境。從原始碼開發是另一回事。它與編輯器共用核心這句，用來解釋為什麼規則與外接工具會一致，不是用來證明某一家的外掛已經開源。那一家寫明目前不開源。費用沒有出現在我讀的段落。
最後記一次範圍。安裝字串與三種跑法都在我打開的說明裡。平台與二進位那句用來解釋為什麼安裝當下不必先準備某些執行環境。費用、自動同意的預設與某一家外掛不開源，能寫的只有讀到的那些句子。幫助命令的完整旗標沒有逐項展開。正式倉庫先在複本試。

## 參考來源

- https://github.com/cline/cline
- 本機 clone 的 README.md 與 apps/cli/README.md
', 'https://github.com/cline/cline', timestamptz '2026-12-15 12:05:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '實戰上手：goose 用 CLI 或 ACP 當代理後端', 'goose 的 README 把 oi-kit 與完整代理分開。CLI 用一條 curl 安裝，把自己的程式接到它則執行 goose acp。', '倉庫 README 標題是 Open Intelligence Kit (oi-kit) and goose。它寫 oi-kit 提供可重用的 Rust 元件，goose 是用這些元件做成的完整代理：可以用桌面或 CLI，也可以透過 ACP 當你自己的應用的代理後端。兩者都在這個倉庫。goose 屬於 Linux Foundation 的 Agentic AI Foundation。徽章是 Apache 2.0。

## 安裝

桌面版只給文件連結，平台寫 macOS、Linux、Windows。CLI 是：

```bash
curl -fsSL https://github.com/aaif-goose/goose/releases/download/stable/download_cli.sh | bash
```

裝完要照 Quickstart 設定模型再開工作階段。那份 Quickstart 在 goose-docs.ai，不在我讀的 README 正文裡，所以這篇不補設定模型的旗標。

## 最小範例

若你要把它嵌進自己的程式，README 的命令是：

```bash
goose acp
```

它以子程序啟動。你的應用送 prompt，收回串流回應、工具活動與權限請求。goose 提供代理、模型連線、工具與已存對話，介面與流程由你的應用負責。文件寫桌面版也是這樣跟後端說話。Rust 的 hello-world 只給了文件連結，README 沒有貼那段程式。

## 優點與限制

優點寫在 Build with oi-kit：用狀態機、operations、工具、模型供應者與上下文管理來組代理；可從已存狀態續跑；可跑在原生應用、伺服器或 WebAssembly；可在行程內載入本機模型，不必另開 Ollama 或推論伺服器。使用面寫它適合 coding、research、writing、automation、data analysis，並接 MCP。供應者寫超過 85 個，點名 Anthropic、OpenAI、Gemini、OpenRouter、Amazon Bedrock。限制也在同一段：oi-kit 是 alpha，文件版本要和依賴一致。Python 與 Kotlin bindings 目前只涵蓋 model providers、streaming 與 conversation compaction。Rust 才暴露完整 runtime。Known Issues 只有連結，README 沒有列出條目。

README 把元件庫與產品分開。oi-kit 是 Rust 元件：狀態機、operations、工具、供應者、上下文。goose 是用它做成的代理，桌面、CLI 或 ACP。Apache 2.0。CLI 安裝是指向 aaif-goose/goose releases 的 download_cli.sh。桌面只給文件連結，平台寫三種桌面系統。嵌入應用的最小命令是 goose acp，由你送 prompt、收串流、工具活動與權限請求。alpha 的限制是文件版本要對上依賴，Python 與 Kotlin 目前沒有完整 runtime。本機模型可以在行程內載入，不必先裝 Ollama，這是功能句，不是我跑過的基準。超過 85 個供應者是 README 的說法，點名了五家。Known Issues 沒有在 README 展開。
今天能區分的是元件與成品。元件讓你自己組狀態、動作、工具與供應者，成品則提供桌面、終端，以及給其他程式呼叫的子程序模式。子程序那條命令最短，適合想自己做介面的人。終端安裝是一條下載腳本，位址指向基金會組織的發布檔，不是桌面安裝程式。桌面只給文件連結，三種桌面系統都寫了，但步驟不在這份說明正文。限制要記三件：文件寫它還在早期、綁定語言目前沒有完整執行環境、已知問題沒有列在這份說明裡。本機模型可以在程序內載入而不必先裝另一個伺服器，這是功能描述。供應者數量是說明書的說法，並點了五個名字。設定模型的旗標在外部快速開始，這篇不補。
再補你該選哪條命令。若只要終端裡的代理，用下載腳本再去外部快速開始設定模型，設定步驟不在這份正文。若要把自己的介面接到它，用那條子程序命令，由你送提示並接收串流、工具與權限。桌面應用是第三條，只有下載文件的連結。元件庫仍是早期版本，綁定語言的能力比完整執行環境少，這決定你該用哪種語言嵌入。本機模型不必另開伺服器是功能句。供應者名單很長，正文只點名五家，其餘在連結。已知問題沒有展開，不能在這篇列故障表。
最後記一次範圍。元件與成品的差別、下載腳本、子程序命令、早期版本與綁定語言的限制，都在同一份說明的前半。設定模型的逐步旗標在外部文件，這篇不補。已知問題只有連結。供應者只點名了正文出現的那幾家。

## 參考來源

- https://github.com/block/goose
- 本機 clone 的 README.md
', 'https://github.com/block/goose', timestamptz '2026-12-15 12:10:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '實戰上手：OpenHands Agent Canvas 的無沙箱安裝', 'OpenHands 的 README 把 Agent Canvas 寫成自架的編碼代理控制台。無沙箱路徑是 npm 全域安裝後執行 agent-canvas，並警告代理能讀寫整台機器。', 'README 的產品名是 Agent Canvas。定位句是 The self-hosted developer control center for coding agents and automations。它寫可以跑 OpenHands、Claude Code、Codex、Gemini、Pi、OpenCode，或任何 ACP 相容代理，後端可以是 local、remote、cloud。LICENSE 是 MIT，Copyright © 2025 OpenHands contributors。clone 位址 All-Hands-AI/OpenHands 的 README 內部仍寫 OpenHands/OpenHands。

## 安裝

Option 1 沒有沙箱。前提是 Node.js 24 以上與 uv。命令是：

```sh
npm install -g @openhands/agent-canvas
agent-canvas
```

預設把整套本地堆疊拉起來。也可以 `agent-canvas --frontend-only` 或 `agent-canvas --backend-only`。警告寫這會把 agent-server 直接跑在安裝的機器上，代理對檔案系統有完整存取。UI 位址在 Quickstart 後文，我讀到的 Option 1 命令本身沒有改 host。

## 最小範例

在一台你願意讓代理讀寫的開發機上執行上面兩行，然後用瀏覽器打開文件所寫的本機位址。預設代理是開源的 OpenHands agent。要換成 Claude Code 或 Codex，是 ACP 那一層的設定，README 的表格說可以換，具體旗標在連結的文件，這次沒有打開。從原始碼開發是 clone、npm ci、npm run dev，並要求 Node.js 24 以上、特定 npm 版本與 uv。我沒有核對 npm 的完整版號字串以外的細節。

## 優點與限制

優點是同一套前端可以切 local、remote、cloud，並做 Slack、GitHub、Linear 這類自動化。可以自帶 LLM。筆電關掉後若要繼續跑，README 說最有力的方式是雲端伺服器，細節在 SELF_HOSTING.md。限制是 Option 1 沒有沙箱。Docker 路徑是另一個選項，映像與 volume 在 Option 2，我沒有把整段 docker run 逐行核對進這篇。文件寫本機監聽預設綁 127.0.0.1；若改成對外，不會自動注入 session key。把無沙箱模式暴露到區網之前，先讀那一節，不要只複製 npm 兩行就綁 0.0.0.0。

Agent Canvas 的無沙箱安裝只有兩行：全域 npm 套件 @openhands/agent-canvas，然後 agent-canvas。前提是 Node.js 24 以上與 uv。警告寫代理對檔案系統有完整存取。可以拆成 frontend-only 與 backend-only。預設代理是開源 OpenHands，表格說也能換 Claude Code、Codex、Gemini、Pi、OpenCode 等 ACP 代理。MIT，著作權 2025 contributors。筆電關機後要繼續跑，文件指向雲端與 SELF_HOSTING.md。監聽預設是本機。改成對外之前先讀 session key 那一節。Docker 是 Option 2，這篇沒有把映像標籤寫成已經逐行核對。clone 網址與 README 內部網址的組織名不同，以你 clone 的那份 README 原文為準。
今天的無沙箱路徑就是全域安裝後執行一個命令，前提是足夠新的執行環境與另一個套件工具。警告必須跟命令一起看：代理能碰到這台機器的檔案。可以只跑前台或只跑後台，但那仍是同一台機器。預設帶的是他們自己的開源代理，表格說也能換成其他幾種常見的編碼代理，換法在連結裡，這篇沒有打開。軟體許可允許修改。筆電關掉後若要繼續，說明指向雲端與另一份自架文件。監聽預設留在本機，改成對區網開放前要處理工作階段鑰匙，否則文件說不會自動幫你補。容器路徑是下一個選項，映像標籤這次沒有逐行核對，所以不要從這篇複製一段沒出現的完整容器命令。
再補風險與範圍。兩行安裝命令的旁邊就有警告，代理能讀寫這台機器的檔案，所以不要在放著私人鑰匙的日常環境裡先試無沙箱模式。只跑一半堆疊也不會變成沙箱。預設代理是他們自己的，其他代理是表格裡的能力，不是這兩行命令的參數。許可允許你改程式。長期運作指向另一份自架說明。對外出入口前要處理工作階段鑰匙。容器方案這篇沒有提供可複製的完整命令，避免把沒核對的映像標籤寫進去。組織名稱在克隆位址與說明內部不完全相同，以你正在看的那份說明為準。
最後記一次範圍。無沙箱的兩行命令、執行環境前提、檔案存取警告、預設代理與可更換的名單，都在快速開始的前半。容器的完整命令沒有抄進來。對外監聽與工作階段鑰匙只保留說明裡已經出現的警告，不補充沒讀到的設定鍵名稱。

## 參考來源

- https://github.com/OpenHands/OpenHands
- 本機 clone 的 README.md Quickstart Option 1、LICENSE
', 'https://github.com/OpenHands/OpenHands', timestamptz '2026-12-15 12:15:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '實戰上手：用 lm-eval 在 GPU 上跑 hellaswag', 'lm-evaluation-harness 是生成式語言模型的評測框架。基礎安裝不含模型後端。Hugging Face 範例假設有 CUDA，並先裝 lm_eval 的 hf 額外依賴。', 'README 的 Overview 寫這是一個統一框架，用來在大量不同任務上測試生成式語言模型。Features 寫超過 60 個學術基準、公開 prompt 以便重現，並寫它是 Hugging Face Open LLM Leaderboard 的後端。LICENSE.md 是 MIT，Copyright (c) 2020 EleutherAI。2025 年 12 月的消息寫基礎套件不再包含 transformers 與 torch，模型後端要分開裝。

## 安裝

```bash
git clone --depth 1 https://github.com/EleutherAI/lm-evaluation-harness
cd lm-evaluation-harness
pip install -e .
```

要用 Hugging Face 後端再執行 `pip install "lm_eval[hf]"`。API 後端是 `pip install "lm_eval[api]"`。只做基礎安裝就跑下面的 hf 範例，會缺後端。

## 最小範例

README 寫下面這條假設你有 CUDA GPU：

```bash
lm_eval --model hf \
    --model_args pretrained=EleutherAI/gpt-j-6B \
    --tasks hellaswag \
    --device cuda:0 \
    --batch_size 8
```

它下載並評測 Hub 上的 GPT-J-6B，任務是 hellaswag。沒有這張卡就不要照抄 `--device cuda:0`。文件也允許 `--model_args pretrained=/path/to/model` 指向本機路徑。我沒有改寫成 CPU 命令，因為那一節的假設寫的是 CUDA。

## 優點與限制

優點是任務多、prompt 公開、可換後端，包含 vLLM 與商業 API。限制是後端另裝。沒有 logits 或 logprobs 的模型只能跑 generate_until。呼叫託管 OpenAI 要先設定 OPENAI_API_KEY。結果可以寫到 `--output_path`。推上 Hub 或 W&B 需要額外權杖，那是你選擇上傳時才發生。README 沒有寫本機 hf 評測是否把資料送出機器。hf 不原生支援多節點，這句在文件的其他段，若你依賴多機，先打開該段再排實驗。2026 年 9 月的消息寫後端與指標可用 entry point 註冊，不必 fork，細節在 docs/plugins.md，這次沒讀。

基礎 pip install -e . 不含模型。hf 範例前要 pip install "lm_eval[hf]"。命令使用 --model hf、pretrained=EleutherAI/gpt-j-6B、tasks hellaswag、device cuda:0、batch_size 8，並註明假設 CUDA。沒有 GPU 就不要照抄裝置。本機權重可改 pretrained 路徑，文件有寫 /path/to/model。MIT，2020 EleutherAI。超過 60 個基準與公開 prompt 是優點。沒有 logprobs 的 API 模型只能 generate_until。OPENAI_API_KEY 只在走託管 API 時需要。本機 hf 是否外傳資料，README 沒寫。上傳 Hub 或 W&B 才需要額外權杖。2025-12 的消息說 torch 不再打進基礎套件，所以乾淨環境會在第一次 hf 命令缺套件，這是預期。
今天要分開兩次安裝。第一次只讓命令出現，第二次才裝能讀模型的額外項目。範例明確假設有相容的顯示卡，裝置寫在命令裡，批次大小也寫了，任務是一個常見的選擇題基準，模型是託管站上的一個現成權重。沒有那張卡就不要複製裝置參數。權重也可以改成磁碟路徑，說明有寫這個形式。軟體許可允許你改評測。優點是基準多、題目公開、後端可換。沒有對數機率的介面只能走生成。託管介面要環境變數裡的鑰匙。把結果推到模型站或實驗平台才需要另外的權杖，本機跑完若只寫到你指定的輸出路徑，說明沒有說資料一定會離開機器。基礎套件後來不再內建深度學習函式庫，所以第一次缺套件是預期，不是命令打錯。
再補第一次會失敗的原因。基礎安裝故意不含深度學習函式庫，所以範例前的額外安裝不是可選裝飾。範例又假設有顯示卡，裝置與批次大小都寫在命令裡。沒有顯示卡時，正確做法是改裝置或換後端，而不是重複執行同一條。任務與模型名稱是說明書選的現成例子，換成本機目錄時沿用它寫的路徑形式。結果預設可以留在你指定的輸出。上傳到別的網站才需要權杖。沒有對數機率的模型只能生成，不能跑需要機率的題。這決定你選商業介面時能跑哪些任務。
最後記一次範圍。兩次安裝、顯示卡假設、任務名、模型名、批次大小與裝置，都在說明的安裝與範例。上傳才需要權杖。本機評測是否外傳，說明沒寫就保持不寫。沒有機率輸出的模型只能走生成，這決定任務能不能跑。缺套件時先裝額外項目，不要把命令重跑當成解法。再確認顯示卡是否存在。

## 參考來源

- https://github.com/EleutherAI/lm-evaluation-harness
- 本機 clone 的 README.md Install 與 Hugging Face 範例、LICENSE.md
', 'https://github.com/EleutherAI/lm-evaluation-harness', timestamptz '2026-12-15 12:20:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '實戰上手：DeepEval 用 Pytest 風格測一則回答', 'DeepEval 把評測寫成 Pytest 風格。先安裝，寫測試檔，設定 OPENAI_API_KEY，再執行 deepeval test run。', 'README 寫 DeepEval 是簡單的開源 LLM 評測框架，類似 Pytest，但專門單元測試 LLM 應用。指標例子包含 G-Eval、task completion、answer relevancy、hallucination，並寫這些使用 LLM-as-a-judge，以及其他在你機器上本地跑的 NLP 模型。LICENSE.md 是 Apache License 2.0。安裝要求 Python 大於等於 3.10。

## 安裝

```bash
pip install -U deepeval
```

登入雲端報告是建議而非必須：`deepeval login`。文件寫平台免費、不必改程式，登入後所有測試案例會自動被記錄。隱私細節只給了連結，該頁我沒有打開。

## 最小範例

README 要你建立 test_ai_agent.py。測試函式用 GEval，criteria 是判斷 actual output 是否依 expected output 而正確，evaluation_params 是這兩個欄位，threshold 是 0.5。LLMTestCase 的 input 是 "What if these shoes don''t fit?"，actual_output 與 expected_output 是兩句關於 30 天退款的英文。然後：

```bash
export OPENAI_API_KEY="..."
deepeval test run test_ai_agent.py
```

actual_output 在範例裡是手寫占位，註解寫要換成你的應用真的輸出的文字。這則測試測的是評測器會不會判這兩句退款說明接近，不是去呼叫你的客服代理。

## 優點與限制

優點是可以把整條應用當黑盒、也可以看代理軌跡與單步，用來比較模型、提示詞與架構。文件寫指標可以用任意 LLM、統計方法或本機 NLP 模型。Quickstart 仍先給 OpenAI 金鑰。自訂模型只連到外部文件，那頁沒讀。未登入時測試案例是否離開本機，README 沒有寫死。登入之後則明確會記錄。正式環境的 traces 若接到 Confident AI，是登入與平台整合之後的行為，不是 pip install 的自動結果。不要把範例裡的退款句子當成你的產品文案。

Python 至少 3.10，pip install -U deepeval，授權 Apache 2.0。範例檔用 pytest 風格的 test_case，GEval 的 threshold 是 0.5，參數是 actual 與 expected。題目是鞋子尺寸，兩句英文都在說 30 天退款。actual_output 要換成你的程式輸出，範例裡是手寫。然後 export OPENAI_API_KEY 與 deepeval test run test_ai_agent.py。deepeval login 是建議，登入後案例會被記錄，隱私頁未讀。未登入是否離機，README 沒有寫死。文件說指標也可以用本機 NLP 模型，但 Quickstart 仍先給 OpenAI。不要把退款句子當成產品規格。這則測試先證明評測器能跑，不證明你的客服代理已接通。
今天的路徑是安裝、寫一個測試檔、設定鑰匙、再用它的測試命令跑。語言版本有下限。範例用一個評分器比較實際輸出與期望輸出，門檻寫在程式裡，題目與兩句回答都是關於退貨天數的英文占位。占位不是你的文案，註解要求換成應用真的說出的話。登入雲端被寫成強烈建議且不必改程式，但登入後案例會被記錄，隱私頁這次沒讀，所以不能代它保證資料怎麼處理。沒登入時是否仍會送出，說明沒有寫死，因此若你在意資料位置，先不要登入，只在本機看測試是否通過。文件也說可以用本機的語言模型當評審，但快速開始仍先示範某一家的鑰匙。這則測試先證明評測器能跑，不證明你的客服系統已經接上。
再補這則測試實際證明什麼。它證明評分器能比較兩段你寫好的文字，並用門檻決定通過與否。它不證明你的應用會自己產生那段退貨說明。占位句必須換成真實輸出，否則你只是在測範例作者的句子。鑰匙是環境變數。登入會把案例記到雲端，而且文件說不必改程式，所以登入與否會改變資料去向。隱私細節在沒打開的頁面，不能代為保證。若資料不能離機，就先不要登入，只看本機測試結果。本機評審是文件說做得到的另一條路，快速開始沒有把那條路的程式貼出來。
最後記一次範圍。安裝、門檻、占位句、環境變數與測試命令都在快速開始。登入會記錄案例。沒登入是否離機沒有寫死。這則測試只證明評分器能比較兩段文字，不證明你的應用已接通。隱私頁沒打開。

## 參考來源

- https://github.com/confident-ai/deepeval
- 本機 clone 的 README.md Installation 與 Write your first test case、LICENSE.md
', 'https://github.com/confident-ai/deepeval', timestamptz '2026-12-15 12:25:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '實戰上手：simonw/llm 從終端打一句提示', 'llm 是命令列與 Python 函式庫，用來呼叫遠端或本機模型。OpenAI 的最小例子是 llm keys set openai，再執行一句提示。', 'README 寫它是 CLI 與 Python 函式庫，可對 OpenAI、Anthropic 的 Claude、Google 的 Gemini、Qwen、Gemma、Kimi、DeepSeek、Mistral 以及其他模型下提示，包含遠端 API 與裝在自己機器上的模型。徽章授權是 Apache 2.0。它可以把提示與回應存進 SQLite、做 embeddings、從文字與圖片抽結構、讓模型執行 tools。

## 安裝

Quick start 給了四種：`pip install llm`、`brew install llm`、`pipx install llm`、`uv tool install llm`。Homebrew 有一個警告連結，警告正文不在 README。沒先安裝也可以用 uvx 打本機端點，見下一節。

## 最小範例

有 OpenAI API key 時：

```bash
llm keys set openai
llm "Ten fun names for a pet pelican"
```

註解寫預設模型是 gpt-6-luna。同一段還有從圖片抽文字，以及 `cat myfile.py | llm -s "Explain this code"`。若要打 LM Studio 這類 OpenAI 相容端點，不必先安裝：

```bash
uvx llm openai endpoint http://localhost:1234/v1 \
  -m google/gemma-4-12b \
  "What is the capital of France?"
```

端點要驗證就加 `--key`。Gemini 與 Anthropic 要先 `llm install llm-gemini` 或 `llm install llm-anthropic`，再 `llm keys set`，然後用 `-m` 指定模型。我讀到的例子是 gemini-3.5-flash 與 claude-sonnet-5。

## 優點與限制

優點是一個命令可以換端點，歷史留在本機 SQLite，插件才把其他供應者接進來。限制是 OpenAI 那則範例必須先有金鑰。README 沒有獨立的限制專節。本機端點的模型名稱要和你的伺服器一致，文件用的是 gemma-4-12b 與 localhost:1234，不是每台機器的預設。不要把預設模型名稱 gpt-6-luna 當成所有插件的預設。金鑰存在 llm 自己的設定裡，命令是 keys set，不是每次都寫進 shell history 的長旗標。

四種安裝是 pip、brew、pipx、uv tool。OpenAI 路徑是 llm keys set openai，再 llm 加一句英文提示。註解寫預設模型 gpt-6-luna。同一節能從圖片抽字，也能把程式從標準輸入送進去並加 -s 系統提示。不安裝而打本機端點用 uvx llm openai endpoint，例子是 localhost 的 1234 與 gemma-4-12b，要金鑰再加 --key。Gemini 與 Anthropic 要先 llm install 對應插件再 keys set，模型名例子是 gemini-3.5-flash 與 claude-sonnet-5。Apache 2.0。SQLite 日誌是功能列表裡的連結說明。README 沒有限制專節。預設模型只屬於這段 OpenAI 範例，不要套到插件。Homebrew 警告正文不在 README。
今天可以選四種安裝，其中一種不必先安裝就能用暫存命令打本機服務。有某一家鑰匙時，先把鑰匙存進它自己的儲存，再送一句提示。說明在該段註解寫了預設模型的名字，這個預設不要套到其他插件。同一段還示範從圖片抽字，以及把程式從管道送進並加上系統提示。本機相容服務的例子用迴路位址、連接埠與一個模型名，需要驗證再加旗標。另外兩家要先裝插件、存鑰匙、再用模型旗標指定，例子裡的模型名是說明書寫的，不是我替你選的最新別名。軟體許可是常見的可修改條款。歷史可以留在本機資料庫，這是功能列表。說明沒有獨立的限制章，所以限制就是：沒鑰匙就不能跑那段遠端例子，插件不會自動出現。套件管理員的警告正文不在這份檔案。
再補預設值的範圍。存鑰匙再送一句話，是某一家的路徑，註解裡的預設模型只屬於這段。圖片與管道是同一節的另外兩個例子，用來說明它不只吃一句話。本機服務的例子不必先安裝，用暫存命令、迴路位址與說明書裡的模型名。另外兩家要先裝插件。四種安裝方式等價於把命令放到路徑上，其中一種套件管理員的警告不在這份說明裡，所以不轉述警告內容。歷史資料庫與工具能力在功能列表，細節在連結。沒有鑰匙就不要期待遠端例子會成功。插件不會因為你裝了主程式就出現。
最後記一次範圍。四種安裝、存鑰匙、預設模型註解、管道、圖片與本機端點例子都在快速開始。插件要另外裝。警告正文不在說明裡。預設模型不要套到其他家。沒有鑰匙就不要跑那段遠端例子。插件要另外安裝才會出現，否則找不到模型才行。

## 參考來源

- https://github.com/simonw/llm
- 本機 clone 的 README.md Quick start
', 'https://github.com/simonw/llm', timestamptz '2026-12-15 12:30:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '實戰上手：用 Docker 在一分鐘內跑起 Tabby', 'Tabby 的 README 把它寫成可自架、對應 GitHub Copilot 的編碼助理。一分鐘路徑是帶 GPU 的 docker run，模型參數寫在 serve 後面。', 'README 寫 Tabby is a self-hosted AI coding assistant, offering an open-source and on-premises alternative to GitHub Copilot。三點功能是：自包含，不需要 DBMS 或雲端服務；OpenAPI，方便接到既有設施；支援消費級 GPU。根授權把 ee/ 指到另一份企業授權，其餘是 Apache 2.0。ee/LICENSE 寫正式環境要有效的 Enterprise 授權與訂閱；開發與測試可以複製修改，不需訂閱；沒有授權就不能散布或販售 ee 的部分。

## 安裝

Getting Started 的一分鐘方式不是從這個 clone 編譯，而是：

```bash
docker run -it \
  --gpus all -p 8080:8080 -v $HOME/.tabby:/data \
  tabbyml/tabby \
  serve --model StarCoder-1B --device cuda --chat-model Qwen2-1.5B-Instruct
```

`--gpus all` 與 `--device cuda` 假設主機有 NVIDIA GPU 與可用的容器 GPU。資料目錄是家目錄下的 .tabby。連接埠是 8080。從原始碼的 Contributing 段要求 clone 時帶 submodules，再裝 protobuf 等套件後 cargo build。那是貢獻者路徑，不是這條一分鐘命令。

## 最小範例

在有 GPU 的機器上執行上面的 docker run，等服務聽 8080。模型名 StarCoder-1B 與聊天模型 Qwen2-1.5B-Instruct 是這條命令寫死的，不是我另外選的。IDE 外掛的安裝在文件連結，README 這一段沒有貼 VS Code 的安裝指令。更完整的推論類型與並行設定也只給文件連結。

## 優點與限制

優點是自架、不綁一個必須存在的資料庫，並用 OpenAPI 讓 Cloud IDE 這類系統來接。限制是這條最快路徑要 GPU 與 Docker。沒有 GPU 時不要照抄 `--gpus all`。ee 目錄的企業功能不能靠 Apache 2.0 拿去正式環境散布。README 的 What''s New 列了 2025 年的版本記事，那些是產品公告，不是這條 docker 命令的參數。我沒有打開企業授權的每一條義務，只讀到正式使用要訂閱、開發測試可以改。

一分鐘命令是 docker run，--gpus all，發布 8080，volume 指到家目錄 .tabby，映像 tabbyml/tabby，參數 serve、模型 StarCoder-1B、device cuda、chat-model Qwen2-1.5B-Instruct。沒有 GPU 不要照抄。自包含、不需 DBMS、OpenAPI、消費級 GPU 是 README 的三點。根授權把 ee 排除在 Apache 2.0 之外。ee 的開頭寫正式環境要 Enterprise 訂閱，開發測試可以改，無授權不可散布販售。從原始碼要 submodules 與 cargo，那是貢獻路徑。IDE 外掛安裝只給文件連結。What''s New 的日期公告不是這條命令的旗標。我只讀授權開頭，沒有把企業條款的每一條義務抄進來。
今天的最短路徑是一條容器命令，而不是在這棵樹裡編譯。它要求顯示卡、打開一個連接埠、把家目錄下的資料夾掛進去，並在服務參數裡寫兩個模型名字與裝置。沒有顯示卡就不要複製那兩個旗標。說明用三句話描述它為什麼適合放在自己的機房：不強制資料庫、有開放的介面、能用消費級顯示卡。授權要拆開看，企業目錄不在一般許可裡，正式使用要訂閱，開發測試可以改，但沒有授權就不能把那一部分拿去散布或販售。我只讀了企業許可的開頭，沒有把它的每一條義務當成已全文確認。從原始碼編譯要子模組與系統套件，那是貢獻者路徑。編輯器外掛的安裝步驟只存在文件連結，不在這條一分鐘命令裡。
再補什麼時候不要用這條命令。它把顯示卡、連接埠、資料目錄與兩個模型名綁在一起，適合有相容顯示卡與容器環境的機器。沒有顯示卡時，這條不是稍等就會好，而是旗標不適用。自架的三個理由是說明書的賣點：不必資料庫、有開放介面、能用消費級顯示卡。企業目錄的許可與其餘程式不同，正式環境要訂閱，開發測試可以改，散布與販售在沒有授權時被禁止。我只確認了開頭這幾句。編譯路徑要子模組，與這條容器命令無關。編輯器怎麼安裝不在這一段。
最後記一次範圍。容器命令裡的顯示卡、連接埠、資料目錄與兩個模型名是說明書寫的。沒有顯示卡就不要複製。企業目錄的許可與其餘程式不同，我只讀了開頭。編譯與編輯器安裝不在這條一分鐘路徑裡。

## 參考來源

- https://github.com/TabbyML/tabby
- 本機 clone 的 README.md Run Tabby in 1 Minute、根 LICENSE 與 ee/LICENSE 的開頭
', 'https://github.com/TabbyML/tabby', timestamptz '2026-12-15 12:35:00+00');

COMMIT;
