'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { loadAudioEngine } from '@/lib/audio/loadEngine';
import { claimSpeech, isCurrentSpeech } from '@/lib/audio/speechSession';
import {
  articleSpeechText,
  clampSpeechRate,
  pickChineseVoice,
  rankChineseVoices,
  SPEECH_RATES,
  type VoiceLike,
} from '@/lib/audio/speech';

type SpeechStatus = 'idle' | 'speaking' | 'paused' | 'unsupported';

const RATE_LABELS: Record<string, string> = {
  '0.8': '慢',
  '1': '標準',
  '1.2': '稍快',
  '1.4': '快',
};

const selectClass = 'appearance-none rounded-lg border border-[#332721] bg-[#0d0a09] bg-[length:12px_8px] bg-[position:right_18px_center] bg-no-repeat py-1 pr-10 pl-2 text-xs text-zinc-100 outline-none focus:border-[#ff7447]';

const chevron = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='%23a1a1aa' d='M1 1.5 6 6.5 11 1.5'/%3E%3C/svg%3E")`;

export default function ListenArticle({ title, summary }: { title: string; summary: string }) {
  const text = useMemo(() => articleSpeechText(title, summary), [title, summary]);
  const [voices, setVoices] = useState<VoiceLike[]>([]);
  const [voiceURI, setVoiceURI] = useState<string>('');
  const [rate, setRate] = useState<number>(1);
  const [status, setStatus] = useState<SpeechStatus>('idle');
  const owned = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      return;
    }

    const synth = window.speechSynthesis;
    const load = () => {
      const ranked = rankChineseVoices(synth.getVoices());
      setVoices(ranked);
      setVoiceURI((current) => current || pickChineseVoice(ranked)?.voiceURI || '');
    };

    load();
    synth.addEventListener('voiceschanged', load);
    return () => synth.removeEventListener('voiceschanged', load);
  }, []);

  useEffect(() => () => {
    if (owned.current !== null && isCurrentSpeech(owned.current)) {
      void loadAudioEngine().then((engine) => engine.setNarrationDuck(false));
    }
  }, []);

  if (!text) return null;

  const speak = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      setStatus('unsupported');
      return;
    }

    const synth = window.speechSynthesis;
    const duck = (on: boolean) => {
      void loadAudioEngine().then((engine) => {
        if (on) engine.unlock();
        engine.setNarrationDuck(on);
      });
    };
    if (status === 'paused') {
      synth.resume();
      duck(true);
      setStatus('speaking');
      return;
    }
    if (status === 'speaking') {
      synth.pause();
      duck(false);
      setStatus('paused');
      return;
    }

    const mine = claimSpeech();
    owned.current = mine;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = pickChineseVoice(voices, voiceURI);
    utterance.lang = voice?.lang || 'zh-TW';
    utterance.rate = clampSpeechRate(rate);
    const nativeVoice = synth.getVoices().find((item) => item.voiceURI === voice?.voiceURI);
    if (nativeVoice) utterance.voice = nativeVoice;
    const release = () => {
      if (isCurrentSpeech(mine)) duck(false);
      setStatus('idle');
    };
    utterance.onend = release;
    utterance.onerror = release;
    duck(true);
    setStatus('speaking');
    synth.speak(utterance);
  };

  const stop = () => {
    claimSpeech();
    window.speechSynthesis?.cancel();
    void loadAudioEngine().then((engine) => engine.setNarrationDuck(false));
    setStatus('idle');
  };

  const actionLabel = status === 'speaking' ? '暫停' : status === 'paused' ? '繼續' : '聽新聞';

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={speak}
        className="inline-flex items-center text-xs font-medium text-zinc-400 hover:text-[#ff7447]"
      >
        {actionLabel}
      </button>
      {status === 'speaking' || status === 'paused' ? (
        <button
          type="button"
          onClick={stop}
          className="inline-flex items-center text-xs font-medium text-zinc-500 hover:text-zinc-200"
        >
          停止
        </button>
      ) : null}
      <label className="inline-flex items-center gap-1 text-xs text-zinc-500">
        語速
        <select
          aria-label="朗讀語速"
          value={String(rate)}
          onChange={(event) => setRate(clampSpeechRate(Number(event.target.value)))}
          className={selectClass}
          style={{ backgroundImage: chevron }}
        >
          {SPEECH_RATES.map((item) => (
            <option key={item} value={item}>
              {RATE_LABELS[String(item)]} {item}
            </option>
          ))}
        </select>
      </label>
      <label className="inline-flex items-center gap-1 text-xs text-zinc-500">
        聲音
        <select
          aria-label="中文聲音"
          value={voiceURI}
          onChange={(event) => setVoiceURI(event.target.value)}
          className={`${selectClass} max-w-40`}
          style={{ backgroundImage: chevron }}
        >
          {voices.length === 0 ? (
            <option value="">瀏覽器中文聲音</option>
          ) : (
            voices.map((voice) => (
              <option key={voice.voiceURI} value={voice.voiceURI}>
                {voice.name}
              </option>
            ))
          )}
        </select>
      </label>
      {status === 'unsupported' && (
        <span className="text-xs text-zinc-500">此瀏覽器沒有內建朗讀</span>
      )}
    </div>
  );
}
