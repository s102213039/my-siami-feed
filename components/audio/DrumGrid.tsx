'use client';

import { useEffect, useRef, useState } from 'react';
import {
  DRUM_STEPS,
  defaultDrumPattern,
  hitsForStep,
  stepSeconds,
  type DrumPattern,
} from '@/lib/audio/drums';
import { useAudioEngine } from './useAudioEngine';

const ROWS = [
  { voice: 'kick', label: 'Kick' },
  { voice: 'snare', label: 'Snare' },
  { voice: 'hat', label: 'Hat' },
] as const;

type Voice = (typeof ROWS)[number]['voice'];

export default function DrumGrid() {
  const { engine } = useAudioEngine();
  const [pattern, setPattern] = useState<DrumPattern>(defaultDrumPattern);
  const [playing, setPlaying] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [focusKey, setFocusKey] = useState('kick-0');
  const [reduceMotion, setReduceMotion] = useState(false);
  const patternRef = useRef(pattern);

  useEffect(() => {
    patternRef.current = pattern;
  }, [pattern]);

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const apply = () => setReduceMotion(media.matches);
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, []);

  useEffect(() => {
    if (!playing) return;
    engine.unlock();
    let cursor = 0;
    let when = engine.currentTime() + 0.05;
    let display = 0;
    const upcoming: { step: number; at: number }[] = [];
    const timer = window.setInterval(() => {
      const current = patternRef.current;
      const seconds = stepSeconds(current.bpm);
      const now = engine.currentTime();
      while (when < now + 0.12) {
        for (const hit of hitsForStep(current, cursor)) {
          engine.scheduleHit(hit, when);
        }
        upcoming.push({ step: cursor, at: when });
        when += seconds;
        cursor = (cursor + 1) % DRUM_STEPS;
      }
      const due = upcoming.filter((item) => item.at <= now + 0.02);
      if (due.length > 0) display = due[due.length - 1].step;
      while (upcoming.length > 0 && upcoming[0].at < now - 1) upcoming.shift();
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlayhead(display);
    }, 40);
    return () => window.clearInterval(timer);
  }, [engine, playing]);

  const toggleCell = (voice: Voice, index: number) => {
    setPattern((current) => ({
      ...current,
      steps: current.steps.map((step, stepIndex) => (
        stepIndex === index ? { ...step, [voice]: !step[voice] } : step
      )),
    }));
  };

  const moveFocus = (row: number, col: number, key: string) => {
    let nextRow = row;
    let nextCol = col;
    if (key === 'ArrowRight') nextCol = (col + 1) % DRUM_STEPS;
    else if (key === 'ArrowLeft') nextCol = (col + DRUM_STEPS - 1) % DRUM_STEPS;
    else if (key === 'ArrowDown') nextRow = Math.min(ROWS.length - 1, row + 1);
    else if (key === 'ArrowUp') nextRow = Math.max(0, row - 1);
    else return false;
    const nextKey = `${ROWS[nextRow].voice}-${nextCol}`;
    setFocusKey(nextKey);
    document.getElementById(`drum-${nextKey}`)?.focus();
    return true;
  };

  return (
    <section className="mb-8" aria-labelledby="drum-grid-title">
      <h2 id="drum-grid-title" className="text-lg font-semibold text-zinc-50">鼓組</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
        16 步。打開的格子會在那一步出聲。方向鍵移動，空白鍵或 Enter 切換。節拍器只在每拍的第一個十六分音符響。
      </p>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <button
          type="button"
          aria-pressed={playing}
          onClick={() => setPlaying((current) => !current)}
          className="rounded-full bg-[#ff7447] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ff8b63]"
        >
          {playing ? '停止鼓組' : '播放鼓組'}
        </button>
        <label className="text-xs text-zinc-400">
          BPM {pattern.bpm}
          <input
            type="range"
            min={40}
            max={200}
            step={1}
            value={pattern.bpm}
            aria-label="鼓組速度 BPM"
            onChange={(event) => {
              const bpm = Number(event.target.value);
              setPattern((current) => ({ ...current, bpm }));
            }}
            className="mt-2 block w-40 accent-[#ff7447]"
          />
        </label>
        <label className="inline-flex items-center gap-2 text-sm text-zinc-300">
          <input
            type="checkbox"
            checked={pattern.metronome}
            onChange={(event) => {
              const metronome = event.target.checked;
              setPattern((current) => ({ ...current, metronome }));
            }}
          />
          節拍器
        </label>
      </div>
      {playing && reduceMotion && (
        <p className="mt-3 text-xs text-zinc-400">播放中。減少動態時不顯示跑動的拍點。</p>
      )}
      <div className="mt-4 overflow-x-auto" role="group" aria-label="16 步鼓組">
        {ROWS.map((row, rowIndex) => (
          <div key={row.voice} className="mt-1 flex items-center gap-1">
            <span className="w-14 shrink-0 text-xs text-zinc-400">{row.label}</span>
            {pattern.steps.map((step, index) => {
              const on = step[row.voice];
              const current = playing && !reduceMotion && playhead === index;
              return (
                <button
                  key={`${row.voice}-${index}`}
                  id={`drum-${row.voice}-${index}`}
                  type="button"
                  aria-pressed={on}
                  aria-current={current ? 'step' : undefined}
                  aria-label={`${row.label} 第 ${index + 1} 步${current ? '，目前' : ''}`}
                  tabIndex={focusKey === `${row.voice}-${index}` ? 0 : -1}
                  onClick={() => toggleCell(row.voice, index)}
                  onKeyDown={(event) => {
                    if (moveFocus(rowIndex, index, event.key)) event.preventDefault();
                  }}
                  onFocus={() => setFocusKey(`${row.voice}-${index}`)}
                  className={`h-8 w-8 shrink-0 rounded-md border text-[10px] motion-reduce:transition-none ${
                    on
                      ? 'border-[#ff7447] bg-[#ff7447] text-white'
                      : 'border-[#2a201c] bg-[#14100f] text-zinc-500'
                  } ${current ? 'outline outline-2 outline-offset-1 outline-[#ffb199]' : ''}`}
                >
                  {index + 1}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </section>
  );
}
