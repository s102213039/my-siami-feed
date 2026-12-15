# Siami Feed 音訊

Siami Feed 的聲音都在瀏覽器裡產生。提示音、環境音、走勢、生成音樂與合成器試聽使用 Web Audio API。文章朗讀使用瀏覽器內建的 Web Speech API。沒有外部音檔，也不呼叫付費的語音或生成服務。

## 檔案

| 路徑 | 職責 |
| --- | --- |
| `lib/audio/engine.ts` | 單例引擎。延遲建立 `AudioContext`，管理主音量、試聽匯流排、環境音、分析器、循環、旁白壓低、擊打、鍵盤音符、聲像與 WAV 錄音。 |
| `lib/audio/settings.ts` | 存在 `localStorage` 的偏好，以及「能不能播自動提示」的判斷。 |
| `lib/audio/presets.ts` | 九種 feed 提示音的合成參數。 |
| `lib/audio/cues.ts` | 新貼文與金融漲跌該播哪一種提示。純函式。 |
| `lib/audio/bus.ts` | 頁面與引擎之間的小事件匯流排。 |
| `lib/audio/speech.ts` | 朗讀文字、語速與中文聲音排序。純函式。 |
| `lib/audio/sonify.ts` | 把一串數字對應成音高。純函式。 |
| `lib/audio/mood.ts` | 用詞彙統計當天新聞情緒。純函式，不呼叫模型。 |
| `lib/audio/generative.ts` | 把情緒與文章數量編成和弦、速度與節奏。純函式。 |
| `lib/audio/patch.ts` | 合成器設定的範圍檢查、JSON 匯出與還原。 |
| `lib/audio/wav.ts` | 把單聲道取樣編成 16-bit WAV。純函式。 |
| `lib/audio/capture.ts` | 從目前輸出擷取最多兩分鐘的單聲道取樣。 |
| `lib/audio/playlist.ts` | 朗讀佇列，以及環境音在朗讀時要降到多少。純函式。 |
| `lib/audio/stage.ts` | 鍵盤音高與左右定位座標。純函式。 |
| `lib/audio/drums.ts` | 16 步鼓組、速度與節拍器重音。純函式。 |
| `lib/audio/studioNodes.ts` | 鼓聲、按住的音符與 `PannerNode`。給引擎呼叫。 |
| `components/audio/FeedSounds.tsx` | 掛在全站布局末端。解鎖音訊、訂閱匯流排、渲染浮動開關。 |
| `components/audio/SoundToggle.tsx` | 右下角的音效開關與音量，不屬於導覽列。 |
| `components/audio/ListenArticle.tsx` | 文章卡片上的「聽新聞」。 |
| `components/audio/NarrationPlaylist.tsx` | 今日新聞的連播。一篇結束接下一篇。 |
| `components/audio/SoundLab.tsx` | `/sound-lab` 的試聽、波形與走勢。 |
| `components/audio/GenerativeMusic.tsx` | 讀今天的新聞並播放生成循環。 |
| `components/audio/SynthEditor.tsx` | ADSR、波形、濾波器與 JSON 匯出。 |
| `components/audio/KeyboardSynth.tsx` | 一個八度的鍵盤。按住發聲，放開停止。 |
| `components/audio/DrumGrid.tsx` | 16 步鼓組、BPM 與節拍器。 |
| `components/audio/PanStage.tsx` | 用 `PannerNode` 把聲音放在左右，或從一側掃到另一側。 |
| `components/audio/WavRecorder.tsx` | 開始錄音，停止後下載 `siami-lab.wav`。 |
| `tests/audio/` | 上面純函式的單元測試。 |

## 什麼時候會出聲

`AudioContext` 在第一次指標按下，或使用者明確按試聽、開啟音效、播放循環時才建立。在那之前，自動提示會被丟掉。

首頁不靜態引用引擎。`loadAudioEngine()` 用 dynamic import，點擊、提示事件或開始朗讀時才下載。`next build` 產生的首頁初始 client JS（`index.html` 裡的 `/_next/static/chunks/*.js`，未壓縮加總）：

| | 檔案數 | 原始大小 | gzip |
| --- | --- | --- | --- |
| 改成 dynamic import 之前 | 10 | 903756 bytes | 262553 bytes |
| 改成 dynamic import 之後 | 10 | 890782 bytes | 258265 bytes |

之前那 10 個檔案裡有一段 29049 bytes 的引擎（含 `createScriptProcessor`）。之後的初始腳本裡沒有這段。

右下角「設定」面板有主音量、全站靜音、音效開關，存在 `localStorage` 的 `siami-feed-audio`。全站靜音會把自動提示和實驗室試聽的音量都歸零。音效開關只關自動提示。

