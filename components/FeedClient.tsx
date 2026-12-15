"use client";

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import PostCard from '@/components/PostCard';
import RelatedXPosts from '@/components/RelatedXPosts';
import StockTicker from '@/components/StockTicker';
import NewsArchiveSidebar from '@/components/NewsArchiveSidebar';
import {
  formatTaipeiDateTime,
  formatTaipeiMonthDay,
  getTaipeiDateKey,
} from '@/lib/dates/taipei';
import { shouldRefreshStockQuotes } from '@/lib/market/shouldRefreshQuotes';
import type { Category, Comment, Post, SupabasePostRow } from '@/lib/types';
import type { StockQuote } from '@/lib/market/stockQuotes';

const LiveXFeed = dynamic(() => import('@/components/LiveXFeed'), {
  loading: () => (
    <div className="py-12 text-center text-sm text-zinc-400">
      載入即時 X 動態中...
    </div>
  ),
});

const POST_FETCH_LIMIT = 200;

type FeedView = 'today' | 'archive';
type MainTab = 'news' | 'x';

interface CommentFormState {
  authorName: string;
  body: string;
  submitting: boolean;
  error?: string;
}

export interface FeedClientProps {
  initialPosts: Post[];
  initialCategories: Category[];
  initialCommentCounts: Record<string, number>;
  initialStockQuotes: StockQuote[];
  initialTodayDateKey: string;
  initialDataLoaded: boolean;
  initialQuotesLoaded: boolean;
}

function formatPost(item: SupabasePostRow): Post {
  const category = Array.isArray(item.categories)
    ? item.categories[0]
    : item.categories;

  return {
    id: item.id,
    category_id: item.category_id || undefined,
    category_slug: category?.slug,
    title: item.title,
    summary: item.summary,
    content: item.content || undefined,
    detail: item.detail || undefined,
    type: item.type,
    category_name: category?.name || '未分類',
    category_color: category?.color_code || '#94a3b8',
    created_at: item.created_at,
    source_url: item.source_url || undefined,
    image_url: item.image_url || undefined,
  };
}

function mergeComments(existing: Comment[], incoming: Comment) {
  if (existing.some((comment) => comment.id === incoming.id)) {
    return existing;
  }

  return [...existing, incoming].sort((a, b) =>
    new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  );
}

