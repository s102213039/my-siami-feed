'use client';

import React, { useMemo } from 'react';
import type { XPost } from '@/lib/types';
import { hourlyCounts, rankTopics } from '@/lib/x/topics.mjs';

export function XFeedSkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      {[0, 1, 2].map((item) => (
        <div key={item} className="animate-pulse rounded-2xl border border-[#2a201c] bg-[#1b1715] p-5">
          <div className="flex gap-3">
            <div className="h-10 w-10 rounded-full bg-[#2b2420]" />
            <div className="flex-1 space-y-3">
              <div className="h-3 w-28 rounded bg-[#2b2420]" />
              <div className="h-3 w-full rounded bg-[#2b2420]" />
              <div className="h-3 w-2/3 rounded bg-[#2b2420]" />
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
  const height = 64;
  const gap = 3;
  const barWidth = (width - gap * (buckets.length - 1)) / buckets.length;

  return (
    <svg role="img" aria-label="最近 12 小時貼文量" viewBox={`0 0 ${width} ${height + 18}`} className="w-full">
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
              fill="#ff7447"
            />
            <text x={x + barWidth / 2} y={height + 14} textAnchor="middle" fill="#a1a1aa" fontSize="8">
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
    <aside className="mb-6 lg:mb-0">
      <h3 className="text-sm font-semibold text-zinc-50">熱門話題</h3>
      {topics.length === 0 ? (
        <p className="mt-2 text-xs text-zinc-500">目前的貼文裡還沒有可抽出的話題。</p>
      ) : (
        <ul className="mt-3 flex flex-wrap gap-2">
          {topics.map((topic) => {
            const selected = activeQuery.trim().toLowerCase() === topic.label.toLowerCase();
            return (
              <li key={topic.key}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onPick(topic.label)}
                  className={`rounded-full px-3 py-1 text-xs ${
                    selected
                      ? 'bg-[#ff7447] text-white'
                      : 'bg-[#1b1715] text-zinc-300 hover:text-[#ffb199]'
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
      <h3 className="mt-6 text-sm font-semibold text-zinc-50">每小時貼文量</h3>
      <div className="mt-3">
        <HourlyBars posts={posts} />
      </div>
    </aside>
  );
}
