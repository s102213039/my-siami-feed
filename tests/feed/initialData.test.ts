import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const createServerSupabaseClient = vi.fn();
const fetchStockQuotes = vi.fn();
const getCachedStockQuotes = vi.fn();
const getTodayTaipeiDateKey = vi.fn(() => '2026-12-16');

vi.mock('@/lib/supabase-server', () => ({
  createServerSupabaseClient: () => createServerSupabaseClient(),
}));

vi.mock('@/lib/market/stockQuotes', () => ({
  fetchStockQuotes: () => fetchStockQuotes(),
  getCachedStockQuotes: () => getCachedStockQuotes(),
}));

vi.mock('@/lib/dates/taipei', () => ({
  getTodayTaipeiDateKey: () => getTodayTaipeiDateKey(),
}));

const {
  POST_SELECT,
  loadInitialFeedData,
  loadCachedInitialFeedData,
  resetInitialFeedCache,
} = await import('@/lib/feed/initialData');

function mockSupabase(options: {
  posts?: () => Promise<{ data: unknown; count?: number | null; error: unknown }>;
  categories?: () => Promise<{ data: unknown; error: unknown }>;
}) {
  return {
    from: (table: string) => {
      if (table === 'posts') {
        return {
          select: () => ({
            order: () => ({
              range: () => (options.posts ? options.posts() : Promise.resolve({ data: [], count: 0, error: null })),
            }),
          }),
        };
      }

      return {
        select: () => ({
          order: () => (options.categories ? options.categories() : Promise.resolve({ data: [], error: null })),
        }),
      };
    },
  };
}

