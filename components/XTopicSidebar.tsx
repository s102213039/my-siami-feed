'use client';

import React, { useMemo } from 'react';
import type { XPost } from '@/lib/types';
import { hourlyCounts, rankTopics } from '@/lib/x/topics.mjs';

export function XFeedSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      {[0, 1, 2].map((item) => (
        <div key={item} className="animate-pulse rounded-2xl border border-line/60 bg-surface p-5">
          <div className="flex gap-3">
            <div className="h-10 w-10 rounded-full bg-elevated" />
            <div className="flex-1 space-y-3">
              <div className="h-3 w-28 rounded bg-elevated" />
              <div className="h-3 w-full rounded bg-elevated" />
              <div className="h-3 w-2/3 rounded bg-elevated" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function HourlyBars({ posts }: { posts: XPost[] }) {
  const buckets = useMemo(() => hourlyCounts(posts), [posts]);
  const max = Math.max(1, ...buckets.map((bucket) => bucket.count));
  const width = 200;
  const height = 44;
  const gap = 3;
  const barWidth = (width - gap * (buckets.length - 1)) / buckets.length;

  return (
    <svg role="img" aria-label="最近 12 小時貼文量" viewBox={`0 0 ${width} ${height + 16}`} className="h-14 w-full max-w-[260px]">
      {buckets.map((bucket, index) => {
        const barHeight = bucket.count === 0 ? 0 : Math.max(2, (bucket.count / max) * height);
        const x = index * (barWidth + gap);
        return (
          <g key={bucket.start}>
            <rect
              x={x}
              y={height - barHeight}
              width={barWidth}
              height={barHeight}
              rx="1"
              fill="var(--accent)"
            />
            <text x={x + barWidth / 2} y={height + 12} textAnchor="middle" fill="var(--muted)" fontSize="8">
              {index % 3 === 0 ? bucket.label : ''}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function XTopicSidebar({
  posts,
  activeQuery,
  onPick,
}: {
  posts: XPost[];
  activeQuery: string;
  onPick: (label: string) => void;
}) {
  const topics = useMemo(() => rankTopics(posts), [posts]);

  return (
    <section aria-label="熱門話題與貼文量" className="mb-5 flex flex-col gap-3 border-b border-line/60 pb-4 lg:flex-row lg:items-center lg:justify-between">
      <div className="min-w-0 flex-1">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">熱門話題</h3>
        {topics.length === 0 ? (
          <p className="mt-1.5 text-xs text-muted">目前的貼文裡還沒有可抽出的話題。</p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {topics.map((topic) => {
              const selected = activeQuery.trim().toLowerCase() === topic.label.toLowerCase();
              return (
                <li key={topic.key}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onPick(topic.label)}
                    className={`rounded-full px-3 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      selected
                        ? 'bg-accent-fill text-on-accent'
                        : 'bg-elevated text-ink hover:text-accent'
                    }`}
                  >
                    {topic.label}
                    <span className="sr-only">，出現 {topic.count} 次</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className="shrink-0">
        <h3 className="mb-1 text-xs font-semibold uppercase tracking-wider text-muted">每小時貼文量</h3>
        <HourlyBars posts={posts} />
      </div>
    </section>
  );
}
