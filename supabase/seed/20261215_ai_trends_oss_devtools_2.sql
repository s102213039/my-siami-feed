BEGIN;

-- 第二輪：十篇原始碼導讀。事實來自本機淺層 clone。

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：anthropics/skills 怎麼把說明書變成可載入的技能', 'skills 倉庫沒有伺服器。技能是資料夾加 SKILL.md，marketplace.json 決定能安裝哪一組。', '這個淺層 clone 的頂層沒有 LICENSE，也沒有 package.json。README 第一句寫：Skills 是資料夾，裡面是說明、腳本與資源，Claude 會動態載入，用來把專門任務做得更穩。同一頁說這個倉庫是示範，展示 Claude 的 skills 系統能做什麼，範圍從創作到技術任務再到企業流程。文件處理的 docx、pdf、pptx、xlsx 被寫成正式產品裡文件能力的參考實作，並註明它們是 Apache 2.0。免責聲明寫這些技能只供示範與教育，Claude 實際行為可能不同，關鍵任務前要在自己的環境測過。

## 目錄怎麼分成可安裝的組

頂層看得到 `.claude-plugin/`、`skills/`、`spec/`、`template/`、`README.md`、`THIRD_PARTY_NOTICES.md`。`spec/agent-skills-spec.md` 這次沒有展開站上規格。真正決定安裝範圍的是 `.claude-plugin/marketplace.json`。我打開的這份 JSON 名稱是 `anthropic-agent-skills`，metadata 版本是 1.0.0。plugins 陣列裡有五組：`document-skills` 指向 xlsx、docx、pptx、pdf；`example-skills` 指向 algorithmic-art、brand-guidelines、canvas-design、doc-coauthoring、frontend-design、internal-comms、mcp-builder、skill-creator、slack-gif-creator、theme-factory、web-artifacts-builder、webapp-testing；另外三組是 claude-api、academy-guide、discernment-nudge，各自只含一個資料夾。宿主若只裝 document-skills，就不會連帶載入 mcp-builder。

每個技能的入口是該資料夾的 `SKILL.md`。README 的最小例子是 YAML frontmatter 加 `name` 與 `description`，後面才是步驟。模型先看 description 決定要不要載入，載入後才照正文做。這和把整包說明一次性塞進系統提示不同：沒被選中的技能不佔那一輪的上下文。

## 驗證腳本實際檢查什麼

我讀了 `skills/skill-creator/scripts/quick_validate.py`。它要求目錄裡有 `SKILL.md`，檔案必須以 `---` 開頭，frontmatter 必須是 YAML 字典。允許的頂層鍵只有 `name`、`description`、`license`、`allowed-tools`、`metadata`、`compatibility`。多出來的鍵會失敗，並把允許清單印出來。這支腳本是技能作者的閘門，不是 Claude 執行時的伺服器。README 沒有寫一支「啟動 skills 服務」的命令。Claude Code 的用法是：

```
/plugin marketplace add anthropics/skills
/plugin install document-skills@anthropic-agent-skills
/plugin install example-skills@anthropic-agent-skills
```

裝好後 README 的例子是直接說「用 PDF skill 抽出某個 pdf 的表單欄位」。Claude.ai 那段寫這些範例技能已經提供給付費方案。API 只給了文件連結，這次沒有讀那份 Quickstart。

## 適合拿來做什麼

適合當自己寫 skill 的範本，以及看一份生產環境用過的文件技能長什麼樣。不適合把它當成可獨立部署的應用。沒有根目錄授權檔時，不要假設每一個子資料夾都自動是 Apache 2.0；README 說的是「許多」以及文件那四個。`quick_validate.py` 之後還有 name 格式檢查，我只讀到允許鍵那一段，更後面的長度限制以你打開的檔案為準。`academy-guide` 等技能的正文這次沒讀，不描述它們的步驟。

## 跟著這三個檔把資料流走完

先讀 README 的 About 與 Disclaimer，確認這不是執行時。接著打開 marketplace.json，用插件名稱對資料夾。document-skills 的四個路徑都在 skills 底下，example-skills 則是另一組清單。若你要做的事是抽 PDF 表單，只裝 document-skills 就對得上 README 的例子。若你要看技能怎麼被檢查，再打開 skill-creator 的 quick_validate.py，不要先讀藝術或品牌那些正文。

驗證腳本的順序是：路徑轉成 Path，確認 SKILL.md 存在，讀全文，拒絕不是以 --- 開頭的檔，用正則抽出第一段 frontmatter，yaml.safe_load 之後必須是 dict。允許鍵是集合，不是清單順序。意外的鍵會失敗。這能擋掉把執行參數寫進未定義欄位的技能，但不能證明技能步驟是對的。description 寫得好不好，腳本的這一段不評分。

README 的 Claude Code 流程是先註冊市集，再安裝命名插件。安裝後的使用方式是在對話裡提到技能，而不是執行一個本地二進位。付費方案那句只涵蓋 Claude.ai 上的範例技能，不要把它理解成 clone 下來就能離線呼叫 Claude。API 段只有連結。template 目錄 README 說可以當起點，我沒有打開 template/SKILL.md 的全文，寫新技能時仍應以你自己打開的範本為準。

THIRD_PARTY_NOTICES.md 這次沒讀。文件技能裡的 Python 腳本，例如 pdf 的表單抽取，也不在這次打開的檔案裡。導讀因此停在「清單、格式、驗證」這三層。若要改 docx 的實作，請另開 skills/docx，不要用這篇補上沒看過的函式名稱。

## 實際改一份技能時會碰到什麼

從 marketplace.json 選一個你會用到的路徑，例如 document-skills 的 ./skills/pdf，或 example-skills 的 ./skills/skill-creator。不要一次讀完 skills 目錄。先確認該資料夾有 SKILL.md，再用 quick_validate.py 的規則心算：檔案開頭是三個減號，frontmatter 是字典，鍵不能超出 name、description、license、allowed-tools、metadata、compatibility。description 要讓模型知道何時載入，正文才寫步驟。allowed-tools 若存在，是在告訴宿主這個技能打算用哪些工具，驗證腳本只檢查鍵名合法，不檢查工具真的存在。

裝進 Claude Code 的單位是插件名，不是單一檔案。document-skills 一次帶四個文件技能，example-skills 一次帶清單裡的那十二個路徑，其中包含 doc-coauthoring。claude-api、academy-guide、discernment-nudge 是單獨插件。若只要 PDF，不要為了方便裝整個 example-skills。README 的對話例子是請它使用 PDF skill 抽表單欄位，那是裝好之後的用法，不是 python 指令。

根目錄沒有 LICENSE。Apache 2.0 是 README 對「許多技能」與四個文件技能的聲明。新技能若要散布，把 license 寫進 frontmatter，並在該資料夾放授權檔，不要假設倉庫根已經幫你覆蓋。spec 目錄指向站上規格，這次 clone 沒有把規格內文帶進來。改格式前以你打開的 quick_validate.py 為準，不要憑記憶加新的 frontmatter 鍵。
再核對安裝單位與檔案單位的差別。檔案單位是一個含 SKILL.md 的資料夾。安裝單位是 marketplace.json 裡的 plugin name。document-skills 的 skills 陣列是四條相對路徑，example-skills 是十二條，另外三個插件各一條。JSON 的 owner email 與 metadata version 1.0.0 只說明這份市集清單，不代表每個技能的版本。quick_validate.py 用正則抓第一個 frontmatter，所以 SKILL.md 後面的第二個 --- 區塊不會被當成欄位。允許鍵用集合差集檢查，順序不重要，多一個鍵就失敗。這對作者是閘門，對執行中的 Claude 不是伺服器。README 要你在自己的環境測試，因為產品行為可能和示範不同。付費方案那句只涵蓋 Claude.ai 上已經提供的範例，不是 clone 後的離線授權。
這篇沒有把倉庫跑成服務，因為根目錄根本沒有可啟動的程式。你要核對的是清單與格式。先看市集檔把哪些資料夾捆成一個可安裝的名字，再看驗證腳本拒絕哪些前言欄位。示範用的免責文字提醒你，產品裡的實際行為可能和這些說明不同，所以關鍵流程要在自己的環境重做一次。文件技能與範例技能分開裝，避免為了一個表格抽取把整包創作範例都載進上下文。規格正文不在這次的檔案裡，格式是否能過多餘的欄位，以驗證腳本當下的允許集合為準。付費方案的句子只描述網站上已經提供的範例，不能理解成把資料夾複製到磁碟就等於取得呼叫額度。第三方聲明這次沒讀，若你要再散布某個帶腳本的技能，先打開該資料夾自己的授權，不要用倉庫沒有根授權這件事反推全部都可任意閉源。

## 參考來源

- https://github.com/anthropics/skills
- 本機 clone 的 README.md、`.claude-plugin/marketplace.json`、`skills/skill-creator/scripts/quick_validate.py`
', 'https://github.com/anthropics/skills', timestamptz '2026-12-15 10:00:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：Superpowers 如何在工作階段開始時注入流程', 'Superpowers 7.1.0 把一套技能在 SessionStart 注入代理。核心檔是 using-superpowers 的 SKILL.md，要求先叫技能再回答。', '`package.json` 的 name 是 superpowers，version 是 7.1.0，description 寫它是給 coding agents 的技能與 runtime bootstrap。`main` 指向 `.opencode/plugins/superpowers.js`。`pi.extensions` 指向 `./.pi/extensions/superpowers.ts`，`pi.skills` 指向 `./skills`。根目錄 LICENSE 開頭是 MIT License，Copyright (c) 2025 Jesse Vincent。README 第一段寫：這是一套完整的軟體開發方法，建在可組合的技能上，並用一開始的指示讓代理真的去用它們。

## 注入發生在工作階段開始

我讀了 `hooks/session-start` 的前段。它是一支 shell，註解寫 SessionStart 時 PATH 可能是空的，所以不用 dirname、不用 cat。它用 `$0` 推出插件根目錄，再讀 `skills/using-superpowers/SKILL.md`。讀失敗時內容會變成 "Error reading using-superpowers skill"。這支 hook 的工作不是執行測試或改檔，而是把那份 Markdown 送進宿主的 additional context。README 的安裝表依 harness 分開，Claude Code 的官方市集命令是 `/plugin install superpowers@claude-plugins-official`，Antigravity 是 `agy plugin install https://github.com/obra/superpowers`。同一頁寫若你用多個 harness，要各裝一次。

