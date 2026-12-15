'use client';

import { useState } from 'react';
import { panPosition } from '@/lib/audio/stage';
import { useAudioEngine } from './useAudioEngine';

export default function PanStage() {
  const { engine } = useAudioEngine();
  const [pan, setPan] = useState(0);
  const point = panPosition(pan);
  const across = (point.x + 1) / 2;

  return (
    <section className="mb-8">
      <h2 className="text-lg font-semibold text-zinc-50">3D 定位</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
        用 PannerNode 把一個三角波放在左右。滑桿只改左右，高度是 0，深度是 0.4。掃過會從這一側移到另一側。
      </p>
      <div className="relative mt-4 h-16 rounded-xl border border-[#2a201c] bg-[#0d0a09]">
        <span
          aria-hidden="true"
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#ff7447]"
          style={{ left: `calc(12px + (100% - 24px) * ${across})` }}
        />
        <span className="absolute bottom-2 left-3 text-[10px] text-zinc-500">左</span>
        <span className="absolute right-3 bottom-2 text-[10px] text-zinc-500">右</span>
      </div>
      <label className="mt-4 block text-xs text-zinc-400">
        左右 {point.x.toFixed(2)}
        <input
          type="range"
          min={-1}
          max={1}
          step={0.01}
          value={pan}
          aria-label="左右位置"
          onChange={(event) => setPan(Number(event.target.value))}
          className="mt-2 w-full accent-[#ff7447]"
        />
      </label>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => engine.playAtPan(440, pan, false)}
          className="rounded-full bg-[#ff7447] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ff8b63]"
        >
          在這裡播放
        </button>
        <button
          type="button"
          onClick={() => engine.playAtPan(440, pan, true)}
          className="rounded-full border border-[#3a302c] px-4 py-2 text-sm font-semibold text-zinc-100 hover:border-[#ff7447]"
        >
          掃到另一側
        </button>
      </div>
    </section>
  );
}
