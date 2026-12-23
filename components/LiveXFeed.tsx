'use client';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabase } from '@/lib/supabase';
import type { XPost } from '@/lib/types';
import XDailyDigest from '@/components/XDailyDigest';
import XTopicTrend from '@/components/XTopicTrend';
import XPostCard from '@/components/XPostCard';
import XFeedToolbar from '@/components/XFeedToolbar';
import XShortcutHelp from '@/components/XShortcutHelp';
import XMuteBar from '@/components/XMuteBar';
import XTopicSidebar, { XFeedSkeleton } from '@/components/XTopicSidebar';
import { POST_CATEGORIES, classifyPost } from '@/lib/x/classify.mjs';
import { selectDailyHighlights } from '@/lib/x/dailyDigest.mjs';
import { postsToMarkdown } from '@/lib/x/exportFeed.mjs';
import {
  addedPostCount,
  createdAfterIso,
  mergeLivePost,
  mergeLiveReply,
  cursorFilter,
  orIlikeFilter,
  PAGE_SIZE,
  takePage,
} from '@/lib/x/feedQuery.mjs';
import { BOOKMARK_STORAGE_KEY, isBookmarked, parseBookmarks, toggleBookmark } from '@/lib/x/bookmarks.mjs';
import { FOLLOW_STORAGE_KEY, parseFollowed, toggleFollowed, isFollowed } from '@/lib/x/followed.mjs';
import { readShareQuery, writeShareQuery } from '@/lib/x/feedUrl.mjs';
import { dedupePosts, mapDbPost } from '@/lib/x/mapDbPost';
import { emptyMutes, isMuted } from '@/lib/x/mute.mjs';
type XSort = 'latest' | 'hot';
type XRange = '24h' | '7d' | 'all';
interface FeedFilters {
  topic: string;
  range: XRange;
  query: string;
  sort: XSort;
}
const POST_COLUMNS = 'id, kind, parent_id, author_username, author_name, author_avatar_url, text, url, created_at, like_count, repost_count, reply_count, quote_count, view_count, topic, hot_score, fetched_at';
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
  const router = useRouter();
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
  const [followed, setFollowed] = useState<string[]>([]);
  const [followedOnly, setFollowedOnly] = useState(false);
  const [bookmarks, setBookmarks] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [category, setCategory] = useState('all');
  const [highlights, setHighlights] = useState<XPost[]>([]);
  const [mutes, setMutes] = useState<{ authors: string[]; keywords: string[] }>(emptyMutes());
  const filtersRef = useRef<FeedFilters>({ topic: 'all', range: 'all', query: '', sort: 'latest' });
  const followRef = useRef({ enabled: false, names: [] as string[] });
  const bookmarkRef = useRef({ enabled: false, ids: [] as string[] });
  const postsRef = useRef<XPost[]>([]);
  const cursorRef = useRef<{ id: string; created_at: string; hot_score: number | null } | null>(null);
  const requestRef = useRef(0);
  const busyRef = useRef(false);
  const hasMoreRef = useRef(false);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const shareReady = useRef(false);
  const replyRequestRef = useRef(0);
  useEffect(() => {
    filtersRef.current = { topic, range, query: debouncedQuery, sort };
    followRef.current = { enabled: followedOnly, names: followed };
    bookmarkRef.current = { enabled: savedOnly, ids: bookmarks };
    hasMoreRef.current = hasMore;
    postsRef.current = posts;
    if (!shareReady.current) return;
    const next = writeShareQuery(window.location.search, { topic, query: debouncedQuery });
    const path = `${window.location.pathname}${next}${window.location.hash}`;
    if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== path) {
      window.history.replaceState(null, '', path);
    }
  }, [bookmarks, debouncedQuery, followed, followedOnly, hasMore, posts, range, savedOnly, sort, topic]);
  useEffect(() => {
    const applyShare = () => {
      const next = readShareQuery(window.location.search);
      setTopic(next.topic);
      setQuery(next.query);
      setDebouncedQuery(next.query);
    };
    const timer = window.setTimeout(() => {
      applyShare();
      setFollowed(parseFollowed(window.localStorage.getItem(FOLLOW_STORAGE_KEY)));
      setBookmarks(parseBookmarks(window.localStorage.getItem(BOOKMARK_STORAGE_KEY)));
      shareReady.current = true;
    }, 0);
    window.addEventListener('popstate', applyShare);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('popstate', applyShare);
    };
  }, []);
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(query), 300);
    return () => window.clearTimeout(timer);
  }, [query]);
  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const supabase = getSupabase();
      const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      void supabase
        .from('x_posts')
        .select(POST_COLUMNS)
        .eq('kind', 'post')
        .gte('created_at', since)
        .order('hot_score', { ascending: false, nullsFirst: false })
        .limit(30)
        .then(({ data, error: queryError }) => {
          if (cancelled || queryError || !data) return;
          setHighlights(selectDailyHighlights((data as Record<string, unknown>[]).map(mapDbPost)));
        });
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);
  const loadPage = useCallback(async (replace: boolean) => {
    if (!replace && (busyRef.current || !hasMoreRef.current)) return;
    const requestId = replace ? ++requestRef.current : requestRef.current;
    const current = filtersRef.current;
    const currentFollow = followRef.current;
    const currentSaved = bookmarkRef.current;
    const cursor = replace ? null : cursorRef.current;
    if (replace && ((currentFollow.enabled && currentFollow.names.length === 0) || (currentSaved.enabled && currentSaved.ids.length === 0))) {
      busyRef.current = false;
      postsRef.current = [];
      setPosts([]);
      setHasMore(false);
      setLoading(false);
      setLoadingMore(false);
      setError(null);
      return;
    }
    busyRef.current = true;
    if (replace) setLoading(true);
    else setLoadingMore(true);
    if (replace) setError(null);
    try {
      const supabase = getSupabase();
      let request = supabase.from('x_posts').select(POST_COLUMNS).eq('kind', 'post');
      if (currentFollow.enabled) request = request.in('author_username', currentFollow.names);
      if (currentSaved.enabled) request = request.in('id', currentSaved.ids);
      if (current.topic !== 'all') request = request.eq('topic', current.topic);
      const after = createdAfterIso(current.range, Date.now());
      if (after) request = request.gte('created_at', after);
      const keyword = current.query.trim();
      if (keyword) request = request.or(orIlikeFilter(keyword));
      const cursorQuery = cursor ? cursorFilter(current.sort, cursor) : null;
      if (cursorQuery) request = request.or(cursorQuery);
      const ordered = current.sort === 'hot'
        ? request.order('hot_score', { ascending: false, nullsFirst: false }).order('created_at', { ascending: false })
        : request.order('created_at', { ascending: false });
      const { data, error: queryError } = await ordered.order('id', { ascending: false }).limit(PAGE_SIZE + 1);
      if (queryError) throw queryError;
      if (requestId !== requestRef.current) return;
      const page = takePage(((data ?? []) as Record<string, unknown>[]).map(mapDbPost));
      setPosts((existing) => (
        replace ? page.rows : dedupePosts([...existing, ...page.rows])
      ));
      const last = page.rows[page.rows.length - 1];
      cursorRef.current = last?.created_at
        ? { id: last.id, created_at: last.created_at, hot_score: last.hot_score }
        : null;
      setHasMore(page.hasMore && Boolean(last?.created_at));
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
    cursorRef.current = null;
    const timer = window.setTimeout(() => {
      void loadPage(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [bookmarks, debouncedQuery, followed, followedOnly, loadPage, range, savedOnly, sort, topic]);
  useEffect(() => {
    const supabase = getSupabase();
    const channel = supabase
      .channel('x-posts-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'x_posts' },
        (payload) => {
          if (payload.eventType === 'DELETE') {
            const id = String(payload.old?.id ?? '');
            if (!id) return;
            const nextPosts = postsRef.current.filter((post) => post.id !== id);
            postsRef.current = nextPosts;
            setPosts(nextPosts);
            return;
          }
          const raw = (payload.new ?? {}) as Record<string, unknown>;
          if (raw.id == null || raw.text == null) return;
          const row = mapDbPost(raw);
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
          if (followRef.current.enabled && !isFollowed(followRef.current.names, row.author_username || '')) {
            const nextPosts = postsRef.current.filter((post) => post.id !== row.id);
            postsRef.current = nextPosts;
            setPosts(nextPosts);
            return;
          }
          const nextPosts = mergeLivePost(
            postsRef.current,
            row,
            { topic: filters.topic, range: filters.range, query: filters.query },
            filters.sort,
            Date.now(),
          );
          const added = addedPostCount(postsRef.current, nextPosts);
          postsRef.current = nextPosts;
          setPosts(nextPosts);
          if (added > 0) setAnnouncement(`新增 ${added} 則貼文`);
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
    const requestId = ++replyRequestRef.current;
    setReplyLoadingId(postId);
    try {
      const supabase = getSupabase();
      const { data, error: queryError } = await supabase
        .from('x_posts')
        .select(POST_COLUMNS)
        .eq('kind', 'reply')
        .eq('parent_id', postId)
        .order('created_at', { ascending: true })
        .limit(50);
      if (queryError) throw queryError;
      if (requestId !== replyRequestRef.current) return;
      setRepliesByParent((current) => ({
        ...current,
        [postId]: ((data ?? []) as Record<string, unknown>[]).map(mapDbPost),
      }));
    } catch (caught) {
      if (requestId !== replyRequestRef.current) return;
      console.error('Error fetching x post replies:', caught);
      setRepliesByParent((current) => ({ ...current, [postId]: [] }));
    } finally {
      if (requestId === replyRequestRef.current) setReplyLoadingId(null);
    }
  }, []);
  const updatedLabel = useMemo(
    () => (lastFetchedAt ? formatTaipeiTime(lastFetchedAt) : null),
    [lastFetchedAt],
  );
  const filteredEmpty = topic !== 'all' || range !== 'all' || debouncedQuery.trim().length > 0 || followedOnly || savedOnly;
  const noFollows = followedOnly && followed.length === 0;
  const noSaves = savedOnly && bookmarks.length === 0;
  const audiblePosts = useMemo(
    () => posts.filter((post) => !isMuted(mutes, post)),
    [mutes, posts],
  );
  const visiblePosts = useMemo(
    () => (category === 'all' ? audiblePosts : audiblePosts.filter((post) => classifyPost(post).id === category)),
    [audiblePosts, category],
  );
  const togglePost = (postId: string) => {
    const nextId = expandedId === postId ? null : postId;
    setExpandedId(nextId);
    if (nextId && !repliesByParent[nextId]) void loadReplies(nextId);
  };
  const changeBookmark = useCallback((id: string) => {
    setBookmarks((current) => {
      const next = toggleBookmark(current, id);
      window.localStorage.setItem(BOOKMARK_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);
  const changeFollow = (username: string) => {
    setFollowed((current) => {
      const next = toggleFollowed(current, username);
      window.localStorage.setItem(FOLLOW_STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };
  const exportMarkdown = () => {
    const markdown = postsToMarkdown(visiblePosts, {
      topic,
      range,
      query: debouncedQuery,
      followedOnly,
    });
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'siami-x-feed.md';
    anchor.click();
    URL.revokeObjectURL(url);
  };
  const moveCursor = useCallback((delta: number) => {
    if (visiblePosts.length === 0) return;
    const index = visiblePosts.findIndex((post) => post.id === activeId);
    const nextIndex = Math.min(visiblePosts.length - 1, Math.max(0, (index === -1 ? -1 : index) + delta));
    const id = visiblePosts[nextIndex]?.id;
    if (!id) return;
    setActiveId(id);
    document.getElementById(`x-post-${id}`)?.focus();
  }, [activeId, visiblePosts]);
  const openActive = useCallback(() => {
    if (!activeId) return;
    router.push(`/x/${encodeURIComponent(activeId)}`);
  }, [activeId, router]);
  const onFeedKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    const target = event.target as HTMLElement;
    const inControl = Boolean(target.closest('input, textarea, select, button, a'));
    if (event.key === '/' && !inControl) {
      event.preventDefault();
      document.getElementById('x-search')?.focus();
      return;
    }
    if (inControl) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveCursor(1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveCursor(-1);
    } else if (event.key === 'Enter' && activeId) {
      event.preventDefault();
      togglePost(activeId);
    } else if (event.key === 'Escape') {
      setActiveId(null);
    }
  };
  return (
    <section
      aria-busy={loading}
      tabIndex={0}
      onKeyDown={onFeedKeyDown}
      className="outline-none focus-visible:ring-2 focus-visible:ring-accent/40"
    >
      <XShortcutHelp onNext={() => moveCursor(1)} onPrev={() => moveCursor(-1)} onOpen={openActive} onSave={() => changeBookmark(activeId || '')} />
      <XFeedToolbar
        updatedLabel={updatedLabel}
        live={live}
        announcement={announcement}
        sort={sort}
        onSort={setSort}
        onExport={exportMarkdown}
        query={query}
        onQuery={setQuery}
        followedOnly={followedOnly}
        onFollowedOnly={setFollowedOnly}
        savedOnly={savedOnly}
        onSavedOnly={setSavedOnly}
        topic={topic}
        onTopic={setTopic}
        range={range}
        onRange={setRange}
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <a href="/authors" className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-accent transition hover:border-accent">
          作者排行
        </a>
        <button
          type="button"
          aria-pressed={category === 'all'}
          onClick={() => setCategory('all')}
          className={`rounded-full px-3 py-1 text-xs font-medium transition ${category === 'all' ? 'bg-accent-fill text-on-accent' : 'bg-elevated text-ink hover:text-accent'}`}
        >
          全部分類
        </button>
        {POST_CATEGORIES.filter((item) => item.id !== 'other').map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={category === item.id}
            onClick={() => setCategory(item.id)}
            className={`rounded-full px-3 py-1 text-xs font-medium transition ${category === item.id ? 'bg-accent-fill text-on-accent' : 'bg-elevated text-ink hover:text-accent'}`}
          >
            {item.label}
          </button>
        ))}
      </div>
      <XMuteBar onChange={setMutes} />
      <XTopicTrend />
      <XDailyDigest posts={highlights} />
      <XTopicSidebar
        posts={visiblePosts}
        activeQuery={query}
        onPick={(label) => {
          setQuery(label);
          setDebouncedQuery(label);
        }}
      />
      <div>
        <p className="sr-only">{loading ? '讀取貼文中' : ''}</p>
        {loading ? (
          <XFeedSkeleton />
        ) : error && posts.length === 0 ? (
          <div className="rounded-2xl border border-line/70 bg-surface px-6 py-16 text-center text-sm text-muted">
            {error}
          </div>
        ) : posts.length === 0 ? (
          <div className="rounded-2xl border border-line/70 bg-surface px-6 py-16 text-center">
            <p className="text-sm text-ink">
              {noFollows
                ? '尚未追蹤作者。'
                : noSaves
                  ? '尚未收藏貼文。'
                : filteredEmpty
                  ? '沒有符合條件的貼文。'
                  : '目前還沒有即時 X 貼文。'}
            </p>
            <p className="mt-2 text-xs text-muted">
              {noFollows
                ? '在貼文上按追蹤後，再打開這個篩選。'
                : noSaves
                  ? '先在貼文上按收藏。'
                : filteredEmpty
                  ? '可以放寬主題、時間或關鍵字。'
                  : '外部排程寫入後，這裡會列出貼文。'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 xl:items-start">
            {error && <p className="text-xs text-up xl:col-span-2">{error}</p>}
            {visiblePosts.length === 0 ? (
              <p className="rounded-2xl border border-line/70 bg-surface px-6 py-10 text-center text-sm text-muted xl:col-span-2">
                {audiblePosts.length === 0
                  ? '目前的貼文都被靜音規則藏起來了。'
                  : '已載入的貼文裡還沒有這個分類。可以載入更多，或改選全部分類。'}
              </p>
            ) : visiblePosts.map((post) => (
              <div key={post.id} className={expandedId === post.id ? 'xl:col-span-2' : undefined}>
                <XPostCard
                  post={post}
                  replies={repliesByParent[post.id]}
                  expanded={expandedId === post.id}
                  repliesLoading={replyLoadingId === post.id}
                  active={activeId === post.id}
                  followed={isFollowed(followed, post.author_username || '')}
                  saved={isBookmarked(bookmarks, post.id)}
                  onToggle={() => togglePost(post.id)}
                  onFollow={changeFollow}
                  onSave={changeBookmark}
                />
              </div>
            ))}
            {hasMore && (
              <div ref={sentinelRef} className="flex justify-center py-2 xl:col-span-2">
                <button
                  type="button"
                  onClick={() => void loadPage(false)}
                  disabled={loadingMore}
                  className="rounded-full border border-line bg-surface px-4 py-2 text-sm text-ink transition hover:border-accent hover:text-accent disabled:opacity-60"
                >
                  {loadingMore ? '載入中...' : '載入更多'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