被注入的那份 `SKILL.md` 我有打開。frontmatter 的 description 寫：在任何對話開始時使用，要求在任何回答之前先呼叫技能，包含澄清問題。正文有 `<SUBAGENT-STOP>`：若你是被派去執行特定任務的子代理，忽略這份技能。接著要求只要有 1% 的可能用得上某個技能，就必須呼叫。優先序是流程技能先於實作技能："Let''s build X" 先走 brainstorming，"Fix this bug" 先走 systematic-debugging。使用者的 CLAUDE.md、AGENTS.md 與直接指示優先於技能。

## 方法論在 README，步驟在各技能檔

README 的 How it works 把流程寫成：先問你真正要做什麼，再把規格分成讀得完的小段，你簽字後寫一份給「沒品味、沒判斷、討厭測試的初級工程師」也能跟著做的計畫，強調 red/green TDD、YAGNI 與 DRY。你說 go 之後才跑 subagent-driven-development。它也寫技能會自動觸發，你不必做特別的事。商業支援信箱是 sales@primeradiant.com，那是企業服務聯絡方式，不是跑這份原始碼的前提。

`skills/` 這次看得到 brainstorming、writing-plans、test-driven-development、systematic-debugging、subagent-driven-development、using-git-worktrees 等目錄。我沒有讀完每一份正文。導讀時應把 using-superpowers 當成總開關，再按任務打開對應的 SKILL.md，不要把 README 的敘事當成程式已經實作的狀態機。

## 適合誰，以及不該假設的事

適合想把編碼代理固定成「先設計、再計畫、再 TDD」的人，而且你用的 harness 在 README 安裝表裡。不適合把它當成模型或推論引擎。版本 7.1.0 來自這次 clone 的 package.json，不是線上發行說明。session-start 後段怎麼依 CURSOR_PLUGIN_ROOT 或 CLAUDE_PLUGIN_ROOT 改 JSON 形狀，我只讀到讀檔之前，沒有把後面的分支寫成事實。OpenCode 的 plugin 本體我沒有逐行讀。

## 從 hook 讀到技能優先序

讀碼順序建議是 package.json、hooks/session-start 前段、using-superpowers 的 SKILL.md、最後才是 README 的方法論。package.json 告訴你版本與兩個宿主入口：OpenCode 的 main，以及 Pi 的擴充與技能目錄。session-start 告訴你注入的檔案路徑是固定的，不是掃描整個 skills 目錄。SKILL.md 告訴你子代理要停、一般對話不能跳過技能、流程技能先於實作技能。

1% 那條是技能正文，不是 shell 程式。shell 只負責把檔案讀進來。代理若沒有執行這份 Markdown，hook 仍然只是送了一段文字。README 說技能會自動觸發，指的是宿主把這段指示放進上下文之後的模型行為，不是倉庫裡有一個排程器。

安裝命令我只核對了 Claude Code 的官方市集與 Antigravity 的 agy 那一行。Cursor、Codex、Gemini、Copilot、Grok、Kimi、Pi、Qwen、Hermes、Muse 的命令在同一份 README 的後段，這次沒有逐條抄進文章。要用哪個 harness，打開對應小節再貼命令。商業信箱不要寫進自動化。

技能目錄的名稱可以用來對任務：要設計就找 brainstorming，要除錯就找 systematic-debugging，要測試驅動就找 test-driven-development。那些檔案的鐵律句子我沒有在這次閱讀中打開，所以不引用。using-superpowers 已寫使用者的直接指示優先，代表你仍可以在對話裡覆寫流程。

## 一次工作階段實際發生的事

宿主啟動時跑 hooks/session-start。腳本用自己的路徑推出插件根，讀 skills/using-superpowers/SKILL.md。讀得到就把全文送進上下文，讀不到就送入錯誤字串。因此技能沒裝好時，代理看到的不是空白，而是一句 Error reading using-superpowers skill。這能幫助你分辨 hook 有跑、檔案卻不在。

代理接著被要求先呼叫技能再回答。子代理若是被派去執行特定任務，同一份檔案叫它停下來，不要再套這層流程。所以主對話與子任務的行為不同，這是寫在 Markdown 裡的條件，不是兩支程式。流程技能先於實作：做新功能先 brainstorming，修 bug 先 systematic-debugging。使用者自己的 CLAUDE.md、AGENTS.md 與當下指令優先。你若明確說不要計畫、直接改某一行，這份技能允許被蓋過。

package.json 的 7.1.0 同時服務 OpenCode 與 Pi 的入口。README 的安裝表很長，我核對的是 Claude Code 的 /plugin install superpowers@claude-plugins-official，以及 Antigravity 的 agy plugin install。其他 harness 的命令留在 README 各小節，複製前打開那一節，避免把 Claude 的斜線指令貼進終端。商業信箱是支援聯絡，不是執行依賴。MIT 允許你改技能文字，但改了 using-superpowers 就會改掉每一次注入的內容，先在一個測試代理上看它是否仍在回答前呼叫技能。
再核對注入與方法論不是同一層。shell 只讀一個固定檔案，不掃描 skills 目錄，也不執行測試。SKILL.md 才決定呼叫順序與子代理是否停用。README 的 How it works 描述設計、計畫、TDD 與 subagent，那些步驟住在其他技能檔，這次沒有打開，所以不能把 README 的敘事當成已實作的狀態機。版本 7.1.0 來自 package.json 的 version 與 description。main 與 pi.extensions 是兩個宿主的入口，不表示每個 README 小節的安裝命令都已經在這兩個檔案裡實作。改 using-superpowers 會改每一次工作階段看到的文字。先在測試對話確認它仍要求先呼叫技能，再考慮改優先序那兩句例子。MIT 的著作權行是 2025 Jesse Vincent。商業信箱不要寫進 CI。
這篇沒有執行任何代理，只確認工作階段開始時會讀哪一份說明。殼腳本的價值是在路徑可能壞掉時仍能讀檔，失敗時留下明確的錯誤句，而不是靜靜地什麼都不注入。說明書本身要求先選技能再開口，但又讓被派去做事的子任務跳過這層，也讓你自己的專案指示優先。因此它是預設流程，不是不能關掉的鎖。版本號來自套件描述，授權來自根檔開頭的許可與年份人名。安裝表很長，這篇只核對了兩條，其餘請對著小節複製，以免把對話指令貼進錯誤的外殼。方法論裡的測試驅動與除錯鐵律住在別的技能檔，沒打開就不引用。若你改的是被注入的那一份，等於改了每一次對話的第一段上下文，先用一個無關緊要的問題看它是否仍先宣告使用哪個技能。

## 參考來源

- https://github.com/obra/superpowers
- 本機 clone 的 README.md、package.json、LICENSE、hooks/session-start、skills/using-superpowers/SKILL.md
', 'https://github.com/obra/superpowers', timestamptz '2026-12-15 10:05:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：MiniMind 的 64M 模型與預訓練入口', 'MiniMind 用 PyTorch 自己寫 Causal LM。MiniMindConfig 預設 8 層、隱藏維度 768、詞表 6400。預訓練腳本預設讀一份 jsonl。', 'README 寫這個專案要完全從 0 開始，用約 3 塊錢與 2 小時訓練出約 64M 的超小語言模型。它註明 2 小時是單張 NVIDIA 3090 上 SFT 跑完 1 epoch，3 塊錢是該時段 GPU 租金。另一句寫核心算法用 PyTorch 原生實作，不靠第三方庫的高層抽象。根目錄 LICENSE 是 Apache License 2.0。這次 clone 的頂層有 `model/`、`trainer/`、`dataset/`、`scripts/`、`eval_llm.py`、`requirements.txt`。`dataset/` 裡沒有看到預設的 jsonl 資料檔，只有程式與說明。

## 模型定義在一個檔案裡

`model/model_minimind.py` 的 `MiniMindConfig` 繼承 `PretrainedConfig`，`model_type` 是 `"minimind"`。我讀到的預設是 `hidden_size=768`、`num_hidden_layers=8`、`use_moe=False`、`vocab_size=6400`、`num_attention_heads=8`、`num_key_value_heads=4`。`head_dim` 由隱藏維度除以頭數得到。`max_position_embeddings` 預設 32768，`rope_theta` 預設 1e6，`hidden_act` 預設 silu。`inference_rope_scaling` 為真時才填 YaRN 的 `rope_scaling`，其中 `original_max_position_embeddings` 是 2048、`type` 是 `"yarn"`。註解寫 MoE 欄位在 `use_moe` 為假時忽略。後面的 Block 與損失我沒有逐行讀完，所以不描述 attention 實作細節。

## 預訓練腳本的預設值

`trainer/train_pretrain.py` 的 argparse 我有逐條看。預設 `--epochs 2`、`--batch_size 32`、`--learning_rate 5e-4`、`--dtype bfloat16`、`--hidden_size 768`、`--num_hidden_layers 8`、`--max_seq_len 340`、`--use_moe 0`、`--data_path ../dataset/pretrain_t2t_mini.jsonl`、`--from_weight none`、`--from_resume 0`、`--accumulation_steps 8`。裝置預設是有 CUDA 就用 `cuda:0`，否則 `cpu`。`--use_wandb` 是 store_true，主程式裡若打開，實際是 `import swanlab as wandb`。`from_resume==1` 才呼叫 `lm_checkpoint`。模型用 `MiniMindConfig(hidden_size=..., num_hidden_layers=..., use_moe=bool(args.use_moe))` 建立，資料集是 `PretrainDataset(args.data_path, tokenizer, max_length=args.max_seq_len)`，優化器是 AdamW。

要跑起來，依 README 與腳本路徑：裝 `requirements.txt`，另外下載資料與權重（clone 裡沒有那份 jsonl），再到 `trainer` 執行 `python train_pretrain.py`。推理入口是倉庫根的 `eval_llm.py`，README 寫了 `--load_from`。我沒有把 eval 的參數表讀完，不列它的每一個旗標。`requirements.txt` 裡 torch 那行是否被註解，以你打開的那份為準；我這次沒有逐行核對依賴清單。

## 適合拿來做什麼

適合想讀一份看得到的小 Causal LM，並自己跑預訓練迴圈的人。64M、8 層、詞表 6400 是設定預設，不是我重訓後量到的參數量。README 的 2 小時與 3 塊錢是作者在 3090 上的說法。CUDA 不可用時腳本仍可選 CPU，速度會差很多，這點要自己試。不建議把這份教學權重直接當成生產助理。dLM 與線性注意力 README 標成拓展，程式在別的討論，不在我讀的這兩個檔案裡。

## 把設定與訓練迴圈對在一起

