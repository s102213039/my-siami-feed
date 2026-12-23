'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Pause, Play, Square, Volume2 } from 'lucide-react';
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
import {
  readSpeechPrefs,
  serverSpeechPrefs,
  subscribeSpeechPrefs,
  writeSpeechRate,
} from '@/lib/audio/speechPrefs';

type SpeechStatus = 'idle' | 'speaking' | 'paused' | 'unsupported';

export default function ListenArticle({ title, summary }: { title: string; summary: string }) {
  const text = useMemo(() => articleSpeechText(title, summary), [title, summary]);
  const prefs = useSyncExternalStore(subscribeSpeechPrefs, readSpeechPrefs, serverSpeechPrefs);
  const [voices, setVoices] = useState<VoiceLike[]>([]);
  const [status, setStatus] = useState<SpeechStatus>('idle');
  const owned = useRef<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      return;
    }

    const synth = window.speechSynthesis;
    const load = () => {
      setVoices(rankChineseVoices(synth.getVoices()));
    };

    load();
    synth.addEventListener('voiceschanged', load);
    return () => synth.removeEventListener('voiceschanged', load);
  }, []);

  useEffect(() => () => {
    if (owned.current !== null && isCurrentSpeech(owned.current)) {
      window.speechSynthesis?.cancel();
      void loadAudioEngine().then((engine) => engine.setNarrationDuck(false));
    }
  }, []);

  if (!text) return null;

  const startUtterance = (overrideRate?: number) => {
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

    const mine = claimSpeech();
    owned.current = mine;
    synth.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const availableVoices = voices.length > 0 ? voices : rankChineseVoices(synth.getVoices());
    const voice = pickChineseVoice(availableVoices, prefs.voiceURI);
    utterance.lang = voice?.lang || 'zh-TW';
    utterance.rate = clampSpeechRate(overrideRate ?? prefs.rate);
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

    startUtterance();
  };

  const stop = () => {
    claimSpeech();
    window.speechSynthesis?.cancel();
    void loadAudioEngine().then((engine) => engine.setNarrationDuck(false));
    setStatus('idle');
  };

  const cycleRate = () => {
    const currentIndex = SPEECH_RATES.indexOf(prefs.rate as (typeof SPEECH_RATES)[number]);
    const nextRate = SPEECH_RATES[(currentIndex + 1) % SPEECH_RATES.length] ?? 1;
    writeSpeechRate(nextRate);
    if (status === 'speaking' || status === 'paused') {
      startUtterance(nextRate);
    }
  };

  const isActive = status === 'speaking' || status === 'paused';
  const actionLabel = status === 'speaking' ? '暫停' : status === 'paused' ? '繼續' : '聽新聞';

  return (
    <div className="inline-flex flex-wrap items-center gap-1">
      <button
        type="button"
        onClick={speak}
        aria-pressed={isActive}
        className={`inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
          isActive
            ? 'bg-elevated text-accent'
            : 'text-muted hover:bg-elevated hover:text-accent'
        }`}
      >
        {status === 'speaking' ? (
          <Pause size={13} aria-hidden="true" />
        ) : status === 'paused' ? (
          <Play size={13} aria-hidden="true" />
        ) : (
          <Volume2 size={13} aria-hidden="true" />
        )}
        <span>{actionLabel}</span>
      </button>

      {isActive && (
        <div className="inline-flex items-center gap-1 rounded-md border border-line/50 bg-elevated px-1.5 py-0.5">
          <button
            type="button"
            onClick={cycleRate}
            aria-label={`切換朗讀語速，目前 ${prefs.rate} 倍`}
            className="rounded px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-ink hover:text-accent"
          >
            {prefs.rate}x
          </button>
          <button
            type="button"
            onClick={stop}
            aria-label="停止朗讀"
            className="inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[11px] font-medium text-muted hover:text-ink"
          >
            <Square size={10} aria-hidden="true" />
            <span>停止</span>
          </button>
        </div>
      )}

      {status === 'unsupported' && (
        <span className="text-[11px] text-muted">此瀏覽器不支援朗讀</span>
      )}
    </div>
  );
}
