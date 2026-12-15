import { getTodayTaipeiDateKey } from '@/lib/dates/taipei';
import { fetchStockQuotes, type StockQuote } from '@/lib/market/stockQuotes';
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

const SSR_TIMEOUT_MS = 3500;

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

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return Promise.race([
    promise.finally(() => {
      clearTimeout(timer);
    }),
    new Promise<T>((resolve) => {
      timer = setTimeout(() => resolve(fallback), ms);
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
}): Promise<InitialFeedData> {
  const timeoutMs = options?.timeoutMs ?? SSR_TIMEOUT_MS;
  const todayDateKey = getTodayTaipeiDateKey();
  const supabase = getServerSupabaseClient();

  const quotesPromise = withTimeout(
    fetchStockQuotes().catch(() => [] as StockQuote[]),
    timeoutMs,
    [] as StockQuote[]
  );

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

  const postsPromise = withTimeout<QueryResult>(
    Promise.resolve(
      supabase
        .from('posts')
        .select(POST_SELECT, { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to)
    ).catch((error: unknown) => ({ data: null, count: null, error })),
    timeoutMs,
    { data: null, count: null, error: new Error('Posts query timed out') }
  );

  const categoriesPromise = withTimeout<QueryResult>(
    Promise.resolve(
      supabase
        .from('categories')
        .select('id,name,slug,color_code')
        .order('name', { ascending: true })
    ).catch((error: unknown) => ({ data: null, error })),
    timeoutMs,
    { data: null, error: new Error('Categories query timed out') }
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
    ? morePostsRemain(0, posts.length, postsResult.count ?? null)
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
