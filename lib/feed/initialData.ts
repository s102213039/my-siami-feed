import { getTodayTaipeiDateKey } from '@/lib/dates/taipei';
import { fetchStockQuotes, getCachedStockQuotes, type StockQuote } from '@/lib/market/stockQuotes';
import { morePostsRemain, postRange, readEmbeddedCommentCount } from '@/lib/posts/paging';
import { formatCategoryRow, formatPostRow } from '@/lib/posts/rows';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import type { Category, Post } from '@/lib/types';

export const POST_SELECT = `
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

const SSR_TIMEOUT_MS = 1200;
const FEED_CACHE_TTL_MS = 60_000;

export interface InitialFeedData {
  posts: Post[];
  categories: Category[];
  commentCounts: Record<string, number>;
  postsHasMore: boolean;
  stockQuotes: StockQuote[];
  todayDateKey: string;
  initialDataLoaded: boolean;
  initialCategoriesLoaded: boolean;
  initialQuotesLoaded: boolean;
}

type QueryResult = {
  data: unknown[] | null;
  count?: number | null;
  error: unknown;
};

type FeedCacheEntry = {
  storedAt: number;
  data: InitialFeedData;
};

interface FastFailQueryBuilder {
  retry?: (enabled: boolean) => unknown;
  abortSignal?: (signal: AbortSignal) => unknown;
}

let cachedFeed: FeedCacheEntry | undefined;

export function resetInitialFeedCache() {
  cachedFeed = undefined;
}

function configureFastFailQuery<T extends object>(query: T, signal: AbortSignal): T {
  let current: T = query;
  const retryable = current as FastFailQueryBuilder;
  if (typeof retryable.retry === 'function') {
    current = retryable.retry(false) as T;
  }
  const abortable = current as FastFailQueryBuilder;
  if (typeof abortable.abortSignal === 'function') {
    current = abortable.abortSignal(signal) as T;
  }
  return current;
}

function withTimeout<T>(
  promise: Promise<T>,
  ms: number,
  fallback: T,
  onTimeout?: () => void
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise.finally(() => {
      clearTimeout(timer);
    }),
    new Promise<T>((resolve) => {
      timer = setTimeout(() => {
        onTimeout?.();
        resolve(fallback);
      }, ms);
    }),
  ]);
}

function getServerSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  try {
    return createServerSupabaseClient();
  } catch {
    return null;
  }
}

export async function loadInitialFeedData(options?: {
  timeoutMs?: number;
  awaitQuotes?: boolean;
}): Promise<InitialFeedData> {
  const timeoutMs = options?.timeoutMs ?? SSR_TIMEOUT_MS;
  const awaitQuotes = options?.awaitQuotes ?? true;
  const todayDateKey = getTodayTaipeiDateKey();
  const supabase = getServerSupabaseClient();

  const quotesPromise = awaitQuotes
    ? withTimeout(
        fetchStockQuotes().catch(() => [] as StockQuote[]),
        timeoutMs,
        [] as StockQuote[]
      )
    : Promise.resolve(getCachedStockQuotes() ?? ([] as StockQuote[]));

  if (!supabase) {
    const quotes = await quotesPromise;
    const hasValidQuotes = quotes.some((quote) => !quote.error);
    return {
      posts: [],
      categories: [],
      commentCounts: {},
      postsHasMore: false,
      stockQuotes: hasValidQuotes ? quotes : [],
      todayDateKey,
      initialDataLoaded: false,
      initialCategoriesLoaded: false,
      initialQuotesLoaded: hasValidQuotes,
    };
  }

  const { from, to } = postRange(0);

  const postsController = new AbortController();
  const postsQuery = configureFastFailQuery(
    supabase
      .from('posts')
      .select(POST_SELECT, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to),
    postsController.signal
  );
  const postsPromise = withTimeout<QueryResult>(
    Promise.resolve(postsQuery).catch((error: unknown) => ({ data: null, count: null, error })),
    timeoutMs,
    { data: null, count: null, error: new Error('Posts query timed out') },
    () => postsController.abort()
  );

  const categoriesController = new AbortController();
  const categoriesQuery = configureFastFailQuery(
    supabase
      .from('categories')
      .select('id,name,slug,color_code')
      .order('name', { ascending: true }),
    categoriesController.signal
  );
  const categoriesPromise = withTimeout<QueryResult>(
    Promise.resolve(categoriesQuery).catch((error: unknown) => ({ data: null, error })),
    timeoutMs,
    { data: null, error: new Error('Categories query timed out') },
    () => categoriesController.abort()
  );

  const [postsResult, categoriesResult, quotes] = await Promise.all([
    postsPromise,
    categoriesPromise,
    quotesPromise,
  ]);

  const initialDataLoaded = !postsResult.error && Array.isArray(postsResult.data);
  const rawPosts = initialDataLoaded && postsResult.data ? postsResult.data : [];
  const posts: Post[] = [];
  const commentCounts: Record<string, number> = {};

  for (const row of rawPosts) {
    const post = formatPostRow(row);
    if (!post) continue;
    posts.push(post);
    commentCounts[post.id] = readEmbeddedCommentCount(row);
  }

  const postsHasMore = initialDataLoaded
    ? morePostsRemain(0, rawPosts.length, postsResult.count ?? null)
    : false;

  const initialCategoriesLoaded = !categoriesResult.error && Array.isArray(categoriesResult.data);
  const categories = initialCategoriesLoaded && categoriesResult.data
    ? categoriesResult.data.flatMap((row) => {
        const category = formatCategoryRow(row);
        return category ? [category] : [];
      })
    : [];

  const hasValidQuotes = quotes.some((quote) => !quote.error);

  return {
    posts,
    categories,
    commentCounts,
    postsHasMore,
    stockQuotes: hasValidQuotes ? quotes : [],
    todayDateKey,
    initialDataLoaded,
    initialCategoriesLoaded,
    initialQuotesLoaded: hasValidQuotes,
  };
}

export async function loadCachedInitialFeedData(options?: {
  timeoutMs?: number;
  now?: number;
}): Promise<InitialFeedData> {
  const now = options?.now ?? Date.now();
  const todayDateKey = getTodayTaipeiDateKey();

  if (
    cachedFeed &&
    now - cachedFeed.storedAt < FEED_CACHE_TTL_MS &&
    cachedFeed.data.todayDateKey === todayDateKey
  ) {
    const cachedQuotes = getCachedStockQuotes(now);
    const validQuotes = cachedQuotes && cachedQuotes.some((quote) => !quote.error)
      ? cachedQuotes
      : null;

    if (validQuotes) {
      return {
        ...cachedFeed.data,
        stockQuotes: validQuotes,
        initialQuotesLoaded: true,
      };
    }

    return cachedFeed.data;
  }

  const data = await loadInitialFeedData({
    timeoutMs: options?.timeoutMs,
    awaitQuotes: false,
  });

  if (data.initialDataLoaded) {
    cachedFeed = { storedAt: now, data };
  }

  return data;
}
