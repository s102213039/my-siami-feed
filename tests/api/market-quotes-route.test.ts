import { beforeEach, describe, expect, it, vi } from 'vitest';
import { allowPublicRead, resetCommentPostLimit } from '@/lib/comments/rateLimit';

const fetchStockQuotes = vi.fn();

vi.mock('@/lib/market/stockQuotes', () => ({
  fetchStockQuotes: (...args: unknown[]) => fetchStockQuotes(...args),
}));

const { GET, dynamic } = await import('@/app/api/market-quotes/route');

describe('market quotes route', () => {
  beforeEach(() => {
    fetchStockQuotes.mockReset();
    resetCommentPostLimit();
  });

  it('returns quotes with a short shared cache header and force-dynamic', async () => {
    fetchStockQuotes.mockResolvedValueOnce([{ symbol: '2330.TW' }]);

    const response = await GET(new Request('http://localhost/api/market-quotes', {
      headers: { 'x-forwarded-for': '203.0.113.8, 10.0.0.1' },
    }));
    const body = await response.json() as { quotes: { symbol: string }[] };

    expect(response.status).toBe(200);
    expect(body.quotes[0]?.symbol).toBe('2330.TW');
    expect(dynamic).toBe('force-dynamic');
    expect(fetchStockQuotes).toHaveBeenCalledWith(expect.any(Number), { force: false });
    expect(response.headers.get('cache-control')).toContain('s-maxage=15');
  });

  it('bypasses cache when refresh=1 is requested', async () => {
    fetchStockQuotes.mockResolvedValueOnce([{ symbol: '2330.TW' }]);

    const response = await GET(new Request('http://localhost/api/market-quotes?refresh=1', {
      headers: { 'x-forwarded-for': '203.0.113.10' },
    }));

    expect(response.status).toBe(200);
    expect(fetchStockQuotes).toHaveBeenCalledWith(expect.any(Number), { force: true });
    expect(response.headers.get('cache-control')).toBe('no-store');
  });

  it('rejects unexpected query parameters', async () => {
    const response = await GET(new Request('http://localhost/api/market-quotes?debug=1'));
    expect(response.status).toBe(400);
    expect(fetchStockQuotes).not.toHaveBeenCalled();
  });

  it('hides upstream failures', async () => {
    fetchStockQuotes.mockRejectedValueOnce(new Error('yahoo down'));

    const response = await GET(new Request('http://localhost/api/market-quotes', {
      headers: { 'x-real-ip': '203.0.113.9' },
    }));
    expect(response.status).toBe(500);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(await response.json()).toEqual({
      error: { code: 'QUOTE_FAILED', message: '股價讀取失敗' },
    });
  });

  it('returns 429 after the public read limit', async () => {
    const now = Date.now();
    for (let attempt = 0; attempt < 60; attempt += 1) {
      allowPublicRead('203.0.113.50', now);
    }

    const response = await GET(new Request('http://localhost/api/market-quotes', {
      headers: { 'x-forwarded-for': '203.0.113.50' },
    }));
    expect(response.status).toBe(429);
  });
});
