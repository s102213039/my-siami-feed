import { beforeEach, describe, expect, it, vi } from 'vitest';

const generateText = vi.fn();
const from = vi.fn();

vi.mock('ai', () => ({
  generateText: (...args: unknown[]) => generateText(...args),
}));

vi.mock('@ai-sdk/google', () => ({
  google: () => 'gemini',
}));

vi.mock('@/lib/supabase-server', () => ({
  createServerSupabaseClient: () => ({ from }),
}));

const { prepareNewsPostsForInsert, runTaiwanStockNewsDigest } = await import('@/lib/news/taiwanStockNews');

function rss(count: number) {
  const items = Array.from({ length: count }, (_, index) => `
    <item>
      <title>台積電股價 ${index}</title>
      <link>https://example.com/news/${index}</link>
      <description>台積電股價上漲</description>
    </item>
  `).join('');

  return `<rss><channel>${items}</channel></rss>`;
}

function supabaseStub(options?: {
  category?: { data: unknown; error: unknown };
  existing?: { data: unknown; error: unknown };
  insert?: { error: unknown };
}) {
  from.mockImplementation(() => ({
    select: () => ({
      eq: () => ({
        single: async () => options?.category ?? { data: { id: 'finance-id' }, error: null },
      }),
      in: async () => options?.existing ?? { data: [], error: null },
    }),
    insert: async () => options?.insert ?? { error: null },
  }));
}

describe('taiwan stock news digest', () => {
  beforeEach(() => {
    generateText.mockReset();
    from.mockReset();
    vi.unstubAllEnvs();
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (String(url).includes('twse.com.tw')) {
        return { ok: false, status: 500, text: async () => '' };
      }

      return { ok: true, text: async () => rss(6) };
    }));
  });

  it('dedupes feeds and skips the write on a dry run', async () => {
    supabaseStub();

    const prepared = await prepareNewsPostsForInsert();
    expect(prepared.candidates.length).toBeGreaterThanOrEqual(5);
    expect(prepared.usedAi).toBe(false);

    const result = await runTaiwanStockNewsDigest(true);
    expect(result.dryRun).toBe(true);
    expect(result.inserted).toBe(0);
    expect(result.warning).toBeUndefined();
  });

  it('drops posts that already exist and reports a short candidate list', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      text: async () => rss(1),
    })));
    supabaseStub({
      existing: { data: [{ source_url: 'https://example.com/news/0', title: '台積電股價 0' }], error: null },
    });

    const result = await runTaiwanStockNewsDigest(true);
    expect(result.candidates).toBe(1);
    expect(result.skipped).toBe(1);
    expect(result.warning).toContain('低於目標');
  });

  it('inserts fallback posts and uses Gemini when it is enabled', async () => {
    supabaseStub();
    vi.stubEnv('NEWS_DIGEST_USE_AI', 'true');
    vi.stubEnv('GOOGLE_GENERATIVE_AI_API_KEY', 'test-key');
    generateText.mockResolvedValue({
      text: JSON.stringify([{
        title: 'AI 標題',
        summary: 'AI 摘要',
        content: 'AI 內容',
        source_url: 'https://example.com/ai',
      }]),
    });

    const inserted = await runTaiwanStockNewsDigest(false);
    expect(inserted.usedAi).toBe(true);
    expect(inserted.inserted).toBe(1);
    expect(from).toHaveBeenCalled();

    generateText.mockRejectedValueOnce(new Error('gemini down'));
    const fallback = await runTaiwanStockNewsDigest(true);
    expect(fallback.usedAi).toBe(false);
  });

  it('fails when the finance category or insert does not succeed', async () => {
    supabaseStub({ category: { data: null, error: { message: 'missing' } } });
    await expect(runTaiwanStockNewsDigest(false)).rejects.toThrow(/Finance category/);

    supabaseStub({ insert: { error: { message: 'insert failed' } } });
    await expect(runTaiwanStockNewsDigest(false)).rejects.toThrow(/insert failed/);
  });
});
