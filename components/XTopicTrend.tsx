'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { getSupabase } from '@/lib/supabase';
import { TREND_TOPICS, topicTrend } from '@/lib/x/topicTrend.mjs';
import { MUTE_EVENT, MUTE_STORAGE_KEY, emptyMutes, isMuted, parseMutes } from '@/lib/x/mute.mjs';

const COLORS = {
  'ai-latest': 'var(--accent)',
  'ai-trending': 'var(--down)',
};

const LABELS = {
  'ai-latest': 'AI 最新',
  'ai-trending': 'AI 熱門',
};

function polyline(counts: number[], width: number, height: number, max: number) {
  if (counts.length === 0) return '';
  return counts.map((count, index) => {
    const x = counts.length === 1 ? 0 : (index / (counts.length - 1)) * width;
    const y = height - (count / max) * height;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
}

export default function XTopicTrend() {
  const [posts, setPosts] = useState<Array<{ topic?: string | null; created_at?: string | null; kind?: string | null; author_username?: string | null; author_name?: string | null; text?: string | null }>>([]);
  const [mutes, setMutes] = useState<{ authors: string[]; keywords: string[] }>(emptyMutes());

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const supabase = getSupabase();
      const since = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
      void supabase
        .from('x_posts')
        .select('topic, created_at, kind, author_username, author_name, text')
        .eq('kind', 'post')
        .gte('created_at', since)
        .limit(1000)
        .then(({ data }) => {
          if (!cancelled) setPosts(data ?? []);
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    const read = () => setMutes(parseMutes(window.localStorage.getItem(MUTE_STORAGE_KEY)));
    const timer = window.setTimeout(read, 0);
    window.addEventListener(MUTE_EVENT, read);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(MUTE_EVENT, read);
    };
  }, []);

  const trend = useMemo(() => topicTrend(posts.filter((post) => !isMuted(mutes, post))), [mutes, posts]);
  const max = Math.max(1, ...TREND_TOPICS.flatMap((topic) => trend.series[topic] ?? []));
  const width = 480;
  const height = 88;

  return (
    <section className="mb-6" aria-label="走勢">
      <h2 className="mb-1 text-base font-semibold text-ink">走勢</h2>
      <p className="mb-3 text-xs text-muted">過去 48 小時，每小時的主題貼文數。</p>
      <svg role="img" aria-label="過去 48 小時各主題每小時貼文數" viewBox={`0 0 ${width} ${height + 16}`} className="w-full">
        {TREND_TOPICS.map((topic) => (
          <polyline
            key={topic}
            fill="none"
            stroke={COLORS[topic as keyof typeof COLORS]}
            strokeWidth="2"
            points={polyline(trend.series[topic] ?? [], width, height, max)}
          />
        ))}
      </svg>
      <ul className="mt-2 flex gap-4 text-xs text-muted">
        {TREND_TOPICS.map((topic) => (
          <li key={topic} className="flex items-center gap-2">
            <span className="inline-block h-2 w-4 rounded-sm" style={{ backgroundColor: COLORS[topic as keyof typeof COLORS] }} />
            {LABELS[topic as keyof typeof LABELS]}
          </li>
        ))}
      </ul>
    </section>
  );
}