describe('loadInitialFeedData', () => {
  beforeEach(() => {
    createServerSupabaseClient.mockReset();
    fetchStockQuotes.mockReset();
    getCachedStockQuotes.mockReset();
    getCachedStockQuotes.mockReturnValue(null);
    getTodayTaipeiDateKey.mockReturnValue('2026-12-16');
    resetInitialFeedCache();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('skips Supabase when public env is missing and still keeps valid quotes', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '   ');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
    fetchStockQuotes.mockResolvedValueOnce([
      { symbol: '2330.TW', name: 'TSMC', displayName: '台積電', currency: 'TWD', marketState: 'REGULAR', status: 'regular', sourceUrl: 'https://example.com' },
    ]);

    const result = await loadInitialFeedData();

    expect(createServerSupabaseClient).not.toHaveBeenCalled();
    expect(result.initialDataLoaded).toBe(false);
    expect(result.initialCategoriesLoaded).toBe(false);
    expect(result.initialQuotesLoaded).toBe(true);
    expect(result.stockQuotes).toHaveLength(1);
    expect(result.posts).toEqual([]);
    expect(result.categories).toEqual([]);
    expect(result.commentCounts).toEqual({});
    expect(result.postsHasMore).toBe(false);
    expect(result.todayDateKey).toBe('2026-12-16');
  });

  it('drops error-only or rejected quotes when Supabase env is missing', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
    fetchStockQuotes.mockResolvedValueOnce([
      { symbol: '2330.TW', name: '台積電', displayName: '台積電', currency: 'TWD', marketState: 'UNKNOWN', status: 'unknown', sourceUrl: 'https://example.com', error: 'timeout' },
    ]);

    const errorQuotesResult = await loadInitialFeedData();
    expect(errorQuotesResult.initialQuotesLoaded).toBe(false);
    expect(errorQuotesResult.stockQuotes).toEqual([]);

    fetchStockQuotes.mockRejectedValueOnce(new Error('network down'));
    const rejectedResult = await loadInitialFeedData();
    expect(rejectedResult.initialQuotesLoaded).toBe(false);
    expect(rejectedResult.stockQuotes).toEqual([]);
  });

  it('returns fallback empty feed when createServerSupabaseClient throws', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key');
    createServerSupabaseClient.mockImplementationOnce(() => {
      throw new Error('invalid url');
    });
    fetchStockQuotes.mockResolvedValueOnce([]);

    const result = await loadInitialFeedData();
    expect(result.initialDataLoaded).toBe(false);
    expect(result.initialCategoriesLoaded).toBe(false);
  });

  it('loads posts, embedded comment counts, categories, and pagination metadata', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key');
    fetchStockQuotes.mockResolvedValueOnce([
      { symbol: '2330.TW', name: 'TSMC', displayName: '台積電', currency: 'TWD', marketState: 'CLOSED', status: 'closed', sourceUrl: 'https://example.com' },
    ]);

    createServerSupabaseClient.mockReturnValueOnce(
      mockSupabase({
        posts: async () => ({
          data: [
            {
              id: 'post-1',
              title: '台積電新聞',
              summary: '摘要',
              content: '內文',
              detail: null,
              type: 'news',
              category_id: 'cat-1',
              created_at: '2026-12-16T01:00:00Z',
              source_url: 'https://example.com/1',
              categories: { name: '金融', slug: 'finance', color_code: '#ff7447' },
              comments: [{ count: 3 }],
            },
            {
              id: 123,
              title: 'malformed',
            },
          ],
          count: 25,
          error: null,
        }),
        categories: async () => ({
          data: [
            { id: 'cat-1', name: '金融', slug: 'finance', color_code: '#ff7447' },
            { id: null, name: 'bad' },
          ],
          error: null,
        }),
      })
    );

    const result = await loadInitialFeedData();

    expect(POST_SELECT).toContain('comments(count)');
    expect(result.initialDataLoaded).toBe(true);
    expect(result.initialCategoriesLoaded).toBe(true);
    expect(result.initialQuotesLoaded).toBe(true);
    expect(result.posts).toHaveLength(1);
    expect(result.posts[0]?.id).toBe('post-1');
    expect(result.commentCounts).toEqual({ 'post-1': 3 });
    expect(result.postsHasMore).toBe(true);
    expect(result.categories).toEqual([
      { id: 'cat-1', name: '金融', slug: 'finance', color_code: '#ff7447' },
    ]);
  });

  it('handles null count, query errors, and rejected promises gracefully', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key');
    fetchStockQuotes.mockResolvedValueOnce([]);

    createServerSupabaseClient.mockReturnValueOnce(
      mockSupabase({
        posts: async () => ({
          data: [
            {
              id: 'post-2',
              title: '單則新聞',
              summary: '摘要',
              type: 'news',
              created_at: '2026-12-16T02:00:00Z',
              categories: null,
              comments: [],
            },
          ],
          count: null,
          error: null,
        }),
        categories: async () => ({
          data: null,
          error: new Error('categories failed'),
        }),
      })
    );

    const partial = await loadInitialFeedData();
    expect(partial.initialDataLoaded).toBe(true);
    expect(partial.postsHasMore).toBe(false);
    expect(partial.initialCategoriesLoaded).toBe(false);
    expect(partial.categories).toEqual([]);

    fetchStockQuotes.mockResolvedValueOnce([]);
    createServerSupabaseClient.mockReturnValueOnce(
      mockSupabase({
        posts: async () => Promise.reject(new Error('posts rejected')),
        categories: async () => Promise.reject(new Error('categories rejected')),
      })
    );

    const rejected = await loadInitialFeedData();
    expect(rejected.initialDataLoaded).toBe(false);
    expect(rejected.initialCategoriesLoaded).toBe(false);
    expect(rejected.posts).toEqual([]);
  });

  it('falls back cleanly when queries exceed timeoutMs', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key');

    const never = new Promise<never>(() => {});
    fetchStockQuotes.mockReturnValueOnce(never);
    createServerSupabaseClient.mockReturnValueOnce(
      mockSupabase({
        posts: () => never,
        categories: () => never,
      })
    );

    const timedOut = await loadInitialFeedData({ timeoutMs: 10 });
    expect(timedOut.initialDataLoaded).toBe(false);
    expect(timedOut.initialCategoriesLoaded).toBe(false);
    expect(timedOut.initialQuotesLoaded).toBe(false);
    expect(timedOut.posts).toEqual([]);
    expect(timedOut.categories).toEqual([]);
    expect(timedOut.stockQuotes).toEqual([]);
  });

  it('disables retries and wires abortSignal on query builders, aborting on timeout', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key');
    fetchStockQuotes.mockResolvedValueOnce([]);

    const retryCalls: boolean[] = [];
    const signals: AbortSignal[] = [];

    function makeBuilder() {
      const builder = new Promise<never>(() => {}) as Promise<never> & {
        retry: (enabled: boolean) => typeof builder;
        abortSignal: (signal: AbortSignal) => typeof builder;
      };
      builder.retry = (enabled: boolean) => {
        retryCalls.push(enabled);
        return builder;
      };
      builder.abortSignal = (signal: AbortSignal) => {
        signals.push(signal);
        return builder;
      };
      return builder;
    }

    createServerSupabaseClient.mockReturnValueOnce(
      mockSupabase({
        posts: () => makeBuilder(),
        categories: () => makeBuilder(),
      })
    );

    const timedOut = await loadInitialFeedData({ timeoutMs: 10 });
    expect(timedOut.initialDataLoaded).toBe(false);
    expect(retryCalls).toEqual([false, false]);
    expect(signals).toHaveLength(2);
    expect(signals.every((signal) => signal.aborted)).toBe(true);
  });

  it('skips fetchStockQuotes when awaitQuotes is false and uses cached quotes when warm', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');

    const cold = await loadInitialFeedData({ awaitQuotes: false });
    expect(fetchStockQuotes).not.toHaveBeenCalled();
    expect(cold.initialQuotesLoaded).toBe(false);
    expect(cold.stockQuotes).toEqual([]);

    getCachedStockQuotes.mockReturnValueOnce([
      { symbol: '2330.TW', name: 'TSMC', displayName: '台積電', currency: 'TWD', marketState: 'REGULAR', status: 'regular', sourceUrl: 'https://example.com' },
    ]);
    const warm = await loadInitialFeedData({ awaitQuotes: false });
    expect(fetchStockQuotes).not.toHaveBeenCalled();
    expect(warm.initialQuotesLoaded).toBe(true);
    expect(warm.stockQuotes).toHaveLength(1);

    getCachedStockQuotes.mockReturnValueOnce([
      { symbol: '2330.TW', name: '台積電', displayName: '台積電', currency: 'TWD', marketState: 'UNKNOWN', status: 'unknown', sourceUrl: 'https://example.com', error: 'timeout' },
    ]);
    const errorCached = await loadInitialFeedData({ awaitQuotes: false });
    expect(errorCached.initialQuotesLoaded).toBe(false);
    expect(errorCached.stockQuotes).toEqual([]);
  });
});