export default function FeedClient({
  initialPosts,
  initialCategories,
  initialCommentCounts,
  initialStockQuotes,
  initialTodayDateKey,
  initialDataLoaded,
  initialQuotesLoaded,
}: FeedClientProps) {
  const [posts, setPosts] = useState<Post[]>(initialPosts);
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [commentsByPost, setCommentsByPost] = useState<Record<string, Comment[]>>({});
  const [commentCountsByPost, setCommentCountsByPost] = useState<Record<string, number>>(
    initialCommentCounts
  );
  const [commentLoadingByPost, setCommentLoadingByPost] = useState<Record<string, boolean>>({});
  const [commentForms, setCommentForms] = useState<Record<string, CommentFormState>>({});
  const [expandedPostId, setExpandedPostId] = useState<string | null>(null);
  const [feedView, setFeedView] = useState<FeedView>('today');
  const [archivePostId, setArchivePostId] = useState<string | null>(null);
  const [collapsedArchiveDates, setCollapsedArchiveDates] = useState<Set<string>>(
    () => new Set()
  );
  const [mainTab, setMainTab] = useState<MainTab>('news');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(!initialDataLoaded);
  const [stockQuotes, setStockQuotes] = useState<StockQuote[]>(initialStockQuotes);
  const [stockQuotesLoading, setStockQuotesLoading] = useState(!initialQuotesLoaded);
  const [stockQuotesError, setStockQuotesError] = useState<string | undefined>();

  const fetchPosts = useCallback(async (): Promise<Post[]> => {
    try {
      const { supabase } = await import('@/lib/supabase');
      const { data, error } = await supabase
        .from('posts')
        .select(`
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
              )
            `)
        .order('created_at', { ascending: false })
        .limit(POST_FETCH_LIMIT);

      if (error) throw error;

      const rows = (data ?? []) as unknown as SupabasePostRow[];
      const formattedData = rows.map(formatPost);

      setPosts(formattedData);
      return formattedData;
    } catch (error) {
      console.error('Error fetching posts:', error);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchCategories = useCallback(async () => {
    const { supabase } = await import('@/lib/supabase');
    const { data, error } = await supabase
      .from('categories')
      .select('id,name,slug,color_code')
      .order('name', { ascending: true });

    if (!error) {
      setCategories((data ?? []) as Category[]);
    }
  }, []);

  const fetchStockQuotes = useCallback(async () => {
    setStockQuotesLoading(true);
    setStockQuotesError(undefined);

    try {
      const response = await fetch('/api/market-quotes');
      const payload = await response.json() as {
        quotes?: StockQuote[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || '股價讀取失敗');
      }

      setStockQuotes(payload.quotes ?? []);
    } catch (error) {
      setStockQuotesError(error instanceof Error ? error.message : '股價讀取失敗');
    } finally {
      setStockQuotesLoading(false);
    }
  }, []);

  const fetchCommentCounts = useCallback(async (postIds: string[]) => {
    if (postIds.length === 0) {
      setCommentCountsByPost({});
      return;
    }

    const { supabase } = await import('@/lib/supabase');
    const { data, error } = await supabase
      .from('comments')
      .select('post_id')
      .in('post_id', postIds);

    if (error) {
      console.error('Error fetching comment counts:', error);
      return;
    }

    const counts = (data ?? []).reduce<Record<string, number>>((current, row) => {
      const postId = row.post_id as string | null;

      if (postId) {
        current[postId] = (current[postId] ?? 0) + 1;
      }

      return current;
    }, {});

    setCommentCountsByPost(counts);
  }, []);

  const fetchComments = useCallback(async (postId: string) => {
    setCommentLoadingByPost((current) => ({ ...current, [postId]: true }));

    try {
      const response = await fetch(`/api/comments?postId=${encodeURIComponent(postId)}`);
      const payload = await response.json() as {
        comments?: Comment[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || '留言讀取失敗');
      }

      setCommentsByPost((current) => ({
        ...current,
        [postId]: payload.comments ?? [],
      }));
      setCommentCountsByPost((current) => ({
        ...current,
        [postId]: payload.comments?.length ?? 0,
      }));
    } catch (error) {
      console.error('Error fetching comments:', error);
    } finally {
      setCommentLoadingByPost((current) => ({ ...current, [postId]: false }));
    }
  }, []);

  const todayDateKey = initialTodayDateKey;

  const newsPosts = useMemo(
    () => posts.filter((post) => post.type === 'news'),
    [posts]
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
    setFeedView('today');
    setArchivePostId(null);
    setExpandedPostId(null);

    if (shouldRefreshStockQuotes(stockQuotes)) {
      void fetchStockQuotes();
    }
  }, [fetchStockQuotes, stockQuotes]);

  const handleSelectArchivePost = (postId: string) => {
    setFeedView('archive');
    setArchivePostId(postId);
    setExpandedPostId(postId);

    if (!commentsByPost[postId]) {
      void fetchComments(postId);
    }
  };

  const handleToggleArchiveDate = (dateKey: string) => {
    setCollapsedArchiveDates((current) => {
      const next = new Set(current);
      if (next.has(dateKey)) {
        next.delete(dateKey);
      } else {
        next.add(dateKey);
      }
      return next;
    });
  };

  const handleTogglePost = (postId: string) => {
    const nextPostId = expandedPostId === postId ? null : postId;
    setExpandedPostId(nextPostId);

    if (nextPostId && !commentsByPost[nextPostId]) {
      void fetchComments(nextPostId);
    }
  };

  const updateCommentForm = (
    postId: string,
    patch: Partial<CommentFormState>
  ) => {
    const defaultForm: CommentFormState = {
      authorName: '',
      body: '',
      submitting: false,
    };

    setCommentForms((current) => ({
      ...current,
      [postId]: {
        ...defaultForm,
        ...current[postId],
        ...patch,
      },
    }));
  };

  const handleSubmitComment = async (post: Post) => {
    const form = commentForms[post.id] ?? {
      authorName: '',
      body: '',
      submitting: false,
    };

    if (form.body.trim().length < 2) {
      updateCommentForm(post.id, { error: '請輸入至少 2 個字的留言。' });
      return;
    }

    updateCommentForm(post.id, { submitting: true, error: undefined });

    try {
      const response = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postId: post.id,
          authorName: form.authorName,
          body: form.body,
        }),
      });
      const payload = await response.json() as {
        comment?: Comment;
        error?: string;
      };

      if (!response.ok || !payload.comment) {
        throw new Error(payload.error || '留言送出失敗');
      }

      setCommentsByPost((current) => ({
        ...current,
        [post.id]: mergeComments(current[post.id] ?? [], payload.comment as Comment),
      }));
      updateCommentForm(post.id, { body: '', submitting: false });
    } catch (error) {
      updateCommentForm(post.id, {
        submitting: false,
        error: error instanceof Error ? error.message : '留言送出失敗',
      });
    }
  };

  useEffect(() => {
    let cancelled = false;
    let cleanupSubscription: (() => void) | undefined;

    void Promise.resolve().then(() => {
      if (cancelled) return;

      if (!initialDataLoaded) {
        void fetchPosts().then((loadedPosts) => {
          if (!cancelled) {
            void fetchCommentCounts(loadedPosts.map((post) => post.id));
          }
        });
        void fetchCategories();
      }

      if (!initialQuotesLoaded) {
        void fetchStockQuotes();
      }
    });

    void import('@/lib/supabase').then(({ supabase }) => {
      if (cancelled) return;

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
            console.log('收到新貼文！', payload);
            void fetchPosts();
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
            const comment = payload.new as Comment;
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
    });

    return () => {
      cancelled = true;
      cleanupSubscription?.();
    };
  }, [
    fetchCategories,
    fetchCommentCounts,
    fetchPosts,
    fetchStockQuotes,
    initialDataLoaded,
    initialQuotesLoaded,
  ]);

  const renderPostCards = () => {
    if (mainPosts.length === 0) {
      return (
        <div className="py-20 text-center text-zinc-500">
          <p>
            {feedView === 'archive'
              ? '找不到這則歷史新聞，請從左側重新選擇。'
              : selectedCategorySlug === 'ai-trends'
                ? 'AI 趨勢目前沒有符合條件的文章。'
                : '今天還沒有符合條件的新聞，請換個關鍵字或分類，或稍後再回來看看。'}
          </p>
        </div>
      );
    }

    return (
      <div className="space-y-2">
        {mainPosts.map((post) => {
          const comments = commentsByPost[post.id] ?? [];
          const commentCount = commentsByPost[post.id]?.length
            ?? commentCountsByPost[post.id]
            ?? 0;
          const form = commentForms[post.id] ?? {
            authorName: '',
            body: '',
            submitting: false,
          };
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
              <div className="space-y-4">
                <div>
                  <p className="mb-3 text-xs font-semibold text-zinc-500">
                    留言給 Siami AI，讓它根據這篇文章補充更細的脈絡。
                  </p>
                  <div className="grid gap-3">
                    <input
                      value={form.authorName}
                      onChange={(event) =>
                        updateCommentForm(post.id, { authorName: event.target.value })
                      }
                      placeholder="你的名稱（可留空匿名）"
                      className="rounded-xl border border-[#332721] bg-[#0d0a09] px-4 py-2 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-[#ff7447] focus:ring-2 focus:ring-[#ff7447]/20"
                    />
                    <textarea
                      value={form.body}
                      onChange={(event) =>
                        updateCommentForm(post.id, { body: event.target.value })
                      }
                      placeholder="例如：這件事後續可能影響什麼？有沒有更多背景？"
                      rows={3}
                      className="rounded-xl border border-[#332721] bg-[#0d0a09] px-4 py-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-[#ff7447] focus:ring-2 focus:ring-[#ff7447]/20"
                    />
                    {form.error && (
                      <p className="text-xs text-red-400">{form.error}</p>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleSubmitComment(post)}
                      disabled={form.submitting}
                      className="w-fit rounded-full bg-[#ff7447] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#ff8b63] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {form.submitting ? 'AI 回覆生成中...' : '送出留言並取得 AI 回覆'}
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {commentLoadingByPost[post.id] ? (
                    <p className="text-sm text-zinc-500">讀取留言中...</p>
                  ) : comments.length > 0 ? (
                    comments.map((comment) => (
                      <article
                        key={comment.id}
                        className="rounded-xl border border-[#2a201c] bg-[#120f0e] p-4"
                      >
                        <div className="mb-2 flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-zinc-100">
                            {comment.author_name}
                          </p>
                          <time className="text-xs text-zinc-600">
                            {formatTaipeiDateTime(comment.created_at)}
                          </time>
                        </div>
                        <p className="text-sm leading-6 text-zinc-300">{comment.body}</p>
                        <div className="mt-3 rounded-lg border border-[#ff7447]/20 bg-[#211713] p-3">
                          <p className="mb-1 text-xs font-semibold text-[#ff7447]">Siami AI 回覆</p>
                          <p className="whitespace-pre-line text-sm leading-6 text-zinc-100">
                            {comment.ai_reply}
                          </p>
                        </div>
                      </article>
                    ))
                  ) : (
                    <p className="rounded-xl border border-[#2a201c] bg-[#120f0e] p-4 text-sm text-zinc-500">
                      還沒有留言，成為第一個提問的人吧。
                    </p>
                  )}
                </div>
              </div>
            </PostCard>
          );
        })}
      </div>
    );
  };

  return (
    <main className="min-h-screen bg-[#080604] py-10 px-4 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        {/* 頁首 */}
        <header className="mb-10 text-center">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.32em] text-[#ff7447]">
            AI 與人類共處的新聞聚落
          </p>
          <button
            type="button"
            onClick={handleGoToday}
            className="text-4xl font-bold tracking-tight text-zinc-50 transition hover:text-[#ff7447] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]/40"
            title="回到今日新聞並更新股價（收盤時僅回到今日新聞）"
          >
            Siami Feed
          </button>
          <p className="mt-3 text-sm text-zinc-400">
            即時資訊推送與 AI 對話牆
          </p>
        </header>

        <nav aria-label="主要分頁" className="mb-8 flex justify-center gap-2">
          {([
            ['news', '今日新聞'],
            ['x', '即時 X'],
          ] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={mainTab === value}
              onClick={() => setMainTab(value)}
              className={`rounded-full px-5 py-2 text-sm font-semibold transition ${
                mainTab === value
                  ? 'bg-[#ff7447] text-white'
                  : 'border border-[#332721] bg-[#14100f] text-zinc-300 hover:border-[#ff7447]/50'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        {mainTab === 'x' ? (
          <LiveXFeed />
        ) : (
        <>
        <StockTicker
          quotes={stockQuotes}
          loading={stockQuotesLoading}
          error={stockQuotesError}
        />

        <div className="lg:grid lg:grid-cols-[minmax(220px,260px)_minmax(0,1fr)] lg:items-start lg:gap-6">
          <NewsArchiveSidebar
            groups={archiveGroups}
            collapsedDates={collapsedArchiveDates}
            selectedPostId={archivePostId}
            onToggleDate={handleToggleArchiveDate}
            onSelectPost={handleSelectArchivePost}
          />

          <div className="min-w-0">
        <section className="mb-6 rounded-2xl border border-[#2a201c] bg-[#14100f] p-4 shadow-[0_18px_60px_rgba(0,0,0,0.25)]">
          <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
            <label className="sr-only" htmlFor="feed-search">搜尋新聞</label>
            <input
              id="feed-search"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="搜尋你想看的新聞、議題或關鍵字..."
              className="w-full rounded-xl border border-[#332721] bg-[#0d0a09] px-4 py-3 text-sm text-zinc-100 outline-none transition placeholder:text-zinc-600 focus:border-[#ff7447] focus:ring-2 focus:ring-[#ff7447]/20"
            />
            <label className="sr-only" htmlFor="category-filter">分類</label>
            <select
              id="category-filter"
              value={selectedCategory}
              onChange={(event) => setSelectedCategory(event.target.value)}
              className="w-full appearance-none rounded-xl border border-[#332721] bg-[#0d0a09] bg-[length:12px_8px] bg-[position:right_18px_center] bg-no-repeat px-4 py-3 pr-10 text-sm text-zinc-100 outline-none transition focus:border-[#ff7447] focus:ring-2 focus:ring-[#ff7447]/20"
              style={{
                backgroundImage:
                  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath fill='%23a1a1aa' d='M1 1l5 5 5-5'/%3E%3C/svg%3E\")",
              }}
            >
              <option value="all">全部分類</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>
          <p className="mt-3 text-xs text-zinc-500">
            {selectedCategorySlug === 'ai-trends'
              ? 'AI 趨勢會列出這個分類的文章，不限今天。點選標題可回到今日新聞並在盤中更新股價。'
              : '主畫面預設只顯示今日新聞；較早的新聞請從左側依日期瀏覽。點選標題可回到今日並在盤中更新股價。'}
          </p>
        </section>

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-zinc-50">
            {feedView === 'archive'
              ? '歷史新聞詳情'
              : selectedCategorySlug === 'ai-trends'
                ? 'AI 趨勢'
                : '今日新聞'}
          </h2>
          {feedView === 'archive' && (
            <button
              type="button"
              onClick={handleGoToday}
              className="text-xs font-medium text-[#ff7447] transition hover:text-[#ff8b63]"
            >
              回到今日新聞
            </button>
          )}
        </div>

        {/* 內容區 */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#ff7447]"></div>
          </div>
        ) : (
          renderPostCards()
        )}
          </div>
        </div>
        </>
        )}
      </div>
    </main>
  );
}