MiniMindConfig 的數字要和 train_pretrain.py 的預設一起看。兩邊的 hidden_size 都是 768，層數都是 8，use_moe 預設關。訓練腳本另外把 max_seq_len 設成 340，這不是 Config 裡的 max_position_embeddings。位置編碼的上限預設 32768，YaRN 只在 inference_rope_scaling 為真時寫進 rope_scaling，而且 original_max_position_embeddings 是 2048。訓練截斷、配置裡的最大位置、推理時的外推，是三個不同欄位。不要用 340 去說模型只能記 340 個 token，也不要用 32768 去說這次預訓練已經用那麼長的序列。

腳本前段還有分散式與隨機種子。init_distributed_mode 之後，若分布式已啟動，裝置改成 cuda 加上 local rank，種子加上 rank。沒有 CUDA 時 argparse 的預設裝置是 cpu，混合精度上下文在 cpu 上用 nullcontext。dtype 預設字串是 bfloat16，解析後若不是這個字串就用 float16。GradScaler 只在 dtype 為 float16 時啟用。這些都寫在我讀到的主程式順序裡：環境、目錄與 checkpoint、混合精度、可選的 swanlab、然後才建立模型與 DataLoader。

資料檔預設路徑是相對 trainer 目錄的上一層 dataset。這次 clone 沒有那份 jsonl，所以 python train_pretrain.py 在乾淨樹裡會在讀資料時失敗，這是預期，不是腳本壞了。權重預設 from_weight 為 none，表示從頭訓練。from_resume 為 1 才載入 checkpoint 的模型、優化器與 scaler。README 的下載命令是另一條路，用來拿作者發布的權重做推理，不是 train_pretrain 的預設。

SFT、LoRA、DPO、PPO、GRPO 各自有 trainer 目錄裡的腳本名稱。我沒有打開那些檔，不比較它們的學習率。eval_llm.py 與 scripts 裡的 API、Streamlit 也沒讀。導讀範圍就是配置類別與預訓練入口。

## 從設定到第一次訓練會踩到的落差

MiniMindConfig 預設 8 層、隱藏維度 768、8 個 attention head、4 個 key-value head、詞表 6400、silu、rope theta 一百萬、最大位置 32768。訓練腳本預設序列長度卻是 340。這不是矛盾，是兩種用途：配置描述模型結構能放多長的位置，argparse 決定這次預訓練實際截斷多長。YaRN 只在 inference_rope_scaling 打開時寫入，原始長度欄位是 2048。推理要外推時才碰它，預訓練預設路徑不會。

train_pretrain.py 的順序是：解析參數、初始化分散式與種子、建立存檔目錄、必要時讀 checkpoint、設定混合精度、可選地把 swanlab 當成 wandb、再用 MiniMindConfig 與 PretrainDataset 組模型與資料。優化器是 AdamW，學習率 5e-4，兩輪，batch 32，累積 8 步。沒有 CUDA 就用 CPU，CPU 上不用 autocast。bfloat16 是預設字串；若被解析成別的，GradScaler 只在 float16 時打開。

資料檔不在這次 clone。預設路徑 ../dataset/pretrain_t2t_mini.jsonl 是相對 trainer 目錄。直接執行會在讀資料失敗，要先依 README 下載資料集放到 dataset。from_weight 預設 none 是從頭訓練，不是載入作者發布的 minimind-3。那組權重是給 eval_llm.py 的另一條路。README 的兩小時與三塊錢是 3090 上的說法，CPU 或較小的卡不會得到同一數字。其他訓練階段的腳本在 trainer 目錄，這篇沒有打開，不要把預訓練的學習率套到 DPO 或 GRPO。
再核對數字各自屬於哪個欄位。768 與 8 層同時出現在 Config 預設與 argparse 預設。340 只屬於 max_seq_len。32768 只屬於 max_position_embeddings。2048 只屬於 YaRN 的 original_max_position_embeddings，而且要 inference_rope_scaling 為真才寫進 rope_scaling。詞表 6400、head 8、kv head 4、silu、rope theta 1e6 是 Config。epochs 2、batch 32、學習率 5e-4、累積 8、dtype 字串 bfloat16、use_moe 0、資料路徑與 from_weight none 是訓練腳本。swanlab 只在 use_wandb 且是主進程時被當成 wandb 匯入。沒有 jsonl 就不要把執行失敗解讀成模型程式錯誤。README 的 64M、兩小時、三塊錢與 3090 是作者敘述，不是這次 clone 跑出來的日誌。Apache 2.0 是根 LICENSE 的標題。
這篇沒有啟動訓練，所以時間與費用只保留作者在說明裡的說法，不換成我的測量。程式裡真正能對上的是預設數字各自寫在哪。結構預設與訓練截斷不要混成同一句話。位置上限、外推開關、訓練長度是三個開關，只有外推開關打開時才會寫入那組縮放設定。資料檔不在樹裡，所以第一次執行失敗是缺檔，不是網路或顯示卡驅動。從頭訓練與載入作者權重是兩條命令，前者看訓練腳本的權重參數，後者看評估腳本的載入參數。記錄實驗用的套件名稱在程式裡被換成另一個函式庫再取同名，打開記錄開關時要知道帳號是哪一家。其他對齊與偏好階段的腳本都在同一目錄，學習率不要互相借用。處理器沒有顯示卡時仍可選中央處理器，只是混合精度的路徑會改成不做。

## 參考來源

- https://github.com/jingyaogong/minimind
- 本機 clone 的 README.md、LICENSE、model/model_minimind.py、trainer/train_pretrain.py
', 'https://github.com/jingyaogong/minimind', timestamptz '2026-12-15 10:10:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：CLI-Anything 把圖形軟體收成有狀態命令列', 'CLI-Anything 的根授權是 Apache 2.0，cli-hub 的 setup.py 卻標 MIT。HARNESS.md 要求代理先找後端，再做成 REPL 加子命令。', 'README 標題是 CLI-Anything: Making ALL Software Agent-Native。正文寫今天的軟體服務人類，明天的使用者會是代理，這份專案要補上代理與既有軟體之間的缺口。快速開始寫 `pip install cli-anything-hub`，然後 `cli-hub install <name>`。徽章寫 Python 大於等於 3.10、Click 大於等於 8.0。根目錄 LICENSE 是 Apache License 2.0。同一份 clone 的 `cli-hub/setup.py` classifiers 卻寫 `License :: OSI Approved :: MIT License`。兩份都在樹裡，我沒有再找第三份聲明來裁定。引用授權時要同時看根 LICENSE 與你要裝的那個 setup.py。

## Hub 與 harness 是兩層

`cli-hub/setup.py` 的套件說明是 CLI-Anything harness 的套件管理員。`python_requires` 是 `>=3.10`，`install_requires` 是 `click>=8.0` 與 `requests>=2.28`，console script 是 `cli-hub=cli_hub.cli:main`。建置時會把倉庫根的 `cli-hub-matrix` 複製進套件裡的 `_matrix_data`，讓沒有原始碼樹的 wheel 仍帶得走 matrix 內容。註解寫 editable 安裝會先找 checkout，不一定用這份複本。

各軟體的 harness 是頂層目錄下的 `agent-harness`。我沒有逐一打開 GIMP、Blender 那些套件。流程說明在 `cli-anything-plugin/HARNESS.md`。目的寫給 Claude Code、Codex 這類代理一套 SOP，把為人類設計的 GUI 做成不需要螢幕與滑鼠的有狀態 CLI。Phase 1 要找後端引擎、把 GUI 動作對到 API、辨認資料模型、找現成 CLI、列出 undo。Phase 2 建議同時做有狀態 REPL 與一次性子命令。命令分組包含專案、核心操作、匯入匯出、設定、工作階段狀態。狀態要回答命令之間什麼必須留著，例如開啟的專案與選取。

## 怎麼跑，以及文件寫明的硬條件

Hub 的命令來自 README：`pip install cli-anything-hub`、`cli-hub install <name>`。針對單一 harness，HARNESS 與 README 的方向是進該軟體的 `agent-harness` 做可編輯安裝，再呼叫 `cli-anything-<name>`。我沒有執行安裝。README 寫有些 CLI 包的是真正的桌面或後端軟體，GIMP、Blender 這類要另外安裝上游程式。HARNESS 的後段我沒有讀完；代理若只讀前兩階段，還看不到測試與驗收的全部條文。

## 適合拿來做什麼

適合要讓代理操作已有圖形軟體，而且願意為每個軟體維護一支有狀態 CLI 的人。不適合把它當成模型訓練庫。我在這次閱讀的 Python 範圍沒有看到 `nn.Module`。授權不一致要先解決再散布：根檔是 Apache 2.0 的標題，cli-hub 的 classifier 寫 MIT。徽章上的測試數量我沒有重跑，不把它當成這次 clone 的測試結果。

## 先分清你要裝的是 hub 還是某一支 CLI

cli-hub 的 setup.py 做兩件事：宣告依賴與入口，以及在建置時把 matrix 內容塞進套件。shutil.rmtree 與 copytree 只發生在那個建置步驟，而且來源目錄不存在就直接 return。這不是執行時去刪使用者的專案。入口點固定是 cli-hub 這個命令，對到 cli_hub.cli:main。我沒有讀 cli.py，所以不知道 list、search、install 的實作細節，只知道 README 要你用 install。

HARNESS.md 的 Phase 1 是給寫新 harness 的代理，不是給已經安裝好的使用者。它假設 GUI 有可分離的後端，並要你把按鈕對到函式、找出檔案格式、優先沿用軟體自帶的命令列。Phase 2 才決定 REPL 與子命令並存。若目標軟體沒有可呼叫的後端，這份 SOP 的第一步就會停住。README 已寫真實軟體是硬條件。

授權衝突要寫進使用說明。根目錄 Apache 2.0 的標題適用於你看到的 LICENSE 檔。cli-hub 的 PyPI classifier 寫 MIT，可能讓安裝者以為整個倉庫都是 MIT。散布修改版之前，至少把這兩處原文並列，不要只摘徽章。徽章上的 Apache 2.0 與 setup.py 的 MIT 同時存在於這次 clone。

我沒有統計頂層有多少個 agent-harness，也不引用測試通過數。要選一個軟體，進該目錄讀它自己的 setup.py 與 CLI 檔，再決定要不要 pip install -e。那一步超出這篇已讀的範圍。

## 安裝 hub 與寫新 harness 是兩種工作