describe('loadCachedInitialFeedData', () => {
  beforeEach(() => {
    createServerSupabaseClient.mockReset();
    fetchStockQuotes.mockReset();
    getCachedStockQuotes.mockReset();
    getCachedStockQuotes.mockReturnValue(null);
    getTodayTaipeiDateKey.mockReturnValue('2026-12-16');
    resetInitialFeedCache();
    vi.unstubAllEnvs();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('caches successful feed responses within TTL, updates warm quotes, and invalidates on expiry or date change', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key');

    const postsFn = vi.fn(async () => ({
      data: [
        {
          id: 'post-1',
          title: '台積電新聞',
          summary: '摘要',
          type: 'news',
          created_at: '2026-12-16T01:00:00Z',
          categories: { name: '金融', slug: 'finance', color_code: '#ff7447' },
          comments: [{ count: 1 }],
        },
      ],
      count: 1,
      error: null,
    }));
    const categoriesFn = vi.fn(async () => ({ data: [], error: null }));

    createServerSupabaseClient.mockImplementation(() =>
      mockSupabase({ posts: postsFn, categories: categoriesFn })
    );

    const first = await loadCachedInitialFeedData({ now: 100_000 });
    expect(first.initialDataLoaded).toBe(true);
    expect(first.initialQuotesLoaded).toBe(false);
    expect(fetchStockQuotes).not.toHaveBeenCalled();
    expect(postsFn).toHaveBeenCalledTimes(1);

    const second = await loadCachedInitialFeedData({ now: 120_000 });
    expect(second).toBe(first);
    expect(postsFn).toHaveBeenCalledTimes(1);

    getCachedStockQuotes.mockReturnValueOnce([
      { symbol: '2330.TW', name: 'TSMC', displayName: '台積電', currency: 'TWD', marketState: 'REGULAR', status: 'regular', sourceUrl: 'https://example.com' },
    ]);
    const warmHit = await loadCachedInitialFeedData({ now: 130_000 });
    expect(warmHit.initialQuotesLoaded).toBe(true);
    expect(warmHit.stockQuotes).toHaveLength(1);
    expect(postsFn).toHaveBeenCalledTimes(1);

    const expired = await loadCachedInitialFeedData({ now: 165_000 });
    expect(expired.initialDataLoaded).toBe(true);
    expect(postsFn).toHaveBeenCalledTimes(2);

    getTodayTaipeiDateKey.mockReturnValue('2026-12-17');
    const nextDay = await loadCachedInitialFeedData({ now: 170_000 });
    expect(nextDay.todayDateKey).toBe('2026-12-17');
    expect(postsFn).toHaveBeenCalledTimes(3);
  });

  it('does not cache failed feed responses', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');

    const first = await loadCachedInitialFeedData({ now: 100_000 });
    expect(first.initialDataLoaded).toBe(false);

    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key');
    createServerSupabaseClient.mockReturnValueOnce(
      mockSupabase({
        posts: async () => ({ data: [], count: 0, error: null }),
        categories: async () => ({ data: [], error: null }),
      })
    );

    const second = await loadCachedInitialFeedData({ now: 105_000 });
    expect(second.initialDataLoaded).toBe(true);
    expect(createServerSupabaseClient).toHaveBeenCalledTimes(1);
  });
});
