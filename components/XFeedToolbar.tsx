'use client';

import React from 'react';

type XSort = 'latest' | 'hot';
type XRange = '24h' | '7d' | 'all';

const selectClass = 'w-full appearance-none rounded-xl border border-[#332721] bg-[#0d0a09] bg-[length:12px_8px] bg-[position:right_18px_center] bg-no-repeat px-4 py-3 pr-10 text-sm text-zinc-100 outline-none focus:border-[#ff7447] focus:ring-2 focus:ring-[#ff7447]/20';
const selectStyle = {
  backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath fill='%23a1a1aa' d='M1 1l5 5 5-5'/%3E%3C/svg%3E\")",
};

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
          <h2 className="text-lg font-semibold text-zinc-50">即時 X</h2>
          <p className="mt-1 text-xs text-zinc-500">
            {updatedLabel
              ? `最後更新時間 ${updatedLabel}（台北時間）`
              : '尚無更新時間。外部排程約每 30 分鐘寫入一次。'}
            {live ? ' 即時更新已連線。' : ' 即時更新未連線。'}
          </p>
          <p className="mt-1 text-xs text-zinc-500">鍵盤：j、k 移動，o 開啟，s 收藏，? 說明</p>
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
              className={`rounded-full px-4 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447] ${
                sort === value
                  ? 'bg-[#ff7447] text-white'
                  : 'border border-[#332721] bg-[#14100f] text-zinc-300 hover:border-[#ff7447]/50'
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={onExport}
            className="rounded-full border border-[#332721] px-4 py-2 text-sm text-zinc-300 hover:border-[#ff7447]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]"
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
            className="w-full rounded-xl border border-[#332721] bg-[#0d0a09] px-4 py-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-[#ff7447] focus:ring-2 focus:ring-[#ff7447]/20"
          />
          <label className="mt-2 flex items-center gap-2 text-xs text-zinc-400">
            <input
              type="checkbox"
              checked={followedOnly}
              onChange={(event) => onFollowedOnly(event.target.checked)}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]"
            />
            只看我追蹤的作者
          </label>
          <label className="mt-2 flex items-center gap-2 text-xs text-zinc-400">
            <input
              type="checkbox"
              checked={savedOnly}
              onChange={(event) => onSavedOnly(event.target.checked)}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]"
            />
            我的收藏
          </label>
        </div>
        <div>
          <label className="sr-only" htmlFor="x-topic">主題</label>
          <select
            id="x-topic"
            value={topic}
            onChange={(event) => onTopic(event.target.value)}
            className={selectClass}
            style={selectStyle}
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
            style={selectStyle}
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
