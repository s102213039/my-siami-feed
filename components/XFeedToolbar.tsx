'use client';

import React from 'react';

type XSort = 'latest' | 'hot';
type XRange = '24h' | '7d' | 'all';

const selectClass =
  'select-field w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/20';

export default function XFeedToolbar({
  updatedLabel,
  live,
  announcement,
  sort,
  onSort,
  onExport,
  query,
  onQuery,
  followedOnly,
  onFollowedOnly,
  savedOnly = false,
  onSavedOnly = () => undefined,
  topic,
  onTopic,
  range,
  onRange,
}: {
  updatedLabel: string | null;
  live: boolean;
  announcement: string;
  sort: XSort;
  onSort: (sort: XSort) => void;
  onExport: () => void;
  query: string;
  onQuery: (value: string) => void;
  followedOnly: boolean;
  onFollowedOnly: (value: boolean) => void;
  savedOnly?: boolean;
  onSavedOnly?: (value: boolean) => void;
  topic: string;
  onTopic: (value: string) => void;
  range: XRange;
  onRange: (value: XRange) => void;
}) {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">即時 X</h2>
          <p className="mt-1 text-xs text-muted">
            {updatedLabel
              ? `最後更新時間 ${updatedLabel}（台北時間）`
              : '尚無更新時間。外部排程約每 30 分鐘寫入一次。'}
            {live ? ' 即時更新已連線。' : ' 即時更新未連線。'}
          </p>
          <p className="mt-1 text-xs text-muted">鍵盤：j、k 移動，o 開啟，s 收藏，? 說明</p>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="排序">
          {([
            ['latest', 'AI 最新'],
            ['hot', 'AI 熱門'],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={sort === value}
              onClick={() => onSort(value)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
                sort === value
                  ? 'bg-accent-fill text-on-accent'
                  : 'border border-line bg-surface text-ink hover:border-accent hover:text-accent'
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={onExport}
            className="rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink transition hover:border-accent hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          >
            匯出 Markdown
          </button>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{announcement}</p>
      <div className="mb-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_200px_160px]">
        <div>
          <label className="sr-only" htmlFor="x-search">搜尋貼文</label>
          <input
            id="x-search"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            placeholder="搜尋內文或作者"
            className="w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                checked={followedOnly}
                onChange={(event) => onFollowedOnly(event.target.checked)}
                className="accent-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
              只看我追蹤的作者
            </label>
            <label className="flex items-center gap-2 text-xs text-muted">
              <input
                type="checkbox"
                checked={savedOnly}
                onChange={(event) => onSavedOnly(event.target.checked)}
                className="accent-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
              />
              我的收藏
            </label>
          </div>
        </div>
        <div>
          <label className="sr-only" htmlFor="x-topic">主題</label>
          <select
            id="x-topic"
            value={topic}
            onChange={(event) => onTopic(event.target.value)}
            className={selectClass}
          >
            <option value="all">全部主題</option>
            <option value="ai-latest">主題 ai-latest</option>
            <option value="ai-trending">主題 ai-trending</option>
          </select>
        </div>
        <div>
          <label className="sr-only" htmlFor="x-range">時間範圍</label>
          <select
            id="x-range"
            value={range}
            onChange={(event) => onRange(event.target.value as XRange)}
            className={selectClass}
          >
            <option value="all">全部時間</option>
            <option value="24h">24 小時</option>
            <option value="7d">7 天</option>
          </select>
        </div>
      </div>
    </>
  );
}