使用者路徑很短：pip install cli-anything-hub，然後 cli-hub install 某個名字。setup.py 把命令對到 cli_hub.cli:main，依賴只有 click 與 requests，Python 至少 3.10。建置時若倉庫裡有 cli-hub-matrix，會複製進套件的 _matrix_data，讓沒有原始碼樹的安裝仍帶得走內容。來源目錄不存在就跳過，不會報錯中斷。這段複製用了 shutil，只發生在打包，不是你執行 cli-hub 時去改專案。

寫新介面的人讀 HARNESS.md。第一階段要找出 GUI 背後的函式、檔案格式與現成命令列。第二階段建議 REPL 與子命令都做，狀態要能在命令之間留著。沒有可呼叫的後端，流程在第一步就停。README 寫 GIMP、Blender 這類必須另裝上游軟體。測試不該在缺後端時默默跳過，這句若在文件後段，以你打開的段落為準；我讀到的是真實軟體是硬條件。

授權要並列兩份原文。根 LICENSE 是 Apache 2.0 的標題。cli-hub 的 classifier 寫 MIT。徽章也可能寫 Apache。散布前不要只選其中一個當整個倉庫的授權。我沒有執行 cli-hub list，也不知道 registry 裡有多少筆。要評估某個軟體，進它的 agent-harness 讀自己的 setup.py 與 CLI，那超出這篇已讀檔案。
再核對兩份授權與兩種使用者。根 LICENSE 開頭是 Apache License Version 2.0, January 2004。cli-hub/setup.py 的 classifier 寫 MIT License，python_requires 是大於等於 3.10，依賴是 click 大於等於 8.0 與 requests 大於等於 2.28，入口是 cli-hub。徽章若寫 Apache，與 classifier 同時存在。散布修改版時把兩份原文一起給法務，不要讓安裝者只看到其中一個。HARNESS.md 的讀者是要生成新 CLI 的代理，不是已經打 cli-hub install 的人。Phase 1 找後端與檔案格式，Phase 2 才定 REPL。沒有上游程式就不要期待測試通過。我沒有數 harness 目錄，也不引用測試徽章上的數字。
這篇沒有執行安裝命令，也沒有點開每一個軟體的套件。能確定的是套件管理員的入口、依賴與語言版本，以及說明書要求先找到真正的後端再設計命令。圖形介面若不能被程式呼叫，這套流程沒有東西可包。測試被要求在缺後端時失敗而不是跳過，所以準備環境時要把上游軟體裝上，而不是只裝這個倉庫。授權必須兩份一起看，根檔與安裝描述的分類字串不一致，徽章也不能單獨當結論。建置時的複製只在打包階段發生，而且來源目錄不在就直接返回，不會在你執行命令時刪除工作目錄。要評估某一個軟體，下一步是讀那個軟體自己的安裝描述與命令檔，不要用這篇的通用階段代替它的旗標。

## 參考來源

- https://github.com/HKUDS/CLI-Anything
- 本機 clone 的 README.md、LICENSE、cli-hub/setup.py、cli-anything-plugin/HARNESS.md
', 'https://github.com/HKUDS/CLI-Anything', timestamptz '2026-12-15 10:15:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：stitch-skills 把 UI 提示詞交給 Stitch MCP', 'stitch-skills 給 Stitch 用。要先接 stitch.googleapis.com 的 MCP。enhance-prompt 只允許 Read 與 Write。', 'README 標題是 Stitch Design Skills。它說這是一組給 Google Stitch 的 agent skills 與 plugins，遵循 Agent Skills 開放標準，相容的編碼代理包含 Antigravity、Claude Code、Codex、Cursor、GitHub Copilot 與 OpenCode。前提只有一句：這些技能需要 Stitch MCP，位址是 `https://stitch.googleapis.com/mcp`。接著要你到 stitch.withgoogle.com 的 Settings、API Keys 建鑰匙，或改走 OAuth / Google Cloud。鑰匙放使用者設定或環境變數，禁止 commit。根目錄 LICENSE 是 Apache License 2.0。

## 技能不是程式服務，是給代理讀的任務說明

頂層有 `plugins/stitch-design`、`plugins/stitch-build`、`plugins/stitch-utilities`，以及 `.agents/plugins/marketplace.json`。我深入讀的是 utilities 裡的 `enhance-prompt`。`SKILL.md` 的 frontmatter：`name` 是 enhance-prompt，description 寫把模糊的 UI 想法改成適合 Stitch 的提示詞，補上具體程度、UI 關鍵字、設計系統上下文與結構。`allowed-tools` 只有 Read 與 Write。正文第一句是 "You are a Stitch Prompt Engineer." 它要求先看官方的 Stitch Effective Prompting Guide，並寫那份指南可能取代技能裡的模式。啟用時機包含：送去 Stitch 之前把提示詞磨亮、結果不好時重寫、給簡單想法加上設計系統、把模糊概念收成可執行的提示。

管線的第一步是評估缺什麼：平台、頁面類型、結構、視覺風格、顏色、元件。後面的步驟我沒有全部抄完。重點是這份技能不自己呼叫模型 API，它規定代理怎麼改寫文字，真正把畫面生出來的是已經接上的 Stitch MCP。沒有 MCP，技能只是一份 Markdown。

## 怎麼接到不同代理

README 依代理給設定。Antigravity 寫在 `~/.gemini/config/mcp_config.json`，`serverUrl` 就是上面的 MCP，header 是 `X-Goog-Api-Key`。Claude Code 的命令是：

```bash
claude mcp add --transport http stitch https://stitch.googleapis.com/mcp \
  --header "X-Goog-Api-Key: YOUR_STITCH_API_KEY" \
  --scope user
```

Cursor 與其他代理的 JSON 在同一頁的折疊區，我沒有逐份核對欄位名。安裝技能的其中一條是 `npx skills add google-labs-code/stitch-skills --skill ''*''`。README 後段若寫了 OpenCode 對 skill 名稱的限制，以你打開的那一節為準；我這次讀的是前提、Antigravity 與 Claude Code 的接法，加上 enhance-prompt 的開頭。

## 適合誰

適合已經能用 Stitch、想把「做一個登入頁」這類句子改成帶平台與元件的提示詞的人。不適合拿來離線生 UI。Apache 2.0 是根 LICENSE 的標題，不是 Stitch 雲端服務的條款。API 金鑰不要進倉庫。enhance-prompt 不能執行 Bash，它的工具清單只有讀寫檔。若你需要從程式碼抽出 HTML 再上傳，那是別的 skill 名稱，這次沒有打開那些 SKILL.md。

## 把 MCP 接上之後，技能才有地方送提示詞

讀碼時把 README 的前提和 SKILL.md 的管線分成兩段。前提解決「代理能不能碰到 Stitch」。Antigravity 的 JSON 用 serverUrl 與 X-Goog-Api-Key。Claude Code 用 claude mcp add，傳輸是 http，scope 是 user。兩種都指向同一個主機路徑 /mcp。鑰匙字串在範例裡是占位，不是一把可用的金鑰。

enhance-prompt 解決「送出去之前的句子長什麼樣」。它不允許 Bash，也不能自己開瀏覽器。allowed-tools 只有讀寫，所以它能改你工作區裡的提示詞檔，不能代替 MCP 呼叫。正文要求先看官方 prompting 指南，並承認指南可能比技能更新。這是技能作者留下的失效條件：步驟不是永久規格。

第一步只做盤點：平台、頁面類型、結構、視覺、顏色、元件。缺哪一項就補哪一項，而不是直接生成畫面。後面若還有把顏色寫成名稱加色碼、或預設只回傳文字、使用者要求才寫檔，那些句子在我沒讀完的後段。使用時請把 SKILL.md 讀完，不要只靠這篇的第一步。

三個 plugin 目錄代表設計、建置與工具是分開裝的。我只深讀 utilities 的一個技能。design 裡的 code-to-design 若存在，不在這篇的檔案清單。Apache 2.0 允許你改技能文字。Stitch 服務是否對未公開的金鑰收費，不在 LICENSE 裡。

## 從空工作區到第一則可用提示詞

先處理 MCP，再處理技能文字。沒有 https://stitch.googleapis.com/mcp，enhance-prompt 只會改你本地的句子，沒有地方生出畫面。Antigravity 把 serverUrl 與 X-Goog-Api-Key 寫進 mcp 設定。Claude Code 用 claude mcp add，傳輸 http，scope user，header 同樣是那把鑰匙。範例裡的 YOUR_STITCH_API_KEY 是占位。鑰匙放使用者設定或環境變數，README 禁止 commit。

技能本身的 name 是 enhance-prompt。description 說明它把模糊 UI 想法收成適合 Stitch 的提示。allowed-tools 只有 Read 與 Write，所以它不能跑指令、不能自己開瀏覽器。正文稱自己是 Stitch Prompt Engineer，並要求先看官方 prompting 指南，因為指南可能比技能新。使用時機是送出之前、結果不好時、要加設計系統時。第一步只盤點平台、頁面類型、結構、視覺、顏色與元件。缺什麼補什麼。後續如何寫色碼、何時才落檔，在我沒讀完的後段，使用前把 SKILL.md 讀完。

三個 plugin 目錄把設計、建置與工具分開。這篇只深讀 utilities 的一個技能。Apache 2.0 允許改 Markdown。Stitch 雲端是否計費不在 LICENSE。npx skills add 若你要用，命令在 README，安裝範圍用 --skill 控制，不要假設星號會自動配置 MCP。
再核對技能不能取代 MCP。enhance-prompt 的 frontmatter 只允許 Read 與 Write。它改提示詞，不呼叫 stitch.googleapis.com。那個網址與 X-Goog-Api-Key 在 README 的前提。Claude Code 的命令包含 --transport http、--scope user 與 header。Antigravity 用 serverUrl。鑰匙是占位字串 YOUR_STITCH_API_KEY。技能正文要求先看官方 prompting 指南，並寫指南可能取代技能裡的模式，所以步驟不是永久規格。第一步只盤點平台、頁面類型、結構、視覺、顏色、元件。三個 plugin 目錄這次只深讀 utilities 的一個技能。根 LICENSE 是 Apache 2.0。雲端計費不在授權檔。
這篇沒有申請金鑰，也沒有呼叫遠端服務。技能檔能做的只是規定代理怎麼改寫句子，以及允許它讀寫檔案。真正把畫面做出來的是說明書要求先接上的遠端服務。兩種代理的設定方式不同，一個寫設定檔的網址與標頭，一個用命令列加入遠端並限定在使用者範圍。占位字串不是可用的鑰匙，也不該提交。技能作者自己寫官方指南可能比技能更新，所以這份步驟要定期對照指南，而不是背下來。第一步只做缺項盤點，後面的寫法在沒讀完的段落，使用前請讀完該檔。三個外掛目錄只深讀了工具類的一個，設計與建置的技能名稱不要憑空補上。根授權允許你改說明文字，不包含雲端服務的計費與配額。

