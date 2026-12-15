'use client';

import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { loadAudioEngine } from '@/lib/audio/loadEngine';
import {
  AUDIO_STORAGE_KEY,
  defaultAudioSettings,
  parseAudioSettings,
  serializeAudioSettings,
  type AudioSettings,
} from '@/lib/audio/settings';

interface AudioView extends AudioSettings {
  reducedMotion: boolean;
}

const SERVER_VIEW: AudioView = { ...defaultAudioSettings(), reducedMotion: false };

let cache: AudioView = SERVER_VIEW;
let cacheKey = '';

function readView(): AudioView {
  let settings = defaultAudioSettings();
  let reducedMotion = false;
  try {
    settings = parseAudioSettings(window.localStorage.getItem(AUDIO_STORAGE_KEY));
    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    settings = defaultAudioSettings();
  }
  const key = `${settings.muted}:${settings.siteMuted}:${settings.volume}:${settings.ambient}:${reducedMotion}`;
  if (cacheKey === key) return cache;
  cacheKey = key;
  cache = { ...settings, reducedMotion };
  return cache;
}

function subscribe(onChange: () => void) {
  window.addEventListener('siami-audio-settings', onChange);
  window.addEventListener('storage', onChange);
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', onChange);
  return () => {
    window.removeEventListener('siami-audio-settings', onChange);
    window.removeEventListener('storage', onChange);
    media.removeEventListener('change', onChange);
  };
}

function publish(settings: AudioSettings) {
  try {
    window.localStorage.setItem(AUDIO_STORAGE_KEY, serializeAudioSettings(settings));
  } catch {
    // The engine still keeps the choice for this page view.
  }
  window.dispatchEvent(new Event('siami-audio-settings'));
  void loadAudioEngine().then((engine) => {
    engine.setMuted(settings.muted);
    engine.setSiteMuted(settings.siteMuted);
    engine.setVolume(settings.volume);
    engine.setAmbient(settings.ambient);
  });
}

export default function SoundToggle() {
  const view = useSyncExternalStore(subscribe, readView, () => SERVER_VIEW);
  const [open, setOpen] = useState(false);
  const ambientBlocked = view.muted || view.reducedMotion;

  return (
    <div className="fixed right-4 bottom-4 z-40 flex flex-col items-end gap-2">
      {open && (
        <div id="audio-settings" className="w-64 rounded-2xl border border-[#2a201c] bg-[#14100f] p-3 text-zinc-100 shadow-[0_18px_60px_rgba(0,0,0,0.35)]">
          <p className="text-sm font-semibold text-zinc-50">音訊設定</p>
          <p className="mt-1 text-xs leading-5 text-zinc-500">
            選擇存在這台瀏覽器。全站靜音會把提示和實驗室試聽一起關掉。
          </p>
          <label className="mt-3 flex items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              aria-label="音效開關"
              checked={!view.muted}
              onChange={(event) => publish({ ...view, muted: !event.target.checked })}
            />
            音效開關
          </label>
          <label className="mt-3 flex items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              aria-label="全站靜音"
              checked={view.siteMuted}
              onChange={(event) => publish({ ...view, siteMuted: event.target.checked })}
            />
            全站靜音
          </label>
          <label className="mt-3 block text-xs text-zinc-400" htmlFor="feed-volume">
            主音量 {Math.round(view.volume * 100)}%
            <input
              id="feed-volume"
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={view.volume}
              onChange={(event) => publish({ ...view, volume: Number(event.target.value) })}
              className="mt-2 w-full accent-[#ff7447]"
            />
          </label>
          <label className="mt-3 flex items-center gap-2 text-xs text-zinc-300">
            <input
              type="checkbox"
              checked={view.ambient}
              disabled={ambientBlocked}
              onChange={(event) => publish({ ...view, ambient: event.target.checked })}
            />
            輕柔環境音
          </label>
          {view.reducedMotion && (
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
            const muted = !view.muted;
            publish({ ...view, muted });
            if (!muted) {
              void loadAudioEngine().then((engine) => engine.playCue('click'));
            }
          }}
          aria-pressed={!view.muted}
          className="rounded-full border border-[#332721] bg-[#14100f] px-3 py-2 text-xs font-semibold text-zinc-100 shadow-[0_10px_30px_rgba(0,0,0,0.28)] transition hover:border-[#ff7447]/60"
        >
          音效 {view.muted ? '關' : '開'}
        </button>
        <button
          type="button"
          onClick={() => setOpen((current) => !current)}
          aria-expanded={open}
          aria-controls="audio-settings"
          className="rounded-full border border-[#332721] bg-[#14100f] px-3 py-2 text-xs font-medium text-zinc-400 shadow-[0_10px_30px_rgba(0,0,0,0.28)] transition hover:text-zinc-100"
        >
          設定
        </button>
      </div>
    </div>
  );
}
