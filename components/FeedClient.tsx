"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import {
  Flame,
  Hash,
  Newspaper,
  Search,
  Settings,
  X,
} from 'lucide-react';
import FeedErrorBoundary from '@/components/FeedErrorBoundary';
import NewsArchiveSidebar from '@/components/NewsArchiveSidebar';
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
import {
  isTaiwanEquitySessionOpen,
  shouldRefreshStockQuotes,
} from '@/lib/market/shouldRefreshQuotes';
import { displayCommentCount, resolveCommentCount } from '@/lib/comments/paging';
import { morePostsRemain, postRange, readEmbeddedCommentCount } from '@/lib/posts/paging';
import { formatCategoryRow, formatPostRow, isComment } from '@/lib/posts/rows';
import type { Category, Comment, Post } from '@/lib/types';
import type { StockQuote } from '@/lib/market/stockQuotes';
import { publishAudioBus } from '@/lib/audio/bus';

const CommentForm = dynamic(() => import('@/components/CommentForm'));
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
  const stockQuotesRef = useRef(stockQuotes);
  const commentsByPostRef = useRef(commentsByPost);
  const commentRequestRef = useRef<Record<string, number>>({});
  const quoteRequestRef = useRef(0);
  const quoteInFlightRef = useRef(false);
  const postsRequestRef = useRef(0);

  useEffect(() => {
    stockQuotesRef.current = stockQuotes;
  }, [stockQuotes]);

  useEffect(() => {
    commentsByPostRef.current = commentsByPost;
  }, [commentsByPost]);

  useSyncStoredAccent();
  useMarketAudioCues(stockQuotes);

  const fetchPosts = useCallback(async (offset = 0) => {
    const requestId = ++postsRequestRef.current;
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
      if (requestId !== postsRequestRef.current) return;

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
      setPostsHasMore(morePostsRemain(offset, rows.length, count));
      queriedCount.current = offset + rows.length;
    } catch (error) {
      if (requestId !== postsRequestRef.current) return;
      console.error('Error fetching posts:', error);
      if (offset === 0) setPostsError('新聞暫時讀取失敗，請稍後再試。');
    } finally {
      if (requestId === postsRequestRef.current) {
        setLoading(false);
        setPostsLoadingMore(false);
      }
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

  const fetchStockQuotes = useCallback(async (force = false) => {
    const requestId = ++quoteRequestRef.current;
    quoteInFlightRef.current = true;
    setStockQuotesLoading(true);
    setStockQuotesError(undefined);

    try {
      const url = force ? '/api/market-quotes?refresh=1' : '/api/market-quotes';
      const response = await fetch(url, { cache: 'no-store' });
      const payload = await response.json() as {
        quotes?: StockQuote[];
        error?: unknown;
      };

      if (!response.ok) {
        throw new Error(errorText(payload.error, '股價讀取失敗'));
      }

      if (requestId !== quoteRequestRef.current) return;
      setStockQuotes(payload.quotes ?? []);
    } catch (error) {
      if (requestId !== quoteRequestRef.current) return;
      setStockQuotesError(error instanceof Error ? error.message : '股價讀取失敗');
      publishAudioBus({ type: 'cue', id: 'error' });
    } finally {
      if (requestId === quoteRequestRef.current) {
        quoteInFlightRef.current = false;
        setStockQuotesLoading(false);
      }
    }
  }, []);

  const fetchComments = useCallback(async (postId: string, offset = 0) => {
    const requestId = (commentRequestRef.current[postId] ?? 0) + 1;
    commentRequestRef.current[postId] = requestId;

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

      if (commentRequestRef.current[postId] !== requestId) return;

      const comments = (payload.comments ?? []).filter(isComment);
      const previous = offset === 0 ? [] : (commentsByPostRef.current[postId] ?? []);
      const merged = offset === 0
        ? comments
        : [...previous, ...comments].filter((comment, index, all) =>
          all.findIndex((item) => item.id === comment.id) === index
        );

      setCommentErrors((current) => {
        const next = { ...current };
        delete next[postId];
        return next;
      });
      setCommentsByPost((current) => {
        const next = {
          ...current,
          [postId]: merged,
        };
        commentsByPostRef.current = next;
        return next;
      });
      setCommentHasMore((current) => ({
        ...current,
        [postId]: Boolean(payload.hasMore),
      }));
      setCommentCountsByPost((current) => ({
        ...current,
        [postId]: resolveCommentCount({
          stored: current[postId],
          loaded: merged.length,
          hasMore: Boolean(payload.hasMore),
        }),
      }));
    } catch (error) {
      if (commentRequestRef.current[postId] !== requestId) return;
      console.error('Error fetching comments:', error);
      setCommentErrors((current) => ({
        ...current,
        [postId]: '留言暫時讀取失敗，請稍後再試。',
      }));
    } finally {
      if (commentRequestRef.current[postId] === requestId) {
        setCommentLoadingByPost((current) => ({ ...current, [postId]: false }));
      }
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

    if (shouldRefreshStockQuotes(stockQuotesRef.current)) {
      void fetchStockQuotes(true);
    }
  }, [fetchStockQuotes]);

  const handleSelectCategory = useCallback((categoryId: string) => {
    publishAudioBus({ type: 'cue', id: 'click' });
    setMainTab('news');
    setFeedView('today');
    setArchivePostId(null);
    setSelectedCategory(categoryId);
  }, []);

  const handleSelectArchivePost = useCallback((postId: string) => {
    publishAudioBus({ type: 'cue', id: 'tab' });
    setMainTab('news');
    setFeedView('archive');
    setArchivePostId(postId);
    setExpandedPostId(postId);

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

    const alreadyHave = commentsByPostRef.current[post.id]?.some((item) => item.id === comment.id) ?? false;
    setCommentsByPost((current) => {
      const next = {
        ...current,
        [post.id]: mergeComments(current[post.id] ?? [], comment),
      };
      commentsByPostRef.current = next;
      return next;
    });
    if (!alreadyHave) {
      setCommentCountsByPost((current) => ({
        ...current,
        [post.id]: (current[post.id] ?? commentsByPostRef.current[post.id]?.length ?? 0) + 1,
      }));
    }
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

      if (!initialQuotesLoaded || isTaiwanEquitySessionOpen()) {
        void fetchStockQuotes(isTaiwanEquitySessionOpen());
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
              const alreadyHave = commentsByPostRef.current[comment.post_id]?.some(
                (item) => item.id === comment.id,
              ) ?? false;
              setCommentsByPost((current) => {
                if (!(comment.post_id in current)) {
                  return current;
                }

                const next = {
                  ...current,
                  [comment.post_id]: mergeComments(current[comment.post_id] ?? [], comment),
                };
                commentsByPostRef.current = next;
                return next;
              });
              if (!alreadyHave) {
                setCommentCountsByPost((current) => ({
                  ...current,
                  [comment.post_id]: (current[comment.post_id] ?? 0) + 1,
                }));
              }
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

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      if (quoteInFlightRef.current) return;
      if (shouldRefreshStockQuotes(stockQuotesRef.current)) {
        void fetchStockQuotes(true);
      }
    }, 20_000);

    const handleVisibilityChange = () => {
      if (document.visibilityState !== 'visible') return;
      if (quoteInFlightRef.current) return;
      if (shouldRefreshStockQuotes(stockQuotesRef.current)) {
        void fetchStockQuotes(true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchStockQuotes]);

  const feedTitle = feedView === 'archive'
    ? '歷史新聞詳情'
    : selectedCategorySlug === 'ai-trends'
      ? 'AI 趨勢'
      : '今日新聞';

  const renderPostCards = () => {
    if (mainPosts.length === 0) {
      return (
        <div className="rounded-xl border border-line/60 bg-surface px-4 py-12 text-center text-sm text-muted">
          <p>
            {feedView === 'archive'
              ? '找不到這則歷史新聞，請從上方「歷史新聞」選單重新選擇。'
              : selectedCategorySlug === 'ai-trends'
                ? 'AI 趨勢目前沒有符合條件的文章。'
                : '今天還沒有符合條件的新聞，請換個關鍵字或分類，或從上方「歷史新聞」選單瀏覽。'}
          </p>
        </div>
      );
    }

    const isArchiveView = feedView === 'archive';

    return (
      <div
        className={
          isArchiveView
            ? 'mx-auto max-w-4xl space-y-3.5'
            : 'grid grid-cols-1 gap-3.5 xl:grid-cols-2 xl:items-start'
        }
      >
        {mainPosts.map((post) => {
          const comments = commentsByPost[post.id] ?? [];
          const commentCount = displayCommentCount(
            commentCountsByPost[post.id],
            commentsByPost[post.id]?.length,
          );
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
              className={!isArchiveView && isExpanded ? 'xl:col-span-2' : undefined}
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
                          className="rounded-lg bg-elevated/70 p-3"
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
                          <div className="mt-2.5 border-l-2 border-accent/60 bg-surface py-2 pl-3 pr-2.5 rounded-r-md">
                            <p className="mb-1 text-[11px] font-semibold text-accent">Siami AI 回覆</p>
                            <p className="whitespace-pre-line break-words text-sm leading-6 text-ink">
                              {comment.ai_reply}
                            </p>
                          </div>
                        </article>
                      ))
                    ) : (
                      <p className="rounded-lg bg-elevated/60 p-3 text-xs text-muted">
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

      {/* 頂部導覽與主選單 */}
      <header className="site-nav sticky top-0 z-30 border-b border-line/70 bg-surface/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <h1 className="text-base font-bold tracking-tight text-ink">
              <button
                type="button"
                onClick={handleGoToday}
                className="inline-flex min-h-[38px] items-center gap-2 rounded-lg pr-1.5 transition hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                aria-label="SF Siami Feed，回到今日新聞"
                title="回到今日新聞並在盤中更新股價"
              >
                <BrandBadge />
                {' '}
                <span>Siami Feed</span>
              </button>
            </h1>
            <span className="hidden text-xs text-muted xl:inline">
              台股行情 · 即時新聞 · X 動態
            </span>
          </div>

          <nav aria-label="主要分頁" className="order-3 flex w-full flex-wrap items-center gap-1.5 sm:order-2 sm:w-auto">
            <button
              type="button"
              aria-pressed={mainTab === 'news' && feedView === 'today'}
              onClick={handleGoToday}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                mainTab === 'news' && feedView === 'today'
                  ? 'bg-accent-fill text-on-accent'
                  : 'text-ink hover:bg-elevated hover:text-accent'
              }`}
            >
              <Newspaper size={14} aria-hidden="true" />
              <span>今日新聞</span>
              <span
                className={`rounded px-1.5 py-0.5 text-[10px] tabular-nums ${
                  mainTab === 'news' && feedView === 'today'
                    ? 'bg-black/20 text-on-accent'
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
              }}
              className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                mainTab === 'x'
                  ? 'bg-accent-fill text-on-accent'
                  : 'text-ink hover:bg-elevated hover:text-accent'
              }`}
            >
              <Flame size={14} aria-hidden="true" />
              <span>即時 X</span>
            </button>

            {archiveGroups.length > 0 && (
              <NewsArchiveSidebar
                variant="dropdown"
                active={mainTab === 'news' && feedView === 'archive'}
                groups={archiveGroups}
                collapsedDates={collapsedArchiveDates}
                selectedPostId={archivePostId}
                onToggleDate={handleToggleArchiveDate}
                onSelectPost={handleSelectArchivePost}
              />
            )}
          </nav>

          <div className="order-2 flex items-center gap-1.5 sm:order-3">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="開啟介面與朗讀設定"
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-line/70 bg-elevated/60 px-3 py-1.5 text-xs font-medium text-ink transition hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <Settings size={14} aria-hidden="true" />
              <span>設定</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8">
        <OfflineNotice />
        <FeedErrorBoundary>
          <main id="main-content" className="w-full min-w-0">
            {mainTab === 'x' ? (
              <LiveXFeed />
            ) : (
              <>
                {/* 單排 5 檔股價行情條 */}
                <StockTicker
                  quotes={stockQuotes}
                  loading={stockQuotesLoading}
                  refreshing={stockQuotesLoading}
                  error={stockQuotesError}
                  onRefresh={() => void fetchStockQuotes(true)}
                />

                {/* 上方分類快速切換與搜尋篩選列（無外框） */}
                <section
                  role="search"
                  aria-label="搜尋與篩選新聞"
                  className="mb-5 space-y-2.5 border-b border-line/60 pb-4"
                >
                  {categories.length > 0 && (
                    <div role="group" aria-label="分類快速篩選" className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        aria-pressed={selectedCategory === 'all'}
                        onClick={() => handleSelectCategory('all')}
                        className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                          selectedCategory === 'all'
                            ? 'bg-accent-fill text-on-accent'
                            : 'bg-elevated text-muted hover:text-ink'
                        }`}
                      >
                        <Hash size={12} aria-hidden="true" />
                        <span>全部分類</span>
                      </button>
                      {categories.map((category) => {
                        const active = selectedCategory === category.id;
                        return (
                          <button
                            key={category.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => handleSelectCategory(category.id)}
                            className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                              active
                                ? 'bg-accent-fill text-on-accent'
                                : 'bg-elevated text-muted hover:text-ink'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 shrink-0 rounded-full"
                              style={{ backgroundColor: category.color_code }}
                            />
                            <span>{category.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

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
                        className="min-h-[38px] w-full rounded-lg border border-line/70 bg-surface py-1.5 pl-8 pr-8 text-sm text-ink outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20"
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
                        className="select-field min-h-[38px] rounded-lg border border-line/70 bg-surface py-1.5 pl-3 text-xs text-ink outline-none transition focus:border-accent sm:w-40"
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
                    <p role="status" className="text-xs text-muted">
                      分類暫時無法載入，仍可搜尋全部新聞。
                    </p>
                  )}
                </section>

                {/* 列表標題列 */}
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-0.5">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-semibold text-ink">
                      {feedTitle}
                    </h2>
                    <span className="rounded bg-elevated px-2 py-0.5 text-[11px] tabular-nums text-muted">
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
                  <div role="status" aria-live="polite" className="grid grid-cols-1 gap-3.5 py-2 xl:grid-cols-2">
                    {Array.from({ length: 4 }).map((_, index) => (
                      <div
                        key={`post-skeleton-${index}`}
                        aria-hidden="true"
                        className="h-28 animate-pulse rounded-xl border border-line/50 bg-surface motion-reduce:animate-none"
                      />
                    ))}
                    <span className="sr-only">載入新聞中...</span>
                  </div>
                ) : postsError ? (
                  <div role="alert" className="rounded-xl border border-line/70 bg-surface p-4 text-sm text-up">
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
                      <div className="mt-5 flex justify-center">
                        <button
                          type="button"
                          onClick={() => void fetchPosts(queriedCount.current)}
                          disabled={postsLoadingMore}
                          className="inline-flex min-h-[40px] items-center rounded-lg border border-line/70 bg-surface px-5 py-2 text-xs font-medium text-accent transition hover:border-accent hover:bg-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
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
        </FeedErrorBoundary>
      </div>

      <SettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
