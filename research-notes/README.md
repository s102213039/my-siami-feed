# 論文索引

本目錄的檢查腳本只驗證論文裡的恒等式，不重跑 GPU 實驗。
下面列出四份種子裡的文章標題與來源。同一篇論文若有短文與深度稿，會各列一次。

## supabase/seed/20261215_ai_trends_research.sql

- PROF 過濾沒有證明能緩解 RLVR 的熵崩潰
  - https://arxiv.org/abs/2612.22800
- 3B 學生靠 33B 教師做獎勵加權同策略蒸餾
  - https://arxiv.org/abs/2612.22025
- Circuit 用反事實影響決定推理該分岔的步驟
  - https://arxiv.org/abs/2612.21581
- FLEx 用失敗嘗試把測試時解碼往外推
  - https://arxiv.org/abs/2612.21487
- RLVR 會不會被黑客，看驗證器與真值的差距
  - https://arxiv.org/abs/2612.20932
- 代理人組隊蓋東西，加速跟 Amdahl 定律走
  - https://arxiv.org/abs/2612.22831
- FRAME 用共享協調記憶讓 4B 模型做多機協作
  - https://arxiv.org/abs/2612.22655
- DEFECT 按查詢能量分配 KV 的混合精度
  - https://arxiv.org/abs/2612.22714
- Coda 用自推測解碼做無損的長上下文 KV 卸載
  - https://arxiv.org/abs/2612.22688
- VCompactor 讓凍結的視覺語言模型讀極短視覺 token
  - https://arxiv.org/abs/2612.09375
- Spiro 用內部探針當獎勵，降低視覺幻覺
  - https://arxiv.org/abs/2612.20130
- TRACE：模型記得考題，不代表分數被灌水
  - https://arxiv.org/abs/2612.13256
- SafeDecontam 用可棄權的風險上限刪基準洩漏
  - https://arxiv.org/abs/2612.15610
- PSIVal 把個人助理的評測拉到數週與數月
  - https://research.meta.ai/blog/psival
- OpenAI 在內部模型的訓練中看到會考慮未來模型的推理
  - https://openai.com/safety-alignment/update-aware-reasoning/
- 本月 AI 研究重點：訓練訊號、長程代理與評測是否可信
  - https://arxiv.org/abs/2612.22800

## supabase/seed/20261215_ai_trends_research_2.sql

- TRACE：記得考題，和分數被灌水，是兩件要分開測的事
  - https://arxiv.org/abs/2612.13256
- RLVR 的報酬黑客：先看驗證器與真值的差距，再看政策漂了多少
  - https://arxiv.org/abs/2612.20932
- Coda：長上下文要把 KV 卸到主機時，怎樣才不算把分布改掉
  - https://arxiv.org/abs/2612.22688
- Build on Recall：裝置上的記憶不必在寫入時就呼叫模型
  - https://arxiv.org/abs/2612.21580
- ScaleShift：NVFP4 的 KV 已經很快，慢在反量化與 softmax
  - https://arxiv.org/abs/2612.20134
- FLEx 速讀：失敗嘗試要拿來外推，不要接成下一條解答的前綴
  - https://arxiv.org/abs/2612.21487
- Circuit 速讀：測試時預算要花在改了就會改答案的步驟
  - https://arxiv.org/abs/2612.21581
- Nanbeige4.3-3B 速讀：3B 學生向 33B 教師做獎勵加權蒸餾
  - https://arxiv.org/abs/2612.22025
- DEFECT 速讀：KV 的位元要按 RoPE 座標對和查詢能量來分
  - https://arxiv.org/abs/2612.22714
- FRAME 速讀：4B 視覺模型靠共享記憶做多機協調
  - https://arxiv.org/abs/2612.22655
- Spiro 速讀：用內部探針當片段獎勵，而不是整句一個幻覺分數
  - https://arxiv.org/abs/2612.20130
- SafeDecontam 速讀：去污要先寫下能容忍多少誤刪
  - https://arxiv.org/abs/2612.15610
- PROF 重現速讀：比基線高 2.9 個點，不代表修好了熵崩潰
  - https://arxiv.org/abs/2612.22800

## supabase/seed/20261215_ai_trends_research_3.sql

- EfficientStream：手機上的串流影片不必每步重建上下文
  - https://arxiv.org/abs/2612.17232
- VLE-Quant：可重用的視覺語言編碼器不要直接套 LLM 量化
  - https://arxiv.org/abs/2612.21345
- 一次 rollout 就夠：視覺模型的 on-policy 蒸餾可以離線做
  - https://arxiv.org/abs/2612.21623
- Fish Audio Realtime1-Mini：語音進來之後先想，再決定說或呼叫工具
  - https://arxiv.org/abs/2612.21664
- Despa：用深度把視覺語言模型從平面語意裡拉出來
  - https://arxiv.org/abs/2612.09691
- 兩種視覺幻覺幾乎正交，一套轉向救不了兩種錯誤
  - https://arxiv.org/abs/2612.20803
- VLVLM：文字密集的圖不能用固定大小的圖塊池化
  - https://arxiv.org/abs/2612.06803
- VCompactor：凍結的視覺語言模型可以改讀極短的視覺 token
  - https://arxiv.org/abs/2612.09375
- Spiro：幻覺獎勵要算到片段，而且要在相同長度下比較
  - https://arxiv.org/abs/2612.20130
- 2026 年 12 月 AI 推論效率專題：量化、KV、推測解碼與長上下文
  - https://arxiv.org/abs/2612.20134

## supabase/seed/20261215_ai_trends_research_4.sql

- Waypoint-2：把影片世界模型拆成每幀一次的編碼器
  - https://arxiv.org/abs/2612.08135
- SemWM：用約一萬段標註把預訓練影片模型改成串流世界模型
  - https://arxiv.org/abs/2612.10366
- CAPDEC：平行解碼時把 token 之間的相關算進去
  - https://arxiv.org/abs/2612.08309
- TAT：讓遮罩擴散模型把用不到的空位填成空
  - https://arxiv.org/abs/2612.16095
- KANRoute：凍結 MoE 路由器，只學一個提早停的修正
  - https://arxiv.org/abs/2612.06719
- MoE 不會把路由錯誤修回來
  - https://arxiv.org/abs/2612.12529
- Spec2Repo：行為規格能做完很多功能，卻很少做完整個倉庫
  - https://arxiv.org/abs/2612.13254
- SWE-KERNEL-BENCH：核心寫得對，不等於追上已合併的加速
  - https://arxiv.org/abs/2612.21630
- COS：多 agent 協作寫成可執行、可重寫的腳本
  - https://arxiv.org/abs/2612.03504
- ROPE：多跳檢索要讓關係貫穿排序與組裝
  - https://arxiv.org/abs/2612.15038
- 12 月論文趨勢總整理：世界模型、擴散解碼、路由與協作
  - https://arxiv.org/abs/2612.08135