偏好存在 `localStorage`，鍵名是 `siami-feed-audio`：

```json
{ "muted": true, "volume": 0.4, "ambient": false }
```

預設靜音、音量 0.4、環境音關閉。壞掉或讀不到的值會回到這個預設。音量會被限制在 0 到 1。

自動提示（點擊、切換分頁、新文章、X 貼文、漲跌、成功、錯誤、環境音循環）要同時滿足：未靜音，而且系統沒有開 `prefers-reduced-motion`。減少動態時，環境音也會停。

`/sound-lab` 的試聽、走勢、生成音樂與合成器走另一條試聽匯流排，不受靜音與減少動態影響，因為那是使用者按下去要聽的。主音量滑桿仍然作用在這條匯流排上。

訊號路徑是：

- 自動提示與環境音進 `master`
- 試聽進 `preview`
- 兩者經過壓縮器，再進 `AnalyserNode`，最後到喇叭

環境音是三個很低的正弦波，增益約 0.02，而且要另外勾選才會開始。

## Feed 提示音

`lib/audio/presets.ts` 的九個 id：

| id | 何時播放 |
| --- | --- |
| `click` | 展開文章、收合日期，以及剛把音效打開時的確認聲 |
| `tab` | 回到今日新聞，或從左側選一則歷史新聞 |
| `article` | Realtime 插入一則新聞 |
| `x-post` | 來源網址是 x.com 或 twitter.com，或標題、分類出現「推特」「X 貼文」 |
| `market-up` / `market-down` | 漲跌幅跨過正負 1.5%，而且方向和上一筆不同 |
| `success` / `error` | 留言送出成功、留言太短、留言失敗、股價讀取失敗 |
| `ambient` | 實驗室裡試聽一段低音墊。持續的環境音由開關另控 |

行情第一次載入只記住狀態，不發聲。同一次更新若有多檔跨過門檻，只播絕對漲跌幅較大的那一聲。

頁面用 `publishAudioBus` 送出事件。`FeedSounds` 訂閱後呼叫 `playCue`。新貼文先經過 `cueForIncomingPost`。

## 聽新聞

`ListenArticle` 用 `speechSynthesis` 朗讀標題加摘要，最長 500 字。語速限制在 0.6 到 1.6，畫面上的選項是 0.8、1、1.2、1.4。聲音優先順序是台灣中文、香港中文、其他中文；可指定 `voiceURI`。這個功能和音效靜音分開，沒按就不會念。

朗讀開始或繼續時呼叫 `setNarrationDuck(true)`。環境音若開著，增益從 0.02 降到 0.004，偏好本身不關。暫停、停止、念完或離開卡片時恢復。後結束的舊朗讀不會把新的壓低關掉。

今日新聞標題下有「連播新聞」。它用 `narrationQueue` 排現在畫面上的文章，一篇念完接下一篇，按鈕可停止。單篇「聽新聞」和連播共用同一個權杖。

## 走勢 sonification

`sonifySeries` 把有限數字正規化到 220 Hz 到 880 Hz 的指數音高。平坦的序列用中間音高。空陣列得到空結果。`parseSeries` 從文字裡抽出數字。

## 生成音樂

`/sound-lab` 向既有的 Supabase `posts` 讀新聞，只用台北時區的今天。讀取失敗或今天沒有文章時，仍可播放「0 則、中性、72 BPM」的循環，畫面會寫明原因。

情緒只做詞彙計數，不送出文章內容：

- 若至少有一則金融相關文章（標題、摘要或分類含股、匯、金融、央行、財報等），情緒與節奏只看這些文章。
- 否則用全部文章計數，情緒看全部標題與摘要。
- 正向詞例如上漲、利多、看好；負向詞例如下跌、利空、重挫。
- 分數是 `(正向次數 - 負向次數) / 總命中次數`，落在 -1 到 1。沒有命中就是 0。
- 分數大於等於 0.2 是偏多，小於等於 -0.2 是偏空，其餘是中性。

和弦：

- 偏多：C、G、Am、F
- 中性：C、Am、F、G
- 偏空：Am、F、Dm、E

節奏看用來計數的文章數：

| 文章數 | BPM | 節奏 |
| --- | --- | --- |
| 0 | 72 | 每小節一個長和弦 |
| 1 到 2 | 84 | 每小節一個長和弦 |
| 3 | 84 | 長和弦，加上第 1、3 拍的根音 |
| 4 到 6 | 100 | 長和弦，加上第 1、3 拍的根音 |
| 7 到 8 | 100 | 八分音符分解 |
| 9 以上 | 116 | 八分音符分解 |

