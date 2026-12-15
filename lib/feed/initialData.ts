import { createClient } from '@supabase/supabase-js';
import { getTodayTaipeiDateKey } from '@/lib/dates/taipei';
import { fetchStockQuotes, type StockQuote } from '@/lib/market/stockQuotes';
import type { Category, Post, SupabasePostRow } from '@/lib/types';

export const POST_FETCH_LIMIT = 200;
const SSR_TIMEOUT_MS = 3500;

export interface InitialFeedData {
  posts: Post[];
  categories: Category[];
  commentCounts: Record<string, number>;
  stockQuotes: StockQuote[];
  todayDateKey: string;
  initialDataLoaded: boolean;
  initialQuotesLoaded: boolean;
}

export function formatSupabasePost(item: SupabasePostRow): Post {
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

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise.finally(() => {
      if (timer) clearTimeout(timer);
    }),
    new Promise<T>((resolve) => {
      timer = setTimeout(() => resolve(fallback), ms);
    }),
  ]);
}

function createPublicServerSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  return createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      persistSession: false,
    },
  });
}

export async function loadInitialFeedData(): Promise<InitialFeedData> {
  const todayDateKey = getTodayTaipeiDateKey();
  const supabase = createPublicServerSupabaseClient();

  const quotesPromise = withTimeout(
    fetchStockQuotes().catch(() => [] as StockQuote[]),
    SSR_TIMEOUT_MS,
    [] as StockQuote[]
  );

  if (!supabase) {
    const quotes = await quotesPromise;
    const hasValidQuotes = quotes.some((quote) => !quote.error);
    return {
      posts: [],
      categories: [],
      commentCounts: {},
      stockQuotes: hasValidQuotes ? quotes : [],
      todayDateKey,
      initialDataLoaded: false,
      initialQuotesLoaded: hasValidQuotes,
    };
  }

  const postsPromise = withTimeout(
    Promise.resolve(
      supabase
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
        .limit(POST_FETCH_LIMIT)
    ).catch((error: unknown) => ({ data: null, error })),
    SSR_TIMEOUT_MS,
    { data: null, error: new Error('Posts query timed out') }
  );

  const categoriesPromise = withTimeout(
    Promise.resolve(
      supabase
        .from('categories')
        .select('id,name,slug,color_code')
        .order('name', { ascending: true })
    ).catch((error: unknown) => ({ data: null, error })),
    SSR_TIMEOUT_MS,
    { data: null, error: new Error('Categories query timed out') }
  );

  const [postsResult, categoriesResult, quotes] = await Promise.all([
    postsPromise,
    categoriesPromise,
    quotesPromise,
  ]);

  const initialDataLoaded = !postsResult.error && Array.isArray(postsResult.data);
  const posts = initialDataLoaded
    ? (postsResult.data as unknown as SupabasePostRow[]).map(formatSupabasePost)
    : [];
  const categories = !categoriesResult.error && Array.isArray(categoriesResult.data)
    ? (categoriesResult.data as Category[])
    : [];

  let commentCounts: Record<string, number> = {};
  if (posts.length > 0) {
    const postIds = posts.map((post) => post.id);
    const commentsResult = await withTimeout(
      Promise.resolve(
        supabase
          .from('comments')
          .select('post_id')
          .in('post_id', postIds)
      ).catch((error: unknown) => ({ data: null, error })),
      SSR_TIMEOUT_MS,
      { data: null, error: new Error('Comments query timed out') }
    );

    if (!commentsResult.error && Array.isArray(commentsResult.data)) {
      commentCounts = commentsResult.data.reduce<Record<string, number>>((acc, row) => {
        const postId = row.post_id as string | null;
        if (postId) {
          acc[postId] = (acc[postId] ?? 0) + 1;
        }
        return acc;
      }, {});
    }
  }

  const hasValidQuotes = quotes.some((quote) => !quote.error);

  return {
    posts,
    categories,
    commentCounts,
    stockQuotes: hasValidQuotes ? quotes : [],
    todayDateKey,
    initialDataLoaded,
    initialQuotesLoaded: hasValidQuotes,
  };
}
