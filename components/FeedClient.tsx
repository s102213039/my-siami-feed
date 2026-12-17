"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  ChevronDown,
  ChevronRight,
  Flame,
  Hash,
  Newspaper,
  Search,
  Settings,
  X,
} from 'lucide-react';
import FeedErrorBoundary from '@/components/FeedErrorBoundary';
import OfflineNotice from '@/components/OfflineNotice';
import PostCard from '@/components/PostCard';
import RelatedXPosts from '@/components/RelatedXPosts';
import SettingsDrawer, { useSyncStoredAccent } from '@/components/SettingsDrawer';
import StockTicker from '@/components/StockTicker';
import NarrationPlaylist from '@/components/audio/NarrationPlaylist';
import { useMarketAudioCues } from '@/components/audio/useMarketAudioCues';
import {
  formatTaipeiDateTime,
  formatTaipeiMonthDay,
  getTaipeiDateKey,
} from '@/lib/dates/taipei';
import { shouldRefreshStockQuotes } from '@/lib/market/shouldRefreshQuotes';
import { morePostsRemain, postRange, readEmbeddedCommentCount } from '@/lib/posts/paging';
import { formatCategoryRow, formatPostRow, isComment } from '@/lib/posts/rows';
import type { Category, Comment, Post } from '@/lib/types';
import type { StockQuote } from '@/lib/market/stockQuotes';
import { publishAudioBus } from '@/lib/audio/bus';

const CommentForm = dynamic(() => import('@/components/CommentForm'));
const NewsArchiveSidebar = dynamic(() => import('@/components/NewsArchiveSidebar'));
const LiveXFeed = dynamic(() => import('@/components/LiveXFeed'), {
  loading: () => (
    <div className="py-12 text-center text-sm text-muted">
      載入即時 X 動態中...
    </div>
  ),
});

type FeedView = 'today' | 'archive';
type MainTab = 'news' | 'x';

export interface FeedClientProps {
  initialPosts: Post[];
  initialCategories: Category[];
  initialCommentCounts: Record<string, number>;
  initialPostsHasMore: boolean;
  initialStockQuotes: StockQuote[];
  initialTodayDateKey: string;
  initialDataLoaded: boolean;
  initialCategoriesLoaded: boolean;
  initialQuotesLoaded: boolean;
}

const postSelect = `
  id,
  title,
  summary,
  content,
  detail,
  type,
  category_id,
  created_at,
  source_url,
  categories (
    name,
    slug,
    color_code
  ),
  comments(count)
`;

function errorText(error: unknown, fallback: string) {
  if (typeof error === 'string' && error) return error;
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === 'string' && message) return message;
  }
  return fallback;
}

function mergeComments(existing: Comment[], incoming: Comment) {
  if (existing.some((comment) => comment.id === incoming.id)) {
    return existing;
  }

  return [...existing, incoming].sort((a, b) =>
    new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
}

function BrandBadge() {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-fill text-xs font-extrabold tracking-tight text-on-accent shadow-sm"
    >
      SF
    </span>
  );
}