四小節後循環。`startLoop` 用 `setInterval` 重排同一段。間隔會累積數毫秒的誤差；若以後要對拍，改成用 `AudioContext.currentTime` 提前排程。`stopLoop` 會停掉計時器與還在響的音。離開實驗室頁面也會停。

## 合成器 JSON

`SynthPatch` 的 `version` 固定為 1。`clampPatch` 會把超出範圍的值拉回下列區間，無法辨認的波形或濾波器回到預設：

| 欄位 | 範圍 | 預設 |
| --- | --- | --- |
| `waveform` | `sine`、`triangle`、`sawtooth`、`square` | `sine` |
| `attackMs` | 5 到 800 | 24 |
| `decayMs` | 5 到 900 | 140 |
| `sustain` | 0 到 1 | 0.4 |
| `releaseMs` | 20 到 1200 | 200 |
| `filterType` | `lowpass`、`highpass`、`bandpass` | `lowpass` |
| `filterHz` | 80 到 8000 | 1600 |
| `filterQ` | 0.2 到 12 | 0.7 |
| `gain` | 0.01 到 0.08 | 0.06 |
| `noteHz` | 80 到 1600 | 440 |

試聽時，音量依 ADSR 走：起音拉到 peak，衰減到 peak 乘 sustain，保持約 0.32 秒，再釋音。增益不會排到真正的 0，最低是 0.0001，因為指數曲線不能從 0 開始。

「匯出 JSON」下載 `siami-synth-patch.json`，內容與目前滑桿一致。「套用 JSON」只接受物件；陣列、空字串與壞掉的 JSON 會被拒絕，並保留原本的聲音。

## 鍵盤、定位與錄音

這三項都在 `/sound-lab`，走試聽匯流排，所以 feed 靜音時仍然聽得到。主音量滑桿仍作用在這條匯流排上。

鍵盤是 C4 到 C5。白鍵對應 A S D F G H J K，黑鍵對應 W E T Y U。按住才響，放開呼叫 `endNote`。焦點在輸入框、文字區或下拉選單時，字母不會出聲。瀏覽器有 `requestMIDIAccess` 時才顯示「連接 MIDI」；note on 發音，note off 停止。

波形與頻譜讀 `AnalyserNode`。`prefers-reduced-motion: reduce` 時只畫一張，不再用動畫更新。

定位用 `PannerNode`，`HRTF`。滑桿是左右，範圍 -1 到 1；高度是 0，深度是 0.4。超出範圍會被夾回。「掃到另一側」會在約 1.4 秒內移到相反的一側。

錄音從分析器後面的輸出擷取，混成單聲道，編成 16-bit WAV。停止後下載 `siami-lab.wav`。記憶體裡最多留兩分鐘（以 48 kHz 計）。沒有取樣時不下載。`ScriptProcessorNode` 負責擷取；之後若要更長的錄音，可改成 `AudioWorklet` 送出同一種取樣。

鼓組是 16 步。每一格可開關 kick、snare、hat，另外有 BPM（40 到 200）和節拍器。播放時用 `currentTime` 提前約 0.12 秒呼叫 `scheduleHit`。方向鍵在格子間移動。`prefers-reduced-motion: reduce` 時不閃跑動拍點，聲音仍照播放。節奏存在 `localStorage` 的 `siami-feed-drum`，網址 `?beat=` 優先。預設有基本、反拍、留白。

## 測試

```bash
npm test
npm run test:e2e
npm run lint
npm run build
```

`npm test` 跑 `tests/audio/*.test.ts`，使用 Node 內建測試與型別剝除，不啟動瀏覽器。測試涵蓋偏好、行情門檻、貼文分類、走勢、語音選擇、情緒、和弦節奏、合成器 JSON、WAV 標頭、聲像、鍵盤音高、朗讀壓低、鼓組分享碼、MIDI、頻譜高度，以及用假的 `AudioContext` 走引擎。`lib/audio/engine.ts` 的行覆蓋率是 97.35%（分支 81.65%）。`npm run test:e2e` 用 Playwright 打開 `/sound-lab`，點鍵盤、左右定位、錄音下載、鼓組分享、MIDI、靜態頻譜，以及音訊設定面板。Web Audio 與 `speechSynthesis` 本身需要在瀏覽器裡按一次才能聽。

本機 `npm run build` 需要既有的 `NEXT_PUBLIC_SUPABASE_URL` 與 `NEXT_PUBLIC_SUPABASE_ANON_KEY`。沒有這兩個值時，`lib/supabase.ts` 在收集頁面資料時會失敗。這和音訊模組無關。