## 參考來源

- https://github.com/google-labs-code/stitch-skills
- 本機 clone 的 README.md、LICENSE、plugins/stitch-utilities/skills/enhance-prompt/SKILL.md
', 'https://github.com/google-labs-code/stitch-skills', timestamptz '2026-12-15 10:20:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：cursor/plugins 的市集目錄與 create-plugin', 'cursor/plugins 沒有根目錄 LICENSE。外掛在倉庫根目錄，create-plugin 的 manifest 寫 MIT。', 'README 第一句寫這是給常見開發工具、框架與 SaaS 的官方 Cursor plugins。每個外掛是倉庫根目錄下的獨立資料夾，自己帶 `.cursor-plugin/plugin.json`。它也說這是一個多外掛的市集倉庫。這次 clone 的根目錄沒有 LICENSE。我打開的 `create-plugin/.cursor-plugin/plugin.json` 裡 `license` 是 MIT，`version` 是 1.0.0，description 寫它負責建立與檢查新的 agent 外掛，包含目錄、manifest，以及送市集前的品質檢查。author email 是 plugins@cursor.com。

## README 的表就是目錄

表的前幾列我有讀到：teaching、continual-learning、cursor-team-kit、thermos、create-plugin、ralph-loop、agent-compatibility、cli-for-agent、pr-review-canvas、docs-canvas、cursor-sdk、origin-apps、orchestrate、pstack、dyl-stack、advisor、grok-voice，以及 third_party 下的 gmail、google-drive、playwright、github 等。第一方外掛的路徑是根目錄同名資料夾，第三方的路徑寫成 `third_party/<name>/`。代理要發現外掛，先讀市集的 marketplace.json（README 說每個外掛有自己的 manifest），再進該目錄的 `.cursor-plugin/plugin.json`。create-plugin 這份 manifest 沒有在我讀的前 20 行列出 skills 路徑；若後面有 `skills` 欄，以完整 JSON 為準。

技能本體仍是 `skills/<name>/SKILL.md`。規則是 `rules/*.mdc`，代理定義是 `agents/*.md`。這是 README 與 plugin 慣例對得上的結構。我沒有打開 thermos 或 pstack 的技能正文，不描述它們的流程。

## 怎麼開始做一個外掛

README 對 create-plugin 的安裝寫的是 `/add-plugin create-plugin`。之後用它的技能去建目錄與 manifest。必填的是 name；這份 JSON 還帶了 displayName、version、description、author、homepage、repository、license、keywords、category。category 的值是 developer-tools。第三方外掛若走自動合併，限制寫在倉庫的 workflow，我這次沒有打開那個 yml，不列允許檔案清單。自己做外掛時，先複制 create-plugin 的 manifest 形狀，再加一個只有 name 與 description 的 SKILL.md，比一次抄整個市集安全。

## 適合拿來做什麼

適合要看 Cursor 官方外掛怎麼擺目錄，或要做一個能被 `/add-plugin` 找到的本地外掛的人。不適合把它當成應用程式框架。沒有根 LICENSE 時，每個子目錄的授權要分開看。create-plugin 寫 MIT，不代表 third_party 裡每一個也是 MIT。表上的 playwright、github 是這個市集裡的外掛目錄，不是 microsoft/playwright-mcp 或 github/github-mcp-server 那兩個獨立倉庫的原始碼。

## 用表上的路徑找 manifest，不要假設有一層 plugins 目錄

README 把每個外掛的 name 與資料夾對在一起。teaching 在 teaching/，gmail 在 third_party/gmail/。clone 的實際樹與這張表一致：第一方在根上，第三方在 third_party。若文件草圖寫了額外的 plugins 父目錄，以這次 checkout 與表上的連結為準。

create-plugin 的 manifest 是一份完整範例：名稱、顯示名、版本、描述、作者、首頁、倉庫、授權、關鍵字、分類、圖示。描述強調目錄建立、manifest 產生、送審前檢查。這是給作者的後設外掛，不是一個會幫你寫產品功能的代理。安裝命令 README 寫 /add-plugin create-plugin。裝好之後才有技能去長出新目錄。我沒有讀 SKILL.md，所以不列出它會建立哪些子路徑。

品質檢查若寫在 rules 或 review 技能裡，同樣不在這篇已讀範圍。可以確定的限制是：沒有倉庫級 LICENSE；MIT 只出現在我打開的那份 plugin.json。第三方自動合併的條件在 GitHub workflow，沒讀就不能說哪些檔案允許進 PR。

讀這個倉庫的實用順序是：README 表格選一個名字，打開該目錄的 .cursor-plugin/plugin.json，再打開它指向的 skills 或 mcp.json。SaaS 類外掛多半是 MCP 位址，不是一大包 TypeScript。第一方的 create-plugin、cursor-sdk、pstack 則可能含技能與規則。兩者不要用同一種方式評量程式量。

## 選一個外掛時實際要打開的檔

README 表格是索引。teaching、create-plugin、cursor-sdk、pstack 這類在倉庫根的同名目錄。gmail、playwright、github 在 third_party 底下。不要先找一個叫做 plugins 的父資料夾。checkout 與表上的相對連結一致。

create-plugin 的 manifest 給了一份作者該模仿的形狀：name、displayName、version 1.0.0、description、author、email、homepage、repository、license MIT、keywords、category developer-tools。描述寫它負責脚手架、manifest 與送審前檢查。安裝是對話裡的 /add-plugin create-plugin，不是 npm install。裝好之後的技能會怎麼建子目錄，要再打開 skills 裡的 SKILL.md，這篇沒有讀那份檔，所以不列它會產生的檔名。

沒有倉庫根的 LICENSE。MIT 只對我打開的這份 plugin.json 成立。third_party 裡每一個都要自己看授權。自動合併 PR 的檔案白名單在 workflow，沒讀就不能當發布規則。實用讀法是：表格選名字，打開 .cursor-plugin/plugin.json，再看它指向的 skills、rules 或 mcp.json。SaaS 外掛多半是遠端 MCP，第一方技能包才有一大段 Markdown。兩者不要用同一種方式估工作量。這個市集裡的 playwright 項目也不是另一個獨立的 Playwright MCP 倉庫。
再核對目錄與授權的範圍。表格上的第一方名稱對應倉庫根的資料夾，第三方對應 third_party。create-plugin 的 plugin.json 有 version 1.0.0、license MIT、category developer-tools、email plugins@cursor.com。安裝命令是 /add-plugin create-plugin。沒有根 LICENSE，所以不能說整個市集都是 MIT。我沒有讀 scaffold 技能會建立哪些檔。workflow 的自動合併條件也沒讀。讀一個外掛的順序是表格、manifest、然後它自己的 skills 或 mcp.json。市集裡名為 playwright 或 github 的項目是這個倉庫的目錄，不是另外兩個已寫過的 MCP 伺服器原始碼。
這篇沒有在編輯器裡執行安裝指令。目錄事實來自說明書的表格與這次取出的樹：第一方在根上，第三方在子目錄，沒有額外的父資料夾需要先找。作者用的那份清單檔有版本、分類、信箱與授權欄，安裝方式是對話命令而不是套件管理員。因為倉庫根沒有授權檔，不能把這一欄推廣到每一個第三方目錄。自動合併的條件在工作流程檔，沒讀就不當作你現在可以靠它進主分支。實務上先選定表格裡的一個名字，打開它的清單檔，再決定要讀技能、規則還是遠端設定。遠端服務類的外掛通常沒有大段程式，技能類才有長篇說明。同名的瀏覽器或程式庫項目是這個市集裡的條目，不是先前另寫的那兩個伺服器倉庫。
補一條只屬於這個倉庫的讀法。表格是給人掃的索引，清單檔才是代理會讀的結構。作者用的範例把名稱、顯示名、版本、說明、作者、信箱、首頁、倉庫、授權、關鍵字與分類放在同一份檔案，足夠讓你模仿出一個最小外掛，但還不夠讓你知道技能正文怎麼寫，因為技能檔沒打開。所以這篇的結論停在目錄與清單，不停在工作流程。若你的目標是送進市集，下一步打開審查技能與工作流程，而不是把這篇的安裝對話命令當成已經通過審查。第三方目錄與第一方目錄要分開估授權，這是根目錄缺少授權檔之後唯一穩妥的做法。

## 參考來源

- https://github.com/cursor/plugins
- 本機 clone 的 README.md、create-plugin/.cursor-plugin/plugin.json
', 'https://github.com/cursor/plugins', timestamptz '2026-12-15 10:25:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：OpenCode 的 CLI、本機伺服器與沒有沙箱', 'OpenCode 2.5.1 用 bun 開發。dev 腳本進 packages/cli。伺服器沒有密碼會失敗，預設綁 127.0.0.1。SECURITY.md 寫權限系統不是沙箱。', '根 `package.json` 的 name 是 opencode，version 是 2.5.1，description 是 AI-powered development tool，`packageManager` 是 `bun@1.4.4`。LICENSE 開頭是 MIT License，Copyright (c) 2025 opencode。README 的標語是 The open source AI coding agent。`dev` 腳本是 `bun run --cwd packages/cli src/index.ts`。`dev:desktop` 是進 `packages/desktop` 執行 `cargo run -p opencode-desktop`。根目錄的 `test` 不在我讀的前 30 行；貢獻文件若寫不要從倉庫根跑測試，以那份文件為準，我這次讀的是 package.json 的開發腳本與 SECURITY.md。

## 程式分成 CLI、伺服器與核心

淺層目錄看得到 `packages/cli`、`packages/core`、`packages/server`、`packages/tui`、`packages/desktop`，以及 `sdks/vscode`。從原始碼跑起來的路徑是 CLI 的 `src/index.ts`。已發布的執行檔另有 bin 包裝，我沒有打開 `packages/cli/bin`。伺服器啟動我讀了 `packages/server/src/process.ts`：沒有 password 就 `Effect.fail`，錯誤文字是 `Missing server password`。hostname 預設 `options.hostname ?? "127.0.0.1"`。所以這不是一個預設對全網開放的服務。密碼從哪裡來，要看呼叫 `start` 的那一層；process.ts 只要求呼叫端傳進來。

