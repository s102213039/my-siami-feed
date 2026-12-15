'use client';

import { useEffect, useMemo, useState } from 'react';
import { planMusic } from '@/lib/audio/generative';
import type { NewsSnippet } from '@/lib/audio/mood';
import { getTaipeiDateKey, getTodayTaipeiDateKey } from '@/lib/dates/taipei';
import { getSupabase } from '@/lib/supabase';
import { useAudioEngine } from './useAudioEngine';

const DENSITY_LABEL = {
  pad: '長音',
  pulse: '弱拍',
  arp: '分解',
} as const;

function categoryName(value: unknown): string | undefined {
  if (Array.isArray(value)) {
    const first = value[0] as { name?: unknown } | undefined;
    return typeof first?.name === 'string' ? first.name : undefined;
  }
  if (value && typeof value === 'object' && 'name' in value) {
    const name = (value as { name?: unknown }).name;
    return typeof name === 'string' ? name : undefined;
  }
  return undefined;
}

export default function GenerativeMusic() {
  const { engine } = useAudioEngine();
  const [items, setItems] = useState<NewsSnippet[] | null>(null);
  const [notice, setNotice] = useState('讀取今天的新聞');
  const [playing, setPlaying] = useState(false);
  const plan = useMemo(() => planMusic(items ?? []), [items]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const supabase = getSupabase();
        const { data, error } = await supabase
          .from('posts')
          .select('title, summary, created_at, categories(name)')
          .eq('type', 'news')
          .order('created_at', { ascending: false })
          .limit(60);

        if (error) throw error;

        const today = getTodayTaipeiDateKey();
        const todayItems: NewsSnippet[] = [];
        for (const row of data ?? []) {
          const createdAt = typeof row.created_at === 'string' ? row.created_at : '';
          const title = typeof row.title === 'string' ? row.title : '';
          if (!createdAt || !title || getTaipeiDateKey(createdAt) !== today) continue;
          todayItems.push({
            title,
            summary: typeof row.summary === 'string' ? row.summary : '',
            categoryName: categoryName(row.categories),
          });
        }

        if (cancelled) return;
        setItems(todayItems);
        setNotice(todayItems.length === 0
          ? '今天還沒有新聞，先用較慢的中性循環。'
          : `已讀今天 ${todayItems.length} 則新聞。有金融相關文章時，情緒與節奏只看那些文章。`);
      } catch {
        if (cancelled) return;
        setItems([]);
        setNotice('讀不到新聞，改以 0 則文章播放中性循環。');
      }
    };

    void load();
    return () => {
      cancelled = true;
      engine.stopLoop();
    };
  }, [engine]);

  const play = () => {
    engine.startLoop(plan.notes, plan.loopMs);
    setPlaying(true);
  };

  const stop = () => {
    engine.stopLoop();
    setPlaying(false);
  };

  return (
    <section className="mt-8 rounded-2xl border border-[#2a201c] bg-[#14100f] p-4">
      <h2 className="text-lg font-semibold text-zinc-50">當天新聞的生成音樂</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-400">
        情緒決定和弦，文章數量決定速度與節奏。全部用 Web Audio 合成，不呼叫外部模型。
      </p>
      <p className="mt-3 text-sm text-zinc-200">
        {plan.mood.label} · 分數 {plan.mood.score} · {plan.bpm} BPM · {DENSITY_LABEL[plan.density]}
      </p>
      <p className="mt-1 text-sm text-zinc-400">
        和弦 {plan.chordNames.join(' - ')} · 金融 {plan.mood.financeCount} 則 / 全部 {plan.mood.articleCount} 則
      </p>
      <p className="mt-2 text-xs leading-5 text-zinc-500">{notice}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={play}
          disabled={items === null}
          className="rounded-full bg-[#ff7447] px-4 py-2 text-sm font-semibold text-white hover:bg-[#ff8b63] disabled:opacity-50"
        >
          {playing ? '重播這段循環' : '播放循環'}
        </button>
        <button
          type="button"
          onClick={stop}
          className="text-sm text-zinc-400 hover:text-zinc-100"
        >
          停止
        </button>
      </div>
    </section>
  );
}
