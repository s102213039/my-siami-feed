'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { SOUND_PRESET_LIST, type ToneStep } from '@/lib/audio/presets';
import { SAMPLE_PRICE_SERIES, parseSeries, sonifySeries } from '@/lib/audio/sonify';
import { useAudioEngine } from './useAudioEngine';
import DrumGrid from './DrumGrid';
import GenerativeMusic from './GenerativeMusic';
import KeyboardSynth from './KeyboardSynth';
import PanStage from './PanStage';
import SynthEditor from './SynthEditor';
import WavRecorder from './WavRecorder';

const selectClass = 'appearance-none rounded-xl border border-[#332721] bg-[#0d0a09] bg-[length:12px_8px] bg-[position:right_18px_center] bg-no-repeat px-3 py-2 pr-10 text-sm text-zinc-100 outline-none focus:border-[#ff7447]';
const chevron = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='%23a1a1aa' d='M1 1.5 6 6.5 11 1.5'/%3E%3C/svg%3E")`;

function fitCanvas(canvas: HTMLCanvasElement) {
  const dpr = window.devicePixelRatio || 1;
  const width = canvas.clientWidth || 640;
  const height = canvas.clientHeight || 140;
  const nextWidth = Math.floor(width * dpr);
  const nextHeight = Math.floor(height * dpr);
  if (canvas.width !== nextWidth || canvas.height !== nextHeight) {
    canvas.width = nextWidth;
    canvas.height = nextHeight;
  }
  const ctx = canvas.getContext('2d');
  ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, width, height };
}