SECURITY.md 把威脅模型寫得很直接。OpenCode 是跑在你機器上的編碼助理，工具包含 shell、檔案與網路。標題是 No Sandbox：它沒有把代理放進沙箱。權限系統是 UX，在執行命令或寫檔前請你確認，不是安全隔離。需要隔離就放進 Docker 或 VM。Server mode 要自己打開。設了 `OPENCODE_SERVER_PASSWORD` 才要求 HTTP Basic Auth；沒設時伺服器不驗證並給警告。你自己打開的伺服器存取、沙箱逃逸、模型供應商怎麼處理資料、你設定的 MCP、惡意設定檔，都列在範圍外。它不接受 AI 產生的安全報告。

## 適合拿來做什麼

適合要讀一個開源編碼代理怎麼把 CLI、TUI 與本機 HTTP 拆開的人。開發命令是倉庫根的 `bun install` 之後 `bun dev`，腳本定義在 package.json。桌面版是另一條 Cargo 路徑，標在 README 的下載頁，我沒有讀桌面 crate 的原始碼。不適合把權限提示當成隔離邊界。版本 2.5.1 是這次 clone 的 package.json，不是 npm 上即時的版本。`packages/core` 的 session 迴圈我沒有打開，不描述回合狀態機的名稱。

## 本地開發與安全邊界要一起看

package.json 的 dev 不會先編桌面。它用 bun 直接跑 CLI 的 TypeScript 入口。桌面是 dev:desktop，進 packages/desktop 用 Cargo 跑 opencode-desktop。網站是 dev:site，在 services/site。三條命令服務三種介面，不要在 CLI 起不來時去改 Rust。lint 腳本很長，包含 oxlint 與 ast-grep，那是貢獻者檢查，不是使用者啟動。

伺服器行程的失敗條件很窄：password 空就失敗，hostname 預設本機迴路。SECURITY.md 又說沒設 OPENCODE_SERVER_PASSWORD 時伺服器不驗證並警告。兩段要一起讀。process.ts 是函式被呼叫時的檢查；環境變數是否總是被傳進 options.password，要看呼叫端。我沒有讀那個呼叫端，所以不能說每一種啟動方式都會在缺密碼時失敗。能說的是：我讀到的 start 路徑拒絕空密碼，而安全文件把未驗證的伺服器當成使用者的責任。

沒有沙箱這句改變你怎麼跑它。權限提示只讓你看見 shell 與寫檔。若代理被指示做破壞性命令，隔離要靠容器，不是靠這個倉庫的權限模組。安全報告若由模型產生，文件寫會直接拒絕。這不影響你讀 session 或工具實作。

版本 2.5.1 與 bun 1.4.4 是這份 package.json。README 的 curl 安裝與 npm 全域安裝在我沒有逐行核對的後段。從原始碼走 bun dev，從發布物走 README 的安裝節，兩條不要混成同一份指令。

## 三條啟動路徑與一條安全邊界

package.json 把開發拆開。bun dev 進 packages/cli 跑 src/index.ts，這是終端。dev:desktop 進 packages/desktop 用 Cargo 跑 opencode-desktop。dev:site 在 services/site。修 CLI 時不要先建桌面。版本是 2.5.1，套件管理員寫 bun 1.4.4。LICENSE 是 MIT，著作權行是 2025 opencode。README 的標語是開源 AI coding agent。

伺服器在 packages/server/src/process.ts。沒有 password 就失敗，訊息是 Missing server password。hostname 預設 127.0.0.1。SECURITY.md 說權限系統不是沙箱，只是在執行命令與寫檔前讓你知道。要隔離就用 Docker 或 VM。Server mode 要自己開。文件又說沒設 OPENCODE_SERVER_PASSWORD 時伺服器不驗證並警告。這和 process.ts 的失敗條件要一起看：我讀到的 start 拒絕空密碼，但是否每個入口都把環境變數傳進 options.password，呼叫端我沒讀。不能說所有啟動方式都會在缺密碼時失敗。

AI 產生的安全報告會被拒絕。這不影響你讀程式。發布物的 curl 或 npm 安裝在 README 後段，我沒有逐行核對。從原始碼用 bun dev，從發布物用 README 的安裝節。核心的回合狀態機不在這篇已讀檔案裡。
再核對我實際打開的行。package.json 的 version 是 2.5.1，packageManager 是 bun@1.4.4，dev 腳本是 bun run --cwd packages/cli src/index.ts，dev:desktop 是 cargo run -p opencode-desktop。LICENSE 著作權是 2025 opencode，MIT。process.ts 在 password 為空時 Effect.fail，錯誤字串是 Missing server password，hostname 預設 127.0.0.1。SECURITY.md 寫沒有沙箱，權限只是確認用的 UX，隔離要靠 Docker 或 VM，並且不接受 AI 產生的安全報告。文件同時寫沒設 OPENCODE_SERVER_PASSWORD 時伺服器不驗證並警告。呼叫端是否總是傳入密碼，我沒讀，所以兩段都保留，不合成一句「一定會拒絕」。核心回合迴圈不在已讀檔案。
這篇沒有執行開發命令，也沒有把伺服器聽起來。套件檔把終端、桌面與網站分成三條腳本，修哪一種介面就走哪一條，避免為了看命令列去編譯桌面。版本與套件管理員寫在同一份描述裡。伺服器那段程式在缺少密碼時直接失敗，並把主機預設成只聽本機迴路。安全說明則說權限提示不是隔離，並描述沒設環境變數時的未驗證行為。兩段都保留，是因為我沒有讀到把環境變數傳進那個函式的呼叫端，不能斷言每種啟動都會失敗或都會警告。需要隔離時用容器或虛擬機，這是說明書的建議。模型寫的安全報告會被拒絕，不影響閱讀程式。發布物的安裝腳本沒有逐行核對，從原始碼與從安裝包是兩條路。
補一條安全閱讀順序。先看套件腳本知道開發時啟動哪一個介面，再看伺服器行程對空密碼與主機的處理，最後看安全說明把什麼排除在漏洞範圍外。三份檔案對「沒有密碼」的描述不完全是同一句，所以文章保留差異，而不是選一句好看的。桌面與網站的腳本存在，不代表這篇讀過它們的原始碼。權限提示的用途被寫成讓人知道即將發生的動作，不是把程序關進隔離環境。若你的威脅模型需要隔離，說明書直接建議容器或虛擬機。模型代寫的安全報告會被拒，這只影響你怎麼回報問題，不影響你怎麼讀程式。

## 參考來源

- https://github.com/anomalyco/opencode
- 本機 clone 的 README.md、LICENSE、package.json、packages/server/src/process.ts、SECURITY.md
', 'https://github.com/anomalyco/opencode', timestamptz '2026-12-15 10:30:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：browser-use 1.0.12 的代理迴圈與瀏覽器預設', 'browser-use 1.0.12 用 Pydantic AI 跑瀏覽器代理。run 預設 100 步，預設瀏覽器註解寫的是雲端。', '`pyproject.toml` 的 version 是 1.0.12，description 寫它是給 AI 代理的瀏覽器基礎設施：開源瀏覽器代理，走原始 CDP，雲端或本機 Chrome。license 是 MIT，`requires-python` 是 `>=3.11,<4.0`。依賴包含 `browser-harness==0.1.16`、`pydantic==2.14.3`、`pydantic-ai-slim[openai,anthropic,google]==2.66.0`，以及 mcp。LICENSE 開頭是 MIT License，Copyright (c) 2024 Gregor Zunic。README 的圖說是 The AI browser agent。套件腳本與安裝命令在 README 後段，我讀到的前段主要是定位與連結，具體的 `uv tool install` 以你打開的安裝節為準。檔案裡看得到版本要釘 1.0.12 這種寫法時，不要改成無上限的版本範圍。

## 代理是一層，瀏覽器是另一層

`browser_use/agent/service.py` 檔頭寫：`Agent(task, llm, browser).run()` 得到 `result.final_result()`，並稱這是 browser-use 0.x API，跑在 Pydantic AI 的 REPL 引擎上。我讀到的註解寫預設 `llm` 是 `ChatBrowserUse(''bu-4.0'')`，預設 `browser` 是 `Browser()`，也就是 Browser Use Cloud 的瀏覽器；`Browser(''chromium'')` 才是本機。`async def run` 的簽名是 `max_steps: int = 100`、`timeout: float = 1700`。迴圈本體在 `browser_use/agent/loop.py`，service 從那裡匯入 `build_agent` 與 `run`。這次我沒有讀完 loop.py，不描述 REPL 裡每一個工具名。

雲端與本機的差別要看呼叫端傳進的 Browser。預設不傳，就走雲端，因此沒有 API 金鑰時會在啟動前失敗或要求登入。README 若寫 `BROWSER_USE_API_KEY`，那是環境變數名稱；金鑰怎麼發放不在這份原始碼的授權裡。sensitive data 與網域限制是否構成沙箱，要讀 browser 模組的註解，我沒有把那一檔讀完，不把「有 allowed_domains 就等於隔離」寫成事實。

## 怎麼跑起來

函式庫路徑是安裝後 `from browser_use import Agent`。套件入口在 `browser_use/cli.py` 的 `main`，`python -m browser_use` 會進同一個 main。開發依賴用 uv：`uv sync --all-extras` 這類命令若寫在 AGENTS.md，以那份檔案為準；我確認的是 pyproject 的版本與 service.py 的 run 簽名。測試不該打付費 API，這是貢獻說明的方向，我沒有跑 pytest。

## 適合拿來做什麼

適合要在真實瀏覽器裡讓模型完成任務，並接受預設走雲端瀏覽器的人。本機 Chrome 要明確傳 `Browser(''chromium'')` 或檔案註解裡的另一種接法。不適合把它當成不需金鑰、不需瀏覽器的純文字代理。Python 至少 3.11。MIT 涵蓋這份程式，不涵蓋雲端瀏覽器的計費。`max_steps` 預設 100，長任務要自己改，否則會在這個上限停。

## 預設值決定你會不會打到雲端

service.py 的模組說明把公開用法收成三步：建構 Agent、await run、讀 final_result。檔頭仍把這套叫 0.x API，即使 pyproject 版本已是 1.0.12。讀碼時以函式簽名為準，不要只看版號位數。run 的 max_steps 100 與 timeout 1700 是預設引數，呼叫時可以覆寫。沒覆寫就會在這兩個上限裡停。

