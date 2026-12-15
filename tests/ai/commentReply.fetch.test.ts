import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('ai', () => ({
  generateText: vi.fn(async () => ({ text: '  模型回覆  ' })),
}));

vi.mock('@ai-sdk/google', () => ({
  google: () => 'gemini',
}));

const { fetchMarketQuote, generateCommentReply } = await import('@/lib/ai/commentReply');
const { generateText } = await import('ai');

const post = {
  title: '台積電消息',
  summary: '摘要',
  content: '內文',
  detail: '細節',
  source_url: 'https://example.com/story',
};

describe('comment reply network edges', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('reads a TSMC quote and ignores a payload without a price', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url: string) => ({
      ok: true,
      json: async () => ({
        chart: {
          result: [{
            meta: String(url).includes('TSM')
              ? { regularMarketPrice: 180, currency: 'USD', symbol: 'TSM', shortName: 'TSMC' }
              : {},
          }],
        },
      }),
    })));

    await expect(fetchMarketQuote('今天天氣')).resolves.toBeUndefined();
    await expect(fetchMarketQuote('TSM price')).resolves.toMatchObject({
      symbol: 'TSM',
      price: 180,
      currency: 'USD',
    });
    await expect(fetchMarketQuote('台積電股價')).resolves.toBeUndefined();

    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({
        chart: {
          result: [{
            meta: { regularMarketPrice: 900, regularMarketTime: 1_765_000_000 },
          }],
        },
      }),
    })));
    await expect(fetchMarketQuote('TSM price')).resolves.toMatchObject({
      symbol: 'TSM',
      name: 'TSMC ADR',
      currency: 'USD',
      price: 900,
    });
    await expect(fetchMarketQuote('2330 股價')).resolves.toMatchObject({
      symbol: '2330.TW',
      name: '台積電',
      currency: 'TWD',
      price: 900,
    });
  });

  it('surfaces a failed quote request and still answers without a model', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, status: 500, json: async () => ({}) })));

    await expect(fetchMarketQuote('台積電股價多少')).rejects.toThrow(/Yahoo Finance/);

    const reply = await generateCommentReply({ post, comment: '這則新聞後續呢' });
    expect(reply).toContain('GOOGLE_GENERATIVE_AI_API_KEY');
  });

  it('falls back when the model throws', async () => {
    vi.stubEnv('GOOGLE_GENERATIVE_AI_API_KEY', 'test-key');
    vi.mocked(generateText).mockRejectedValueOnce(new Error('model down'));

    const reply = await generateCommentReply({ post, comment: '請說明' });
    expect(reply).toContain('GOOGLE_GENERATIVE_AI_API_KEY');
  });

  it('returns the model text when a key is configured', async () => {
    vi.stubEnv('GOOGLE_GENERATIVE_AI_API_KEY', 'test-key');

    await expect(generateCommentReply({
      post,
      comment: '請說明',
      marketQuote: {
        symbol: '2330.TW',
        name: '台積電',
        price: 100,
        currency: 'TWD',
        sourceUrl: 'https://finance.yahoo.com/quote/2330.TW',
      },
    })).resolves.toBe('模型回覆');
  });
});