function drawSeries(canvas: HTMLCanvasElement, values: number[]) {
  const fitted = fitCanvas(canvas);
  if (!fitted.ctx) return;
  const { ctx, width, height } = fitted;
  ctx.clearRect(0, 0, width, height);
  ctx.strokeStyle = '#ffb199';
  ctx.lineWidth = 1.5;
  if (values.length === 0) return;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  ctx.beginPath();
  values.forEach((value, index) => {
    const x = values.length === 1 ? width / 2 : (index / (values.length - 1)) * (width - 16) + 8;
    const y = height - 12 - ((value - lo) / span) * (height - 24);
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.stroke();
}

export default function SoundLab() {
  const { engine, snapshot } = useAudioEngine();
  const waveRef = useRef<HTMLCanvasElement>(null);
  const seriesRef = useRef<HTMLCanvasElement>(null);
  const [frequency, setFrequency] = useState(520);
  const [durationMs, setDurationMs] = useState(180);
  const [gain, setGain] = useState(0.06);
  const [wave, setWave] = useState<ToneStep['type']>('sine');
  const [seriesText, setSeriesText] = useState(SAMPLE_PRICE_SERIES.join(', '));
  const values = parseSeries(seriesText);

  useEffect(() => {
    const canvas = seriesRef.current;
    if (!canvas) return;
    drawSeries(canvas, parseSeries(seriesText));
  }, [seriesText]);

  useEffect(() => {
    const canvas = waveRef.current;
    if (!canvas || !snapshot.unlocked) return;
    const analyser = engine.getAnalyser();
    if (!analyser) return;
    const data = new Uint8Array(analyser.fftSize);
    let frame = 0;

    const draw = () => {
      frame = window.requestAnimationFrame(draw);
      const fitted = fitCanvas(canvas);
      if (!fitted.ctx) return;
      analyser.getByteTimeDomainData(data);
      const { ctx, width, height } = fitted;
      ctx.clearRect(0, 0, width, height);
      ctx.beginPath();
      ctx.strokeStyle = '#ff7447';
      ctx.lineWidth = 1.5;
      const step = width / data.length;
      for (let index = 0; index < data.length; index += 1) {
        const x = index * step;
        const y = (data[index] / 128) * (height / 2);
        if (index === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    draw();
    return () => window.cancelAnimationFrame(frame);
  }, [engine, snapshot.unlocked]);

  const playCustom = () => {
    const tone: ToneStep = {
      type: wave,
      frequency,
      startMs: 0,
      durationMs,
      gain,
      filterHz: 2000,
    };
    engine.previewTone(tone);
  };

  return (
    <main className="min-h-screen bg-[#080604] px-4 py-10 text-zinc-100 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8">
          <p className="text-xs font-semibold tracking-[0.28em] text-[#ff7447] uppercase">Web Audio</p>
          <h1 className="mt-2 text-3xl font-bold text-zinc-50">聲音實驗室</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-zinc-400">
            音效在瀏覽器裡即時合成，不使用外部音檔。試聽會發聲，即使 feed 的音效開關是關的。朗讀使用瀏覽器內建語音。下方可以用今天的新聞產生一段循環，把合成器設定匯出成 JSON，用鍵盤彈音，把聲音放到左右，或把聽到的聲音存成 WAV。
          </p>
          <Link href="/" className="mt-3 inline-block text-sm text-[#ff7447] hover:underline">回到 Siami Feed</Link>
        </header>

        <section className="mb-8">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-zinc-50">波形</h2>
            <button
              type="button"
              onClick={() => engine.unlock()}
              className="rounded-full bg-[#ff7447] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ff8b63]"
            >
              {snapshot.unlocked ? '音訊已就緒' : '啟動音訊'}
            </button>
          </div>
          <canvas ref={waveRef} className="h-36 w-full rounded-2xl border border-[#2a201c] bg-[#120f0e]" />
          {!snapshot.unlocked && (
            <p className="mt-2 text-xs text-zinc-500">按下啟動或任一試聽後，這裡會畫出目前輸出的波形。</p>
          )}
        </section>

        <section className="mb-8">
          <h2 className="mb-3 text-lg font-semibold text-zinc-50">九種 feed 音效</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {SOUND_PRESET_LIST.map((preset) => (
              <article key={preset.id} className="rounded-2xl border border-[#2a201c] bg-[#14100f] p-4">
                <h3 className="text-sm font-semibold text-zinc-50">{preset.label}</h3>
                <p className="mt-1 text-xs leading-5 text-zinc-500">{preset.description}</p>
                <button
                  type="button"
                  onClick={() => engine.preview(preset.id)}
                  className="mt-3 text-xs font-semibold text-[#ff7447] hover:underline"
                >
                  試聽
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="mb-8 rounded-2xl border border-[#2a201c] bg-[#14100f] p-4">
          <h2 className="text-lg font-semibold text-zinc-50">自訂一個音</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className="text-xs text-zinc-400">
              頻率 {frequency} Hz
              <input
                type="range"
                min={80}
                max={1600}
                step={1}
                value={frequency}
                onChange={(event) => setFrequency(Number(event.target.value))}
                className="mt-2 w-full accent-[#ff7447]"
              />
            </label>
            <label className="text-xs text-zinc-400">
              長度 {durationMs} ms
              <input
                type="range"
                min={40}
                max={900}
                step={10}
                value={durationMs}
                onChange={(event) => setDurationMs(Number(event.target.value))}
                className="mt-2 w-full accent-[#ff7447]"
              />
            </label>
            <label className="text-xs text-zinc-400">
              音量 {gain.toFixed(2)}
              <input
                type="range"
                min={0.01}
                max={0.12}
                step={0.01}
                value={gain}
                onChange={(event) => setGain(Number(event.target.value))}
                className="mt-2 w-full accent-[#ff7447]"
              />
            </label>
            <label className="text-xs text-zinc-400">
              波形
              <select
                aria-label="波形"
                value={wave}
                onChange={(event) => setWave(event.target.value as ToneStep['type'])}
                className={`${selectClass} mt-2 w-full`}
                style={{ backgroundImage: chevron }}
              >
                <option value="sine">正弦</option>
                <option value="triangle">三角</option>
              </select>
            </label>
          </div>
          <button
            type="button"
            onClick={playCustom}
            className="mt-4 rounded-full bg-[#ff7447] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ff8b63]"
          >
            播放這個音
          </button>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-zinc-50">把金融走勢轉成聲音</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
            數字越高，音越高。下面這組是示範走勢，可以改成自己的價格或漲跌。
          </p>
          <canvas ref={seriesRef} className="mt-4 h-32 w-full rounded-2xl border border-[#2a201c] bg-[#120f0e]" />
          <textarea
            value={seriesText}
            onChange={(event) => setSeriesText(event.target.value)}
            rows={3}
            aria-label="走勢數字"
            className="mt-3 w-full rounded-xl border border-[#332721] bg-[#0d0a09] px-4 py-3 text-sm text-zinc-100 outline-none focus:border-[#ff7447]"
          />
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => engine.playNotes(sonifySeries(values))}
              disabled={values.length === 0}
              className="rounded-full bg-[#ff7447] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ff8b63] disabled:opacity-50"
            >
              播放走勢
            </button>
            <button
              type="button"
              onClick={() => setSeriesText(SAMPLE_PRICE_SERIES.join(', '))}
              className="text-sm text-zinc-400 hover:text-zinc-100"
            >
              還原示範
            </button>
            {values.length === 0 && <span className="text-xs text-zinc-500">請輸入至少一個數字</span>}
          </div>
        </section>

        <GenerativeMusic />
        <SynthEditor />
        <KeyboardSynth />
        <DrumGrid />
        <PanStage />
        <WavRecorder />
      </div>
    </main>
  );
}