預設模型與瀏覽器寫在類別附近的註解，不是我在 __init__ 每一行裡逐步執行過。註解寫 ChatBrowserUse 的模型名是 bu-4.0，Browser() 代表雲端。本機要改傳 Browser(''chromium'')。依賴裡的 browser-harness 被釘在 0.1.16，pydantic-ai-slim 釘在 2.66.0 並帶 openai、anthropic、google。代理迴圈因此坐在 Pydantic AI 上，CDP 與瀏覽器程序坐在 browser-harness 上。這份導讀沒有打開 loop.py 的工具清單，也沒有打開 Browser 類別的連線程式。

金鑰與登入流程會影響預設路徑。沒有金鑰時雲端瀏覽器不該被假設成可匿名使用。本機 chromium 仍可能打開除錯埠，那是 browser 模組的責任，不在我讀完的 service 註解裡。測試說明若要求用假模型、不要建立雲端瀏覽器，貢獻時遵守那份 AGENTS.md；我沒有把它全文讀完。

適合的讀碼順序是 pyproject 的依賴、service.py 的 run 簽名、再決定要不要讀 loop.py。只想看一個最小呼叫，就停在 Agent(...).run()。要改步數、逾時或瀏覽器種類，再往下讀建構函式。

## 預設會打到雲端，本機要改參數

pyproject 把版本釘在 1.0.12，Python 從 3.11 到 4.0 之前，授權 MIT，著作權 2024 Gregor Zunic。依賴釘死 browser-harness 0.1.16 與 pydantic-ai-slim 2.66.0，並帶上 openai、anthropic、google。代理迴圈坐在 Pydantic AI，瀏覽器坐在 harness。

service.py 的用法是 Agent、run、final_result。檔頭仍稱 0.x API。run 預設最多 100 步、逾時 1700。註解寫預設模型是 ChatBrowserUse，名稱 bu-4.0，預設 Browser() 是雲端。本機新瀏覽器要傳 Browser(''chromium'')。沒改參數就會走雲端，因此金鑰與登入屬於預設路徑，不是可選附加。我沒有讀完登入程式，不描述它開瀏覽器還是印連結。

loop.py 的工具清單與 Browser 的除錯埠不在這篇。能確定的是步數與逾時可以在呼叫時覆寫，瀏覽器種類要在建構時決定。測試若要求不要打付費 API、不要建雲端瀏覽器，那是貢獻說明，正式呼叫的預設仍是雲端。MIT 不含雲端瀏覽的費用。讀碼順序是 pyproject、service.py 的 run，再決定要不要打開 loop。
再核對版本與預設。pyproject 版本 1.0.12，Python >=3.11,<4.0，MIT，著作權 2024 Gregor Zunic。依賴含 browser-harness==0.1.16 與 pydantic-ai-slim[openai,anthropic,google]==2.66.0。service.py 檔頭寫 Agent.run 後取 final_result，並稱 0.x API。run 的 max_steps 預設 100，timeout 預設 1700。註解寫預設 llm 是 ChatBrowserUse(''bu-4.0'')，預設 browser 是雲端 Browser()，本機用 Browser(''chromium'')。沒改建構參數就會走雲端與金鑰。loop.py 與除錯埠沒讀。費用不在 MIT 裡。讀碼停在 pyproject 與 run 簽名就夠決定要不要打開迴圈。
這篇沒有建立瀏覽器，也沒有呼叫雲端。套件描述把版本、語言範圍、授權與兩條釘死的依賴寫在一起，所以代理框架與瀏覽器工具是分開的套件。進入點的函式給了步數與逾時的預設，註解給了預設模型名稱與預設瀏覽器是雲端。本機瀏覽器要在建立時改參數，不是跑起來之後再猜。檔頭仍用舊的介面稱呼，讀的時候以函式簽名為準。金鑰屬於預設路徑，因為預設不是本機。迴圈裡有哪些工具、除錯埠開在哪，都在沒讀完的檔案，不寫進步驟。授權允許你改程式，不包含雲端使用的費用。貢獻用的測試若禁止打付費介面，那是開發約定，不改變一般呼叫的預設。
補一條預設路徑的判斷。只要建立代理時不改瀏覽器參數，註解已經說預設是雲端，因此金鑰與登入不是進階功能，而是這條預設會碰到的事。步數與逾時則是執行函式的預設引數，呼叫時改得了。版本號已經到一點零，檔頭仍用零點幾的稱呼，寫教學時以函式簽名為準，避免讀者以為要安裝舊版。兩個依賴都被釘死，升級其中一個之前要看另一個是否仍相容，這是描述檔裡的等號，不是建議。授權人與年份在許可檔開頭。雲端費用與除錯埠都不在已讀範圍，不能寫成已經確認的安全邊界。

## 參考來源

- https://github.com/browser-use/browser-use
- 本機 clone 的 pyproject.toml、LICENSE、browser_use/agent/service.py
', 'https://github.com/browser-use/browser-use', timestamptz '2026-12-15 10:35:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：Continue 的工具呼叫把編輯留在客戶端', 'Continue 的 README 寫這個倉庫不再積極維護且對所有人唯讀。core 的 callTool 註解寫編輯工具在客戶端處理，不走內建 switch。', 'README 稱它是開源 coding agent，並有一行注意：`continuedev/continue` 不再積極維護，對所有使用者唯讀。產品形態寫了 CLI、VS Code extension、JetBrains plugin。同一頁提到最終的 2.0.0，內容包含拿掉匿名遙測與認證。根 LICENSE 是 Apache License 2.0。讀原始碼可以，不要預期還有維護者幫你合新功能。

## 擴充套件負責啟動，核心負責工具

倉庫分成 `core/`、`extensions/vscode`、`extensions/cli`、`extensions/intellij`、`gui/`。VS Code 的真正啟動在 `extensions/vscode`，我沒有打開 `activate.ts` 的全文。工具分流我讀了 `core/tools/callTool.ts`。檔案匯入 MCP 的 `CallToolResultSchema`，也匯入讀檔、建檔、終端、grep、glob、抓 URL、讀 skill 等實作。`callBuiltInTool` 用 switch 把工具名對到這些函式，未知名稱丟出 `Tool "..." not found`。註解寫在 `callTool` 前面：Edit tool is handled on client。`callTool` 本體是：若 `tool.uri` 有值，就 `callToolFromUri`，否則呼叫 `callBuiltInTool`。HTTP 工具的 `callHttpTool` 用 POST，body 是 `{ arguments: args }`。

這表示改檔不一定發生在 core 的 switch 裡。編輯器客戶端先處理編輯，core 這條路徑負責讀檔、搜尋、終端、MCP 與帶 URI 的工具。若你在 core 裡找不到 apply diff 的實作，不一定是漏讀，註解已經把編輯指到客戶端。我沒有打開 vscode 端的編輯實作，不描述它怎麼套用補丁。

## 怎麼跑

README 指向文件站與 VS Code Marketplace。CLI 的安裝腳本與 `cn` 命令在 `extensions/cli`，我沒有讀那份 README 的每一行。從原始碼開發時，根目錄與 extensions 各自有 package.json。Core 的 engines 若要求某個 Node 版本，以 `core/package.json` 為準，我這次沒有打開它。唯讀倉庫仍可 clone 來讀 `callTool.ts`。

## 適合拿來做什麼

適合要看一個 IDE 代理怎麼把內建工具、HTTP 工具與 MCP 分開放的人，尤其是在研究「編輯為什麼不在核心進程」。不適合當成還在收功能的上游。Apache 2.0 允許你讀與改自己的複本，不表示官方還會審 PR。JetBrains 是否仍建議改用 CLI，README 後段若有寫，以那一節為準；我讀到的是不再維護、唯讀，以及 CLI / VS Code / JetBrains 三種形態。

## 工具呼叫的兩條路

callTool.ts 一開頭就同時依賴 MCP SDK 與一排本地實作。讀檔、建檔、grep、glob、終端、抓 URL、讀 skill、看 diff、看 repo map 都有對應的 import。這代表核心願意在行程內做這些事。callBuiltInTool 的 default 會丟錯，所以名字必須落在 switch 裡。callHttpTool 則是另一條：URL 用 POST，JSON 只包 arguments。

callTool 用 tool.uri 做分岔。有 URI 就不要走內建 switch。沒有 URI 才 callBuiltInTool。編輯工具的註解放在這個函式上面，說明客戶端處理編輯。因此你在 switch 裡找不到套用補丁，是結構如此。VS Code 的 activate 只負責把擴充叫起來，我沒有讀它怎麼註冊編輯工具。

倉庫狀態比工具表更重要。README 寫不再積極維護且唯讀，最終版本敘事是 2.0.0，並提到移除匿名遙測。把這棵樹當學習用的參考可以，把它當還會修安全問題的上游則與 README 衝突。Apache 2.0 讓你可以在自己的複本上改 callTool，官方倉庫不一定收。

CLI 的 bin 名稱與安裝腳本在 extensions/cli，這次沒有打開。若只要確認編輯不在核心，callTool.ts 的註解與分岔就夠。若要接上 IDE 裡實際改檔的程式，下一份該打開的是 vscode 擴充，不是再讀一遍 core 的 switch。

## 為什麼改檔的程式不在你正在看的 switch

README 寫倉庫不再積極維護，對所有人唯讀，並提到最終 2.0.0 拿掉匿名遙測。LICENSE 是 Apache 2.0。仍可 clone 來讀結構，不要把它當還會收功能的上游。

core/tools/callTool.ts 同時有 MCP 型別與一排本地實作：讀檔、建檔、搜尋、終端、抓 URL、讀 skill、看 diff。callBuiltInTool 用名稱分派，不認識的名稱丟錯。callHttpTool 對 URL 做 POST，body 是 arguments。callTool 若工具帶 uri 就走 URI，否則走內建。註解寫編輯工具在客戶端。所以你在這個 switch 找不到套用補丁，不是檔案殘缺。VS Code 的 activate 我沒有讀完，不描述它怎麼註冊編輯。

