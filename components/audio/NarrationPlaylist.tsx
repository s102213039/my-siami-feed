'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { loadAudioEngine } from '@/lib/audio/loadEngine';
import { narrationIndexAfter, narrationQueue, type ReadableArticle } from '@/lib/audio/playlist';
import { pickChineseVoice, rankChineseVoices } from '@/lib/audio/speech';
import { claimSpeech, isCurrentSpeech } from '@/lib/audio/speechSession';

export default function NarrationPlaylist({ articles }: { articles: readonly ReadableArticle[] }) {
  const queue = useMemo(() => narrationQueue(articles), [articles]);
  const [index, setIndex] = useState<number | null>(null);
  const [unsupported, setUnsupported] = useState(false);
  const owned = useRef<number | null>(null);
  const titles = useMemo(() => new Map(articles.map((article) => [article.id, article.title])), [articles]);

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
        const voice = pickChineseVoice(rankChineseVoices(synth.getVoices()));
        utterance.lang = voice?.lang || 'zh-TW';
        utterance.rate = 1;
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

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={start}
        disabled={queue.length === 0}
        aria-pressed={index !== null}
        className="rounded-full border border-[#3a302c] px-4 py-2 text-sm font-semibold text-zinc-100 hover:border-[#ff7447] disabled:opacity-50"
      >
        {index === null ? '連播新聞' : '停止連播'}
      </button>
      {queue.length === 0 && <span className="text-xs text-zinc-500">目前沒有可朗讀的文章</span>}
      {title && (
        <p className="text-sm text-zinc-300" aria-live="polite">
          正在朗讀：{title}
          {queue.length > 1 ? `（${(index ?? 0) + 1}/${queue.length}）` : ''}
        </p>
      )}
      {unsupported && <span className="text-xs text-zinc-500">此瀏覽器沒有內建朗讀</span>}
    </div>
  );
}
