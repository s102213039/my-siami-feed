'use client';

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Headphones, Square } from 'lucide-react';
import { loadAudioEngine } from '@/lib/audio/loadEngine';
import { narrationIndexAfter, narrationQueue, type ReadableArticle } from '@/lib/audio/playlist';
import { clampSpeechRate, pickChineseVoice, rankChineseVoices } from '@/lib/audio/speech';
import {
  readSpeechPrefs,
  serverSpeechPrefs,
  subscribeSpeechPrefs,
} from '@/lib/audio/speechPrefs';
import { claimSpeech, isCurrentSpeech } from '@/lib/audio/speechSession';

export default function NarrationPlaylist({ articles }: { articles: readonly ReadableArticle[] }) {
  const queue = useMemo(() => narrationQueue(articles), [articles]);
  const prefs = useSyncExternalStore(subscribeSpeechPrefs, readSpeechPrefs, serverSpeechPrefs);
  const [index, setIndex] = useState<number | null>(null);
  const [unsupported, setUnsupported] = useState(false);
  const owned = useRef<number | null>(null);
  const prefsRef = useRef(prefs);
  const titles = useMemo(() => new Map(articles.map((article) => [article.id, article.title])), [articles]);

  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  useEffect(() => () => {
    if (owned.current !== null && isCurrentSpeech(owned.current)) {
      window.speechSynthesis?.cancel();
      void loadAudioEngine().then((engine) => engine.setNarrationDuck(false));
    }
  }, []);

  const stop = () => {
    claimSpeech();
    owned.current = null;
    window.speechSynthesis?.cancel();
    void loadAudioEngine().then((engine) => engine.setNarrationDuck(false));
    setIndex(null);
  };

  const start = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      setUnsupported(true);
      return;
    }
    if (index !== null) {
      stop();
      return;
    }
    if (queue.length === 0) return;
    const synth = window.speechSynthesis;
    const token = claimSpeech();
    owned.current = token;
    let replacing = false;
    void loadAudioEngine().then((engine) => {
      if (!isCurrentSpeech(token)) return;
      engine.unlock();
      engine.setNarrationDuck(true);
      const speakAt = (startIndex: number) => {
        const cue = queue[startIndex];
        if (!cue || !isCurrentSpeech(token)) return;
        const utterance = new SpeechSynthesisUtterance(cue.text);
        const currentPrefs = prefsRef.current;
        const voice = pickChineseVoice(rankChineseVoices(synth.getVoices()), currentPrefs.voiceURI);
        utterance.lang = voice?.lang || 'zh-TW';
        utterance.rate = clampSpeechRate(currentPrefs.rate);
        const nativeVoice = synth.getVoices().find((item) => item.voiceURI === voice?.voiceURI);
        if (nativeVoice) utterance.voice = nativeVoice;
        utterance.onend = () => {
          if (replacing) return;
          if (!isCurrentSpeech(token)) {
            setIndex(null);
            return;
          }
          const next = narrationIndexAfter(startIndex, queue.length);
          if (next === null) {
            engine.setNarrationDuck(false);
            owned.current = null;
            setIndex(null);
            return;
          }
          setIndex(next);
          speakAt(next);
        };
        utterance.onerror = () => {
          if (replacing) return;
          if (isCurrentSpeech(token)) engine.setNarrationDuck(false);
          owned.current = null;
          setIndex(null);
        };
        setIndex(startIndex);
        replacing = true;
        synth.cancel();
        replacing = false;
        synth.speak(utterance);
      };
      speakAt(0);
    });
  };

  const current = index === null ? null : queue[index];
  const title = current ? titles.get(current.id) : '';
  const isPlaying = index !== null;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={start}
        disabled={queue.length === 0}
        aria-pressed={isPlaying}
        className={`inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50 ${
          isPlaying
            ? 'border-accent bg-accent-fill text-on-accent'
            : 'border-line/60 bg-elevated text-ink hover:border-accent hover:text-accent'
        }`}
      >
        {isPlaying ? <Square size={12} aria-hidden="true" /> : <Headphones size={14} aria-hidden="true" />}
        <span>{isPlaying ? '停止連播' : '連播新聞'}</span>
      </button>
      {title && (
        <p className="max-w-xs truncate text-xs text-muted sm:max-w-sm" aria-live="polite">
          朗讀中：{title}
          {queue.length > 1 ? `（${(index ?? 0) + 1}/${queue.length}）` : ''}
        </p>
      )}
      {unsupported && <span className="text-xs text-muted">此瀏覽器沒有內建朗讀</span>}
    </div>
  );
}