export default function FeedClient({
  initialPosts,
  initialCategories,
  initialCommentCounts,
  initialPostsHasMore,
  initialStockQuotes,
  initialTodayDateKey,
  initialDataLoaded,
  initialCategoriesLoaded,
  initialQuotesLoaded,
}: FeedClientProps) {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, Comment[]>>({});
  const [commentCountsByPost, setCommentCountsByPost] = useState<Record<string, number>>(
    initialCommentCounts
  );
  const [commentLoadingByPost, setCommentLoadingByPost] = useState<Record<string, boolean>>({});
  const [commentHasMore, setCommentHasMore] = useState<Record<string, boolean>>({});
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [feedView, setFeedView] = useState<FeedView>('today');
  const [archivePostId, setArchivePostId] = useState<string | null>(null);
  const [expandedArchiveDates, setExpandedArchiveDates] = useState<Set<string>>(
    () => new Set()
  );
  const [mainTab, setMainTab] = useState<MainTab>('news');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(!initialDataLoaded);
  const [postsError, setPostsError] = useState<string | undefined>();
  const [categoriesError, setCategoriesError] = useState(false);
  const [commentErrors, setCommentErrors] = useState<Record<string, string>>({});
  const [stockQuotes, setStockQuotes] = useState<StockQuote[]>(initialStockQuotes);
  const [stockQuotesLoading, setStockQuotesLoading] = useState(!initialQuotesLoaded);
  const [stockQuotesError, setStockQuotesError] = useState<string | undefined>();
  const [postsHasMore, setPostsHasMore] = useState(initialPostsHasMore);
  const [postsLoadingMore, setPostsLoadingMore] = useState(false);
  const queriedCount = useRef(initialPosts.length);

  useSyncStoredAccent();
  useMarketAudioCues(stockQuotes);

  const fetchPosts = useCallback(async (offset = 0) => {
    if (offset > 0) setPostsLoadingMore(true);

    const { from, to } = postRange(offset);

    try {
      const { getSupabase } = await import('@/lib/supabase');
      const supabase = getSupabase();
      const { data, error, count } = await supabase
        .from('posts')
        .select(postSelect, { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to);

      if (error) throw error;

      const rows = data ?? [];
      const formattedData = rows.flatMap((row) => {
        const post = formatPostRow(row);
        return post ? [post] : [];
      });
      const counts = Object.fromEntries(rows.flatMap((row) => {
        const post = formatPostRow(row);
        return post ? [[post.id, readEmbeddedCommentCount(row)]] : [];
      }));

      setPostsError(undefined);
      setPosts((current) => {
        if (offset === 0) return formattedData;
        const seen = new Set(current.map((post) => post.id));
        return [...current, ...formattedData.filter((post) => !seen.has(post.id))];
      });
      setCommentCountsByPost((current) => (
        offset === 0 ? counts : { ...current, ...counts }
      ));
      setPostsHasMore(morePostsRemain(offset, formattedData.length, count));
      queriedCount.current = offset + formattedData.length;
    } catch (error) {
      console.error('Error fetching posts:', error);
      if (offset === 0) setPostsError('新聞暫時讀取失敗，請稍後再試。');
    } finally {
      setLoading(false);
      setPostsLoadingMore(false);
    }
  }, []);

  const fetchPostById = useCallback(async (id: string) => {
    try {
      const { getSupabase } = await import('@/lib/supabase');
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('posts')
        .select(postSelect)
        .eq('id', id)
        .maybeSingle();

      if (error || !data) {
        console.error('Error fetching inserted post:', error);
        return;
      }

      const post = formatPostRow(data);
      if (!post) return;

      setPosts((current) => (
        current.some((item) => item.id === post.id) ? current : [post, ...current]
      ));
      setCommentCountsByPost((current) => ({
        ...current,
        [post.id]: readEmbeddedCommentCount(data),
      }));
    } catch (error) {
      console.error('Error fetching inserted post:', error);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const { getSupabase } = await import('@/lib/supabase');
      const supabase = getSupabase();
      const { data, error } = await supabase
        .from('categories')
        .select('id,name,slug,color_code')
        .order('name', { ascending: true });

      if (error) {
        console.error('Error fetching categories:', error);
        setCategoriesError(true);
        return;
      }

      setCategoriesError(false);
      setCategories((data ?? []).flatMap((row) => {
        const category = formatCategoryRow(row);
        return category ? [category] : [];
      }));
    } catch (error) {
      console.error('Error fetching categories:', error);
      setCategoriesError(true);
    }
  }, []);

  const fetchStockQuotes = useCallback(async () => {
    setStockQuotesLoading(true);
    setStockQuotesError(undefined);

    try {
      const response = await fetch('/api/market-quotes');
      const payload = await response.json() as {
        quotes?: StockQuote[];
        error?: unknown;
      };

      if (!response.ok) {
        throw new Error(errorText(payload.error, '股價讀取失敗'));
      }

      setStockQuotes(payload.quotes ?? []);
    } catch (error) {
      setStockQuotesError(error instanceof Error ? error.message : '股價讀取失敗');
      publishAudioBus({ type: 'cue', id: 'error' });
    } finally {
      setStockQuotesLoading(false);
    }
  }, []);

  const fetchComments = useCallback(async (postId: string, offset = 0) => {
    if (offset === 0) {
      setCommentLoadingByPost((current) => ({ ...current, [postId]: true }));
    }

    try {
      const response = await fetch(
        `/api/comments?postId=${encodeURIComponent(postId)}&offset=${offset}`,
      );
      const payload = await response.json() as {
        comments?: Comment[];
        hasMore?: boolean;
        error?: unknown;
      };

      if (!response.ok) {
        throw new Error(errorText(payload.error, '留言讀取失敗'));
      }

      const comments = (payload.comments ?? []).filter(isComment);
      setCommentErrors((current) => {
        const next = { ...current };
        delete next[postId];
        return next;
      });
      setCommentsByPost((current) => {
        const merged = offset === 0
          ? comments
          : [...(current[postId] ?? []), ...comments].filter((comment, index, all) =>
            all.findIndex((item) => item.id === comment.id) === index
          );

        return {
          ...current,
          [postId]: merged,
        };
      });
      setCommentHasMore((current) => ({
        ...current,
        [postId]: Boolean(payload.hasMore),
      }));
      setCommentCountsByPost((current) => ({
        ...current,
        [postId]: offset === 0
          ? comments.length
          : (current[postId] ?? 0) + comments.length,
      }));
    } catch (error) {
      console.error('Error fetching comments:', error);
      setCommentErrors((current) => ({
        ...current,
        [postId]: '留言暫時讀取失敗，請稍後再試。',
      }));
    } finally {
      setCommentLoadingByPost((current) => ({ ...current, [postId]: false }));
    }
  }, []);

  const todayDateKey = initialTodayDateKey;

  const newsPosts = useMemo(
    () => posts.filter((post) => post.type === 'news'),
    [posts]
  );

  const todayNewsCount = useMemo(
    () => newsPosts.filter((post) => getTaipeiDateKey(post.created_at) === todayDateKey).length,
    [newsPosts, todayDateKey]
  );

  const matchesFeedFilters = useCallback((post: Post) => {
    const keyword = searchQuery.trim().toLowerCase();
    const matchesCategory = selectedCategory === 'all'
      || post.category_id === selectedCategory;
    const searchable = `${post.title} ${post.summary} ${post.content ?? ''} ${post.detail ?? ''}`.toLowerCase();
    const matchesKeyword = !keyword || searchable.includes(keyword);

    return matchesCategory && matchesKeyword;
  }, [searchQuery, selectedCategory]);

  const archiveGroups = useMemo(() => {
    const postsByDate = new Map<string, Post[]>();

    for (const post of newsPosts) {
      const dateKey = getTaipeiDateKey(post.created_at);
      if (dateKey >= todayDateKey) continue;

      const group = postsByDate.get(dateKey) ?? [];
      group.push(post);
      postsByDate.set(dateKey, group);
    }

    return [...postsByDate.entries()]
      .sort(([left], [right]) => right.localeCompare(left))
      .map(([dateKey, groupPosts]) => ({
        dateKey,
        label: formatTaipeiMonthDay(dateKey),
        posts: groupPosts.sort(
          (left, right) =>
            new Date(right.created_at).getTime() - new Date(left.created_at).getTime()
        ),
      }));
  }, [newsPosts, todayDateKey]);

  const selectedCategorySlug = categories.find(
    (category) => category.id === selectedCategory
  )?.slug;

  const mainPosts = useMemo(() => {
    if (feedView === 'archive' && archivePostId) {
      const post = posts.find((item) => item.id === archivePostId);
      return post ? [post] : [];
    }

    const source = selectedCategorySlug === 'ai-trends'
      ? newsPosts.filter((post) => post.category_slug === 'ai-trends')
      : newsPosts.filter((post) => getTaipeiDateKey(post.created_at) === todayDateKey);

    return source
      .filter(matchesFeedFilters)
      .sort(
        (left, right) =>
          new Date(right.created_at).getTime() - new Date(left.created_at).getTime()
      );
  }, [
    archivePostId,
    feedView,
    matchesFeedFilters,
    newsPosts,
    posts,
    selectedCategorySlug,
    todayDateKey,
  ]);

  const handleGoToday = useCallback(() => {
    publishAudioBus({ type: 'cue', id: 'tab' });
    setMainTab('news');
    setFeedView('today');
    setArchivePostId(null);
    setExpandedPostId(null);
    setMobileSidebarOpen(false);

    if (shouldRefreshStockQuotes(stockQuotes)) {
      void fetchStockQuotes();
    }
  }, [fetchStockQuotes, stockQuotes]);

  const handleSelectCategory = useCallback((categoryId: string) => {
    publishAudioBus({ type: 'cue', id: 'click' });
    setMainTab('news');
    setFeedView('today');
    setArchivePostId(null);
    setSelectedCategory(categoryId);
    setMobileSidebarOpen(false);
  }, []);

  const handleSelectArchivePost = useCallback((postId: string) => {
    publishAudioBus({ type: 'cue', id: 'tab' });
    setMainTab('news');
    setFeedView('archive');
    setArchivePostId(postId);
    setExpandedPostId(postId);
    setMobileSidebarOpen(false);

    if (!commentsByPost[postId]) {
      void fetchComments(postId);
    }
  }, [commentsByPost, fetchComments]);

  const collapsedArchiveDates = useMemo(() => {
    const collapsed = new Set(archiveGroups.map((group) => group.dateKey));
    for (const dateKey of expandedArchiveDates) collapsed.delete(dateKey);
    return collapsed;
  }, [archiveGroups, expandedArchiveDates]);

  const handleToggleArchiveDate = useCallback((dateKey: string) => {
    publishAudioBus({ type: 'cue', id: 'click' });
    setExpandedArchiveDates((current) => {
      const next = new Set(current);
      if (next.has(dateKey)) next.delete(dateKey);
      else next.add(dateKey);
      return next;
    });
  }, []);

  const handleTogglePost = (postId: string) => {
    publishAudioBus({ type: 'cue', id: 'click' });
    const nextPostId = expandedPostId === postId ? null : postId;
    setExpandedPostId(nextPostId);

    if (nextPostId && !commentsByPost[nextPostId]) {
      void fetchComments(nextPostId);
    }
  };

  const handleSubmitComment = async (
    post: Post,
    input: { authorName: string; body: string },
  ) => {
    const response = await fetch('/api/comments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        postId: post.id,
        authorName: input.authorName,
        body: input.body,
      }),
    });
    const payload = await response.json() as {
      comment?: Comment;
      error?: unknown;
    };

    const comment = payload.comment;
    if (!response.ok || !isComment(comment)) {
      publishAudioBus({ type: 'cue', id: 'error' });
      throw new Error(errorText(payload.error, '留言送出失敗'));
    }

    setCommentsByPost((current) => ({
      ...current,
      [post.id]: mergeComments(current[post.id] ?? [], comment),
    }));
    setCommentCountsByPost((current) => ({
      ...current,
      [post.id]: (current[post.id] ?? commentsByPost[post.id]?.length ?? 0) + 1,
    }));
    publishAudioBus({ type: 'cue', id: 'success' });
  };

  useEffect(() => {
    let cancelled = false;
    let cleanupSubscription: (() => void) | undefined;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      if (!initialDataLoaded) {
        void fetchPosts();
      }

      if (!initialCategoriesLoaded) {
        void fetchCategories();
      }

      if (!initialQuotesLoaded) {
        void fetchStockQuotes();
      }
    });

    void import('@/lib/supabase')
      .then(({ getSupabase }) => {
        if (cancelled) return;

        const supabase = getSupabase();
        const channel = supabase
          .channel('schema-db-changes')
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'posts',
            },
            (payload) => {
              const inserted = payload.new as {
                id?: unknown;
                type?: string | null;
                source_url?: string | null;
                title?: string | null;
              };
              publishAudioBus({
                type: 'post',
                post: {
                  postType: inserted?.type,
                  sourceUrl: inserted?.source_url,
                  title: inserted?.title,
                },
              });
              if (typeof inserted?.id === 'string') {
                void fetchPostById(inserted.id);
              }
            }
          )
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'comments',
            },
            (payload) => {
              if (!isComment(payload.new)) return;

              const comment = payload.new;
              setCommentsByPost((current) => {
                if (!(comment.post_id in current)) {
                  return current;
                }

                return {
                  ...current,
                  [comment.post_id]: mergeComments(current[comment.post_id] ?? [], comment),
                };
              });
              setCommentCountsByPost((current) => ({
                ...current,
                [comment.post_id]: (current[comment.post_id] ?? 0) + 1,
              }));
            }
          )
          .subscribe();

        cleanupSubscription = () => {
          void supabase.removeChannel(channel);
        };
      })
      .catch((error) => {
        console.error('Error initializing realtime subscription:', error);
      });

    return () => {
      cancelled = true;
      cleanupSubscription?.();
    };
  }, [
    fetchCategories,
    fetchPostById,
    fetchPosts,
    fetchStockQuotes,
    initialCategoriesLoaded,
    initialDataLoaded,
    initialQuotesLoaded,
  ]);

  const feedTitle = feedView === 'archive'
    ? '歷史新聞詳情'
    : selectedCategorySlug === 'ai-trends'
      ? 'AI 趨勢'
      : '今日新聞';

  const renderSidebarContent = () => (
    <div className="space-y-4">
      <nav aria-label="主要分頁" className="space-y-1">
        <button
          type="button"
          aria-pressed={mainTab === 'news' && feedView === 'today'}
          onClick={handleGoToday}
          className={`flex min-h-[38px] w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
            mainTab === 'news' && feedView === 'today'
              ? 'bg-accent-fill text-on-accent'
              : 'text-ink hover:bg-elevated'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <Newspaper size={14} aria-hidden="true" />
            <span>今日新聞</span>
          </span>
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${
              mainTab === 'news' && feedView === 'today'
                ? 'bg-black/15 text-on-accent'
                : 'bg-elevated text-muted'
            }`}
          >
            {todayNewsCount}
          </span>
        </button>

        <button
          type="button"
          aria-pressed={mainTab === 'x'}
          onClick={() => {
            publishAudioBus({ type: 'cue', id: 'tab' });
            setMainTab('x');
            setMobileSidebarOpen(false);
          }}
          className={`flex min-h-[38px] w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
            mainTab === 'x'
              ? 'bg-accent-fill text-on-accent'
              : 'text-ink hover:bg-elevated'
          }`}
        >
          <Flame size={14} aria-hidden="true" />
          <span>即時 X</span>
        </button>
      </nav>

      {categories.length > 0 && (
        <section aria-label="分類快速篩選" className="space-y-1.5 border-t border-line/25 pt-3.5">
          <p className="px-1 text-[11px] font-semibold uppercase tracking-wider text-muted">
            分類篩選
          </p>
          <div className="space-y-0.5">
            <button
              type="button"
              aria-pressed={mainTab === 'news' && selectedCategory === 'all'}
              onClick={() => handleSelectCategory('all')}
              className={`flex min-h-[34px] w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                mainTab === 'news' && selectedCategory === 'all'
                  ? 'bg-elevated font-semibold text-accent'
                  : 'text-muted hover:bg-elevated/60 hover:text-ink'
              }`}
            >
              <Hash size={12} aria-hidden="true" />
              <span>全部分類</span>
            </button>
            {categories.map((category) => {
              const active = mainTab === 'news' && selectedCategory === category.id;
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectCategory(category.id)}
                  className={`flex min-h-[34px] w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    active
                      ? 'bg-elevated font-semibold text-accent'
                      : 'text-muted hover:bg-elevated/60 hover:text-ink'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: category.color_code }}
                  />
                  <span className="truncate">{category.name}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {archiveGroups.length > 0 && (
        <div className="border-t border-line/25 pt-3.5">
          <NewsArchiveSidebar
            embedded
            groups={archiveGroups}
            collapsedDates={collapsedArchiveDates}
            selectedPostId={archivePostId}
            onToggleDate={handleToggleArchiveDate}
            onSelectPost={handleSelectArchivePost}
          />
        </div>
      )}
    </div>
  );

  const renderPostCards = () => {
    if (mainPosts.length === 0) {
      return (
        <div className="rounded-xl border border-line/30 bg-surface px-4 py-12 text-center text-sm text-muted">
          <p>
            {feedView === 'archive'
              ? '找不到這則歷史新聞，請從左側重新選擇。'
              : selectedCategorySlug === 'ai-trends'
                ? 'AI 趨勢目前沒有符合條件的文章。'
                : '今天還沒有符合條件的新聞，請換個關鍵字或分類，或從左側瀏覽歷史新聞。'}
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        {mainPosts.map((post) => {
          const comments = commentsByPost[post.id] ?? [];
          const commentCount = commentsByPost[post.id]?.length
            ?? commentCountsByPost[post.id]
            ?? 0;
          const isArchiveView = feedView === 'archive';
          const isExpanded = isArchiveView || expandedPostId === post.id;

          return (
            <PostCard
              key={post.id}
              title={post.title}
              summary={post.summary}
              content={post.content}
              detail={post.detail}
              type={post.type}
              categoryName={post.category_name}
              categoryColor={post.category_color}
              createdAt={post.created_at}
              sourceUrl={post.source_url}
              commentCount={commentCount}
              isExpanded={isExpanded}
              showFullSummary={isArchiveView}
              showArticleBody
              belowBody={<RelatedXPosts title={post.title} />}
              renderMarkdown={post.category_slug === 'ai-trends'}
              onToggle={() => handleTogglePost(post.id)}
            >
              {isExpanded ? (
                <div className="space-y-3">
                  <CommentForm
                    postId={post.id}
                    onSubmit={(input) => handleSubmitComment(post, input)}
                  />

                  <div className="space-y-2.5">
                    {commentLoadingByPost[post.id] ? (
                      <p role="status" aria-live="polite" className="text-xs text-muted">
                        讀取留言中...
                      </p>
                    ) : commentErrors[post.id] ? (
                      <p role="alert" className="text-xs text-up">
                        {commentErrors[post.id]}
                      </p>
                    ) : comments.length > 0 ? (
                      comments.map((comment) => (
                        <article
                          key={comment.id}
                          className="rounded-lg border border-line/35 bg-elevated p-3"
                        >
                          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-ink">
                              {comment.author_name}
                            </p>
                            <time dateTime={comment.created_at} className="text-[11px] text-muted">
                              {formatTaipeiDateTime(comment.created_at)}
                            </time>
                          </div>
                          <p className="break-words text-sm leading-6 text-ink">{comment.body}</p>
                          <div className="mt-2.5 rounded-lg border border-line/30 bg-surface p-2.5">
                            <p className="mb-1 text-[11px] font-semibold text-accent">Siami AI 回覆</p>
                            <p className="whitespace-pre-line break-words text-sm leading-6 text-ink">
                              {comment.ai_reply}
                            </p>
                          </div>
                        </article>
                      ))
                    ) : (
                      <p className="rounded-lg border border-line/30 bg-elevated/60 p-3 text-xs text-muted">
                        還沒有留言，成為第一個提問的人吧。
                      </p>
                    )}
                    {commentHasMore[post.id] && (
                      <button
                        type="button"
                        onClick={() => void fetchComments(post.id, comments.length)}
                        className="rounded text-xs font-medium text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        載入更多留言
                      </button>
                    )}
                  </div>
                </div>
              ) : null}
            </PostCard>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-bg text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-accent-fill focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-on-accent focus:outline-2 focus:outline-offset-2 focus:outline-accent"
      >
        跳至主要內容
      </a>

      {/* 極簡頂部導覽列 */}
      <header className="site-nav sticky top-0 z-30 border-b border-line/30 bg-bg/92 backdrop-blur-md">
        <div className="mx-auto flex h-13 max-w-7xl items-center justify-between gap-3 px-3 sm:px-5 lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <h1 className="text-base font-bold tracking-tight text-ink">
              <button
                type="button"
                onClick={handleGoToday}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg pr-1.5 transition hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                aria-label="Siami Feed，回到今日新聞"
                title="回到今日新聞並在盤中更新股價"
              >
                <BrandBadge />
                <span>Siami Feed</span>
              </button>
            </h1>
            <span className="hidden text-xs text-muted sm:inline">
              台股行情 · 即時新聞 · X 動態
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="開啟介面與朗讀設定"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-line/40 bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Settings size={14} aria-hidden="true" />
              <span>設定</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-3 py-4 sm:px-5 lg:px-6">
        <OfflineNotice />
        <FeedErrorBoundary>
          {/* 手機版精簡導覽收合條 */}
          <div className="site-nav mb-3 lg:hidden">
            <div className="flex items-center gap-1.5 rounded-xl border border-line/35 bg-surface p-1.5">
              <button
                type="button"
                aria-pressed={mainTab === 'news'}
                onClick={handleGoToday}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  mainTab === 'news'
                    ? 'bg-accent-fill text-on-accent'
                    : 'text-ink hover:bg-elevated'
                }`}
              >
                今日新聞 ({todayNewsCount})
              </button>
              <button
                type="button"
                aria-pressed={mainTab === 'x'}
                onClick={() => {
                  publishAudioBus({ type: 'cue', id: 'tab' });
                  setMainTab('x');
                  setMobileSidebarOpen(false);
                }}
                className={`flex-1 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                  mainTab === 'x'
                    ? 'bg-accent-fill text-on-accent'
                    : 'text-ink hover:bg-elevated'
                }`}
              >
                即時 X
              </button>
              <button
                type="button"
                aria-expanded={mobileSidebarOpen}
                aria-controls="mobile-sidebar-panel"
                onClick={() => setMobileSidebarOpen((open) => !open)}
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-line/40 bg-elevated px-2.5 py-1.5 text-xs font-medium text-ink"
              >
                <span>選單</span>
                {mobileSidebarOpen ? (
                  <ChevronDown size={14} aria-hidden="true" />
                ) : (
                  <ChevronRight size={14} aria-hidden="true" />
                )}
              </button>
            </div>

            {mobileSidebarOpen && (
              <div
                id="mobile-sidebar-panel"
                className="mt-2 rounded-xl border border-line/35 bg-surface p-3"
              >
                {renderSidebarContent()}
              </div>
            )}
          </div>

          {/* siami.tw 雙欄架構：左側固定欄 + 右側主內容欄 */}
          <div className="lg:flex lg:items-start lg:gap-5">
            <aside
              aria-label="側邊導覽"
              className="site-nav hidden lg:sticky lg:top-[68px] lg:block lg:max-h-[calc(100vh-5.5rem)] lg:w-[232px] lg:shrink-0 lg:overflow-y-auto lg:rounded-xl lg:border lg:border-line/35 lg:bg-surface lg:p-3"
            >
              {renderSidebarContent()}
            </aside>

            <main id="main-content" className="min-w-0 flex-1">
              {mainTab === 'x' ? (
                <LiveXFeed />
              ) : (
                <>
                  {/* 單排 5 檔股價行情條 */}
                  <StockTicker
                    quotes={stockQuotes}
                    loading={stockQuotesLoading}
                    error={stockQuotesError}
                  />

                  {/* 單行搜尋 / 分類 / 連播工具列 */}
                  <section
                    role="search"
                    aria-label="搜尋與篩選新聞"
                    className="mb-3 rounded-xl border border-line/35 bg-surface p-2.5"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <div className="relative min-w-0 flex-1">
                        <label className="sr-only" htmlFor="feed-search">搜尋新聞</label>
                        <Search
                          size={14}
                          aria-hidden="true"
                          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                        />
                        <input
                          id="feed-search"
                          value={searchQuery}
                          onChange={(event) => setSearchQuery(event.target.value)}
                          placeholder="搜尋新聞、議題或關鍵字..."
                          className="min-h-[38px] w-full rounded-lg border border-line/45 bg-elevated py-1.5 pl-8 pr-8 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20"
                        />
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            aria-label="清除搜尋關鍵字"
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-ink"
                          >
                            <X size={13} aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                        <label className="sr-only" htmlFor="category-filter">分類</label>
                        <select
                          id="category-filter"
                          value={selectedCategory}
                          onChange={(event) => handleSelectCategory(event.target.value)}
                          className="select-field min-h-[38px] rounded-lg border border-line/45 bg-elevated py-1.5 pl-3 text-xs text-ink outline-none transition focus:border-accent sm:w-36"
                        >
                          <option value="all">全部分類</option>
                          {categories.map((category) => (
                            <option key={category.id} value={category.id}>
                              {category.name}
                            </option>
                          ))}
                        </select>

                        <NarrationPlaylist
                          articles={mainPosts.map((post) => ({
                            id: post.id,
                            title: post.title,
                            summary: post.summary,
                          }))}
                        />
                      </div>
                    </div>

                    {categoriesError && (
                      <p role="status" className="mt-2 text-xs text-muted">
                        分類暫時無法載入，仍可搜尋全部新聞。
                      </p>
                    )}
                  </section>

                  {/* 列表標題列 */}
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 px-0.5">
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-semibold text-ink">
                        {feedTitle}
                      </h2>
                      <span className="rounded bg-elevated px-1.5 py-0.5 text-[11px] tabular-nums text-muted">
                        {mainPosts.length} 則
                      </span>
                    </div>

                    {feedView === 'archive' && (
                      <button
                        type="button"
                        onClick={handleGoToday}
                        className="inline-flex min-h-[34px] items-center rounded-lg px-2.5 py-1 text-xs font-medium text-accent transition hover:bg-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        回到今日新聞
                      </button>
                    )}
                  </div>

                  {/* 新聞內容列表 */}
                  {loading ? (
                    <div role="status" aria-live="polite" className="space-y-2.5 py-2">
                      {Array.from({ length: 4 }).map((_, index) => (
                        <div
                          key={`post-skeleton-${index}`}
                          aria-hidden="true"
                          className="h-24 animate-pulse rounded-xl border border-line/30 bg-surface motion-reduce:animate-none"
                        />
                      ))}
                      <span className="sr-only">載入新聞中...</span>
                    </div>
                  ) : postsError ? (
                    <div role="alert" className="rounded-xl border border-line/40 bg-elevated p-4 text-sm text-up">
                      <p>{postsError}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setLoading(true);
                          void fetchPosts();
                        }}
                        className="mt-3 rounded text-xs font-semibold text-up underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        再試一次
                      </button>
                    </div>
                  ) : (
                    <>
                      {renderPostCards()}
                      {postsHasMore && (
                        <div className="mt-4 flex justify-center">
                          <button
                            type="button"
                            onClick={() => void fetchPosts(queriedCount.current)}
                            disabled={postsLoadingMore}
                            className="inline-flex min-h-[40px] items-center rounded-lg border border-line/45 bg-surface px-4 py-2 text-xs font-medium text-accent transition hover:border-accent hover:bg-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
                          >
                            {postsLoadingMore ? '載入中...' : '載入更多新聞'}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </main>
          </div>
        </FeedErrorBoundary>
      </div>

      <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