因此讀這個倉庫要換問題。若問題是核心能做哪些非編輯工具，看 callTool.ts 的 import 與 switch。若問題是 diff 怎麼進編輯器，下一份檔在 extensions/vscode，不在 core 的 default 分支。CLI 的安裝在 extensions/cli，這次沒打開。JetBrains 是否仍被建議改用 CLI，以 README 你打開的那一節為準；我讀到的是不再維護、唯讀，以及三種產品形態。
再核對倉庫狀態與工具分岔。README 寫 continuedev/continue 不再積極維護且唯讀，並提到最終 2.0.0 移除匿名遙測。LICENSE 是 Apache 2.0。callTool.ts 匯入讀檔、建檔、搜尋、終端、URL、skill、diff 等實作。callBuiltInTool 的 default 丟出 Tool not found。有 tool.uri 就 callToolFromUri，否則 callBuiltInTool。註解寫 Edit tool is handled on client。HTTP 工具是 POST，body 為 arguments。因此套用補丁不在這個 switch。下一份該讀的檔在 extensions/vscode，不在 core。CLI 安裝這次沒打開。不要把唯讀上游當成還會修洞的依賴。
這篇沒有安裝擴充功能，也沒有在編輯器裡改檔。說明書已經寫這個倉庫不再維護且唯讀，並提到最後一個大版本拿掉匿名遙測，所以把它當結構教材，不要當還會合併修補的上游。工具檔同時準備了本地實作與遠端位址兩種呼叫。有位址就走位址，沒有才走內建分派，不認識的名字會丟出錯誤。編輯被註解指到客戶端，因此在這個分派裡找不到套用差異是正常的。下一步若要看差異怎麼進編輯器，去擴充功能的啟動檔，而不是在核心的預設分支裡繼續找。命令列的安裝說明這次沒打開。授權允許你在自己的複本修改，不表示官方還會收回去。
補一條為什麼這份原始碼仍值得讀。它已經被標成不再維護且唯讀，但工具呼叫的分岔仍然清楚示範一件事：編輯與其他工具不必住在同一個行程。核心保留讀取、搜尋、終端與遠端位址，把改檔交給客戶端。你若在做自己的編輯器代理，可以沿用這個邊界，而不必沿用這個倉庫的發布節奏。最後一個大版本提到拿掉匿名遙測，代表舊行為與現在的樹可能不同，讀的時候以你打開的檔案為準，不要補舊版的遙測欄位。命令列與另一家開發環境的建議若在沒讀完的段落，就不要寫進安裝步驟。

## 參考來源

- https://github.com/continuedev/continue
- 本機 clone 的 README.md、LICENSE、core/tools/callTool.ts
', 'https://github.com/continuedev/continue', timestamptz '2026-12-15 10:40:00+00');

INSERT INTO public.posts (category_id, type, title, summary, content, source_url, created_at) VALUES ('ffab903a-8dff-4b02-b64e-b32e2938f09a', 'news', '原始碼導讀：LangGraph 的 StateGraph 必須先 compile', 'LangGraph 是有狀態代理的低階編排。StateGraph 的文件寫它只是 builder，要先 compile 才有 invoke 與 stream。授權是 MIT。', 'README 的標題句是 Low-level orchestration framework for building stateful agents。安裝命令是 `pip install -U langgraph`。它寫耐久執行、human-in-the-loop，以及長時間運行的有狀態工作。JavaScript 版指向另一個倉庫 LangGraph.js。根 LICENSE 是 MIT License，Copyright (c) 2024 LangChain, Inc.。原始碼在 `libs/langgraph`，預先做好的工具節點在 `libs/prebuilt`。`langgraph/graph/__init__.py` 會匯出 `StateGraph`，我沒有打開那個檔，類別本體在 `langgraph/graph/state.py`。

## StateGraph 是建造器

`class StateGraph` 的文件寫：節點透過讀寫一份共享狀態溝通。每個節點的簽名是 `State -> Partial<State>`。每個 state key 可以選擇一個 reducer，簽名是 `(Value, Value) -> Value`，用來合併多個節點寫進同一個鍵的值。警告寫得很明確：StateGraph 是 builder，不能直接拿來執行。必須先 `.compile()`，之後才有 `invoke`、`stream`、`astream`、`ainvoke`。`config_schema` 在 v0.6.0 棄用，v2.0.0 移除，改用 `context_schema` 描述這次執行的不可變上下文，例如 user_id 或資料庫連線。

`compile` 的參數包含 `checkpointer`、`cache`、`store`、`interrupt_before`、`interrupt_after`、`debug`、`name`。回傳型別是 `CompiledStateGraph`。文件寫編譯後的圖實作 Runnable，可以呼叫、串流、批次與非同步執行。有 checkpointer 時，呼叫端要在 config 裡帶 thread id，這句在 compile 的後續文件，我沒有把每個參數的預設行為讀完。沒有 compile 就 invoke，對不上這份原始碼的用法。

## 工具節點在另一個套件

`libs/prebuilt/langgraph/prebuilt/tool_node.py` 開頭寫 ToolNode 用來在圖裡執行工具。它列出的模式包含平行執行多個工具呼叫、可自訂的錯誤訊息、把圖狀態注入工具、把持久化 store 注入工具，以及用 Command 做控制流。標準 ReAct 是否該改用別的工廠函式，文件若有指向 `langchain.agents`，那個符號不在這份檔案的前 20 行。我只確認 ToolNode 的職責是執行工具，不是定義 StateGraph。

## 怎麼跑起來

使用端是 `pip install -U langgraph`，然後 `from langgraph.graph import StateGraph`，加節點與邊，再 `compile()`。從這個倉庫開發，根 Makefile 會對 `libs/*` 做可編輯安裝，我沒有執行 make。Python 版本在 `libs/langgraph/pyproject.toml`，我沒有打開，不寫死次版號。範例目錄有 chatbots、tool-calling 等筆記本名稱是代理報告裡的目錄列表；我沒有打開筆記本，不引用裡面的數字。

## 適合拿來做什麼

適合要自己控制狀態怎麼合併、在哪裡打斷等人、以及工具呼叫怎麼進圖的人。不適合拿來取代一個現成的聊天應用。未編譯的 StateGraph 不是可執行物件。MIT 允許嵌入自己的服務。除錯與部署若指向 LangSmith，那是另一個產品，不在這個套件的 LICENSE 裡。

## 編譯前後是兩種物件

StateGraph 的文件把節點寫成對共享狀態的部分更新。reducer 只在一個鍵被多個節點寫入時才有必要，簽名是兩個值進、一個值出。沒有 reducer 的鍵怎麼衝突，文件的這一段沒有展開，不要自行假設是後寫覆蓋。警告區塊比範例更重要：沒有 compile 就沒有 invoke。compile 回傳的才是 Runnable。

compile 的關鍵字引數把持久化與人為中斷留在編譯期：checkpointer、store、interrupt_before、interrupt_after。這些不是節點函式的參數。你要在某節點前停下來等人，是在 compile 時列出節點名，不是在節點裡寫一個 sleep。config_schema 的棄用說明寫明年不會再留，新程式用 context_schema。範例 import 了 InMemorySaver 與 TypedDict，那是文件裡的示例依賴，不代表使用 langgraph 就必須用記憶體版 checkpointer。

ToolNode 在另一個分布套件。它的模組說明強調平行工具呼叫、錯誤處理、狀態注入、store 注入與 Command。StateGraph 不知道你的工具怎麼執行，除非你把 ToolNode 加成一個節點。兩者用邊連起來才是常見的工具迴圈。我沒有讀 tools_condition 的函式本體，不描述它回傳的字串。

安裝用 pip 那一行來自根 README。從原始碼改 state.py 則要進 libs 做可編輯安裝，Makefile 的目標我沒有執行。Python 下限與 langchain-core 的版本範圍在 pyproject，這篇不引用未打開的數字。JS 使用者應換倉庫，不要在這個 Python 樹裡找同等的 StateGraph.ts。

## 圖要編譯，工具節點在另一個套件

StateGraph 的文件寫節點讀寫共享狀態，簽名是狀態進、部分狀態出。鍵可以有 reducer，兩個值合併成一個。沒有 reducer 時的衝突行為，這一段沒寫，不要假設後寫覆蓋。警告比範例重要：它是 builder，必須 compile 之後才有 invoke、stream、astream、ainvoke。compile 回傳 CompiledStateGraph，文件說它實作 Runnable。

compile 的參數把持久化與中斷放在編譯期：checkpointer、cache、store、interrupt_before、interrupt_after、debug、name。要在某個節點前停下來，是把節點名傳進 interrupt_before，不是在節點函式裡寫等待。config_schema 從 v0.6.0 棄用，v2.0.0 移除，改 context_schema。文件示例會 import InMemorySaver，那不代表正式部署必須用記憶體版。

ToolNode 在 libs/prebuilt。模組說明寫它可以平行執行工具、處理錯誤、注入 state 與 store、用 Command 改控制流。StateGraph 不會自動執行工具，除非你把 ToolNode 加成節點再用邊連上。tools_condition 的回傳值我沒讀。安裝命令是 README 的 pip install -U langgraph。改原始碼要走 libs 的可編輯安裝，我沒有執行 Makefile。JavaScript 在另一個倉庫。LangSmith 是文件指向的另一個產品，不在這份 MIT 授權的行為裡。
再核對編譯與工具是兩套物件。StateGraph 文件寫節點簽名 State -> Partial<State>，reducer 是 (Value, Value) -> Value。未 compile 不能執行。compile 參數包含 checkpointer、interrupt_before、interrupt_after。中斷發生在編譯後的圖，不是節點裡的 sleep。config_schema 於 v0.6.0 棄用，v2.0.0 移除，改 context_schema。ToolNode 的模組字串寫平行執行、錯誤處理、注入 state 與 store、Command。它在 libs/prebuilt，不會因為你 import StateGraph 就出現。pip install -U langgraph 來自根 README。Makefile 我沒有跑。JS 在別的倉庫。沒有 reducer 時的覆蓋規則這一段沒寫，不要補。
這篇沒有安裝套件，也沒有呼叫圖。類別文件把建造與執行分成前後兩段，中間必須編譯。節點只回傳狀態的一部分，合併函式是選擇性的，沒寫的衝突規則不要自行腦補成覆蓋。中斷與儲存點是編譯時的參數，不是節點函式裡的迴圈。舊的設定結構名稱已經標明棄用與移除版本，新程式用上下文結構。工具執行在另一個套件，文件描述它能平行呼叫、處理錯誤、注入狀態與儲存，並用命令物件改流向。你必須自己把它加成節點。安裝命令在根說明的程式區塊。開發用的建置目標沒有執行。另一種語言的實作不在這棵樹。除錯產品是說明裡的連結，不是這個授權檔的一部分。

## 參考來源

- https://github.com/langchain-ai/langgraph
- 本機 clone 的 README.md、LICENSE、libs/langgraph/langgraph/graph/state.py、libs/prebuilt/langgraph/prebuilt/tool_node.py
', 'https://github.com/langchain-ai/langgraph', timestamptz '2026-12-15 10:45:00+00');

COMMIT;
