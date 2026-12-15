'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { XPost } from '@/lib/types';
import XPostCard from '@/components/XPostCard';
import {
  createdAfterIso,
  mergeLivePost,
  mergeLiveReply,
  orIlikeFilter,
  pageWindow,
  takePage,
} from '@/lib/x/feedQuery.mjs';

type XSort = 'latest' | 'hot';
type XRange = '24h' | '7d' | 'all';

interface FeedFilters {
  topic: string;
  range: XRange;
  query: string;
  sort: XSort;
}

const POST_COLUMNS = `
  id, kind, parent_id, author_username, author_name, author_avatar_url,
  text, url, created_at, like_count, repost_count, reply_count,
  quote_count, view_count, topic, hot_score, fetched_at
`;

const selectClass = 'w-full appearance-none rounded-xl border border-[#332721] bg-[#0d0a09] bg-[length:12px_8px] bg-[position:right_18px_center] bg-no-repeat px-4 py-3 pr-10 text-sm text-zinc-100 outline-none focus:border-[#ff7447] focus:ring-2 focus:ring-[#ff7447]/20';
const selectStyle = {
  backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath fill='%23a1a1aa' d='M1 1l5 5 5-5'/%3E%3C/svg%3E\")",
};

function asCount(value: unknown) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function asOptionalNumber(value: unknown) {
  if (value == null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function mapRow(row: Record<string, unknown>): XPost {
  return {
    id: String(row.id ?? ''),
    kind: row.kind === 'reply' ? 'reply' : 'post',
    parent_id: row.parent_id ? String(row.parent_id) : null,
    author_username: row.author_username ? String(row.author_username) : null,
    author_name: row.author_name ? String(row.author_name) : null,
    author_avatar_url: row.author_avatar_url ? String(row.author_avatar_url) : null,
    text: String(row.text ?? ''),
    url: row.url ? String(row.url) : null,
    created_at: row.created_at ? String(row.created_at) : null,
    like_count: asCount(row.like_count),
    repost_count: asCount(row.repost_count),
    reply_count: asCount(row.reply_count),
    quote_count: asCount(row.quote_count),
    view_count: asOptionalNumber(row.view_count),
    topic: row.topic ? String(row.topic) : null,
    hot_score: asOptionalNumber(row.hot_score),
    fetched_at: row.fetched_at ? String(row.fetched_at) : null,
  };
}

function dedupePosts(posts: XPost[]) {
  const seen = new Set<string>();
  return posts.filter((post) => {
    if (seen.has(post.id)) return false;
    seen.add(post.id);
    return true;
  });
}

function formatTaipeiTime(value: string | null) {
  if (!value) return '時間未知';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '時間未知';
  return date.toLocaleString('zh-Hant-TW', {
    timeZone: 'Asia/Taipei',
    hour12: false,
    month: 'numeric',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function LiveXFeed() {
  const [sort, setSort] = useState<XSort>('latest');
  const [topic, setTopic] = useState('all');
  const [range, setRange] = useState<XRange>('all');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [posts, setPosts] = useState<XPost[]>([]);
  const [repliesByParent, setRepliesByParent] = useState<Record<string, XPost[]>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [replyLoadingId, setReplyLoadingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastFetchedAt, setLastFetchedAt] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(false);
  const [live, setLive] = useState(false);
  const filtersRef = useRef<FeedFilters>({ topic: 'all', range: 'all', query: '', sort: 'latest' });
  const offsetRef = useRef(0);
  const requestRef = useRef(0);
  const busyRef = useRef(false);
  const hasMoreRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    filtersRef.current = { topic, range, query: debouncedQuery, sort };
    hasMoreRef.current = hasMore;
  }, [debouncedQuery, hasMore, range, sort, topic]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(timer);
  }, [query]);

  const loadPage = useCallback(async (replace: boolean) => {
    if (!replace && (busyRef.current || !hasMoreRef.current)) return;
    const requestId = replace ? ++requestRef.current : requestRef.current;
    const current = filtersRef.current;
    const offset = replace ? 0 : offsetRef.current;
    busyRef.current = true;
    if (replace) setLoading(true);
    else setLoadingMore(true);
    if (replace) setError(null);

    try {
      let request = supabase.from('x_posts').select(POST_COLUMNS).eq('kind', 'post');
      if (current.topic !== 'all') request = request.eq('topic', current.topic);
      const after = createdAfterIso(current.range, Date.now());
      if (after) request = request.gte('created_at', after);
      const keyword = current.query.trim();
      if (keyword) request = request.or(orIlikeFilter(keyword));
      const windowRange = pageWindow(offset);
      const { data, error: queryError } = await request
        .order(current.sort === 'hot' ? 'hot_score' : 'created_at', {
          ascending: false,
          nullsFirst: false,
        })
        .range(windowRange.from, windowRange.to);
      if (queryError) throw queryError;
      if (requestId !== requestRef.current) return;

      const page = takePage(((data ?? []) as Record<string, unknown>[]).map(mapRow));
      setPosts((existing) => (
        replace ? page.rows : dedupePosts([...existing, ...page.rows])
      ));
      offsetRef.current = offset + page.rows.length;
      setHasMore(page.hasMore);

      if (replace) {
        const fetched = await supabase
          .from('x_posts')
          .select('fetched_at')
          .order('fetched_at', { ascending: false })
          .limit(1);
        if (!fetched.error && requestId === requestRef.current) {
          const row = (fetched.data ?? [])[0] as { fetched_at?: string | null } | undefined;
          setLastFetchedAt(row?.fetched_at ?? null);
        }
      }
    } catch (caught) {
      if (requestId !== requestRef.current) return;
      console.error('Error fetching x_posts:', caught);
      if (replace) {
        setPosts([]);
        setHasMore(false);
        setLastFetchedAt(null);
      }
      setError('暫時讀不到即時 X。資料表套用後，外部排程寫入的貼文會出現在這裡。');
    } finally {
      if (requestId === requestRef.current) {
        busyRef.current = false;
        setLoading(false);
        setLoadingMore(false);
      }
    }
  }, []);

  useEffect(() => {
    offsetRef.current = 0;
    const timer = window.setTimeout(() => {
      void loadPage(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [debouncedQuery, loadPage, range, sort, topic]);

  useEffect(() => {
    const channel = supabase
      .channel('x-posts-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'x_posts' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const id = String(payload.old?.id ?? '');
            if (!id) return;
            setPosts((current) => current.filter((post) => post.id !== id));
            return;
          }

          const raw = (payload.new ?? {}) as Record<string, unknown>;
          if (raw.id == null || raw.text == null) return;
          const row = mapRow(raw);
          const filters = filtersRef.current;
          if (row.kind === 'reply') {
            setRepliesByParent((current) => {
              if (!row.parent_id || !(row.parent_id in current)) return current;
              return {
                ...current,
                [row.parent_id]: mergeLiveReply(current[row.parent_id] ?? [], row),
              };
            });
            return;
          }

          setPosts((current) => mergeLivePost(
            current,
            row,
            { topic: filters.topic, range: filters.range, query: filters.query },
            filters.sort,
            Date.now(),
          ));
          if (row.fetched_at) {
            setLastFetchedAt((current) => {
              if (!current || Date.parse(row.fetched_at ?? '') > Date.parse(current)) {
                return row.fetched_at;
              }
              return current;
            });
          }
        },
      )
      .subscribe((status) => {
        setLive(status === 'SUBSCRIBED');
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const node = sentinelRef.current;
    if (!node || !hasMore || loading) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) void loadPage(false);
    }, { rootMargin: '240px' });
    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadPage, loading, posts.length]);

  const loadReplies = useCallback(async (postId: string) => {
    setReplyLoadingId(postId);
    try {
      const { data, error: queryError } = await supabase
        .from('x_posts')
        .select(POST_COLUMNS)
        .eq('kind', 'reply')
        .eq('parent_id', postId)
        .order('created_at', { ascending: true })
        .limit(50);
      if (queryError) throw queryError;
      setRepliesByParent((current) => ({
        ...current,
        [postId]: ((data ?? []) as Record<string, unknown>[]).map(mapRow),
      }));
    } catch (caught) {
      console.error('Error fetching x post replies:', caught);
      setRepliesByParent((current) => ({ ...current, [postId]: [] }));
    } finally {
      setReplyLoadingId(null);
    }
  }, []);

  const updatedLabel = useMemo(
    () => (lastFetchedAt ? formatTaipeiTime(lastFetchedAt) : null),
    [lastFetchedAt],
  );
  const filteredEmpty = topic !== 'all' || range !== 'all' || debouncedQuery.trim().length > 0;

  const togglePost = (postId: string) => {
    const nextId = expandedId === postId ? null : postId;
    setExpandedId(nextId);
    if (nextId && !repliesByParent[nextId]) void loadReplies(nextId);
  };

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-50">即時 X</h2>
          <p className="mt-1 text-xs text-zinc-500">
            {updatedLabel
              ? `最後更新時間 ${updatedLabel}（台北時間）`
              : '尚無更新時間。外部排程約每 30 分鐘寫入一次。'}
            {live ? ' 即時更新已連線。' : ' 即時更新未連線。'}
          </p>
        </div>
        <div className="flex gap-2" role="group" aria-label="排序">
          {([
            ['latest', 'AI 最新'],
            ['hot', 'AI 熱門'],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={sort === value}
              onClick={() => setSort(value)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                sort === value
                  ? 'bg-[#ff7447] text-white'
                  : 'border border-[#332721] bg-[#14100f] text-zinc-300 hover:border-[#ff7447]/50'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-4 grid gap-3 md:grid-cols-[minmax(0,1fr)_200px_160px]">
        <div>
          <label className="sr-only" htmlFor="x-search">搜尋貼文</label>
          <input
            id="x-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜尋內文或作者"
            className="w-full rounded-xl border border-[#332721] bg-[#0d0a09] px-4 py-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-[#ff7447] focus:ring-2 focus:ring-[#ff7447]/20"
          />
        </div>
        <div>
          <label className="sr-only" htmlFor="x-topic">主題</label>
          <select
            id="x-topic"
            value={topic}
            onChange={(event) => setTopic(event.target.value)}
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
            onChange={(event) => setRange(event.target.value as XRange)}
            className={selectClass}
            style={selectStyle}
          >
            <option value="all">全部時間</option>
            <option value="24h">24 小時</option>
            <option value="7d">7 天</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#ff7447]" />
        </div>
      ) : error && posts.length === 0 ? (
        <div className="rounded-2xl border border-[#2a201c] bg-[#1b1715] px-6 py-16 text-center text-sm text-zinc-400">
          {error}
        </div>
      ) : posts.length === 0 ? (
        <div className="rounded-2xl border border-[#2a201c] bg-[#1b1715] px-6 py-16 text-center">
          <p className="text-sm text-zinc-300">
            {filteredEmpty ? '沒有符合條件的貼文。' : '目前還沒有即時 X 貼文。'}
          </p>
          <p className="mt-2 text-xs text-zinc-500">
            {filteredEmpty
              ? '可以放寬主題、時間或關鍵字。'
              : '外部排程寫入後，這裡會列出貼文。'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {error && <p className="text-xs text-red-400">{error}</p>}
          {posts.map((post) => (
            <XPostCard
              key={post.id}
              post={post}
              replies={repliesByParent[post.id]}
              expanded={expandedId === post.id}
              repliesLoading={replyLoadingId === post.id}
              onToggle={() => togglePost(post.id)}
            />
          ))}
          {hasMore && (
            <div ref={sentinelRef} className="flex justify-center py-2">
              <button
                type="button"
                onClick={() => void loadPage(false)}
                disabled={loadingMore}
                className="rounded-full border border-[#332721] px-4 py-2 text-sm text-zinc-300 hover:border-[#ff7447]/50 disabled:opacity-60"
              >
                {loadingMore ? '載入中...' : '載入更多'}
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
