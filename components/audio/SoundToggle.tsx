'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAudioEngine } from './useAudioEngine';

export default function SoundToggle() {
  const { engine, snapshot } = useAudioEngine();
  const [open, setOpen] = useState(false);
  const ambientBlocked = snapshot.muted || snapshot.reducedMotion;

  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-2">
      {open && (
        <div className="w-64 rounded-2xl border border-[#2a201c] bg-[#14100f] p-3 text-zinc-100 shadow-[0_18px_60px_rgba(0,0,0,0.35)]">
          <p className="text-sm font-semibold text-zinc-50">音效</p>
          <p className="mt-1 text-xs leading-5 text-zinc-500">
            預設關閉，選擇只存在這台瀏覽器。這個開關浮在畫面角落，不改動導覽列。
          </p>
          <label className="mt-3 block text-xs text-zinc-400" htmlFor="feed-volume">
            主音量 {Math.round(snapshot.volume * 100)}%
            <input
              id="feed-volume"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={snapshot.volume}
              onChange={(event) => engine.setVolume(Number(event.target.value))}
              className="mt-2 w-full accent-[#ff7447]"
            />
          </label>
          <label className="mt-3 flex items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={snapshot.ambient}
              disabled={ambientBlocked}
              onChange={(event) => engine.setAmbient(event.target.checked)}
            />
            輕柔環境音
          </label>
          {snapshot.reducedMotion && (
            <p className="mt-2 text-xs leading-5 text-zinc-500">
              已配合減少動態，自動提示與環境音暫停。聲音實驗室仍可手動試聽。
            </p>
          )}
          <Link href="/sound-lab" className="mt-3 inline-block text-xs font-medium text-[#ff7447] hover:underline">
            聲音實驗室
          </Link>
        </div>
      )}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            const muted = !snapshot.muted;
            engine.setMuted(muted);
            if (!muted) engine.playCue('click');
          }}
          aria-pressed={!snapshot.muted}
          className="rounded-full border border-[#332721] bg-[#14100f] px-3 py-2 text-xs font-semibold text-zinc-100 shadow-[0_10px_30px_rgba(0,0,0,0.28)] transition hover:border-[#ff7447]/60"
        >
          音效 {snapshot.muted ? '關' : '開'}
        </button>
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          className="rounded-full border border-[#332721] bg-[#14100f] px-3 py-2 text-xs font-medium text-zinc-400 shadow-[0_10px_30px_rgba(0,0,0,0.28)] transition hover:text-zinc-100"
        >
          音量
        </button>
      </div>
    </div>
  );
}
