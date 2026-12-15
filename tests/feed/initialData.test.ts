import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const createServerSupabaseClient = vi.fn();
const fetchStockQuotes = vi.fn();
const getTodayTaipeiDateKey = vi.fn(() => '2026-12-16');

vi.mock('@/lib/supabase-server', () => ({
  createServerSupabaseClient: () => createServerSupabaseClient(),
}));

vi.mock('@/lib/market/stockQuotes', () => ({
  fetchStockQuotes: () => fetchStockQuotes(),
}));

vi.mock('@/lib/dates/taipei', () => ({
  getTodayTaipeiDateKey: () => getTodayTaipeiDateKey(),
}));

const { POST_SELECT, loadInitialFeedData } = await import('@/lib/feed/initialData');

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
    getTodayTaipeiDateKey.mockReturnValue('2026-12-16');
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
});
