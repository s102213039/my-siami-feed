import { beforeEach, describe, expect, it, vi } from 'vitest';

const fetchStockQuotes = vi.fn();

vi.mock('@/lib/market/stockQuotes', () => ({
  fetchStockQuotes: (...args: unknown[]) => fetchStockQuotes(...args),
}));

const { GET } = await import('@/app/api/market-quotes/route');

describe('market quotes route', () => {
  beforeEach(() => {
    fetchStockQuotes.mockReset();
  });

  it('returns quotes with a shared cache header', async () => {
    fetchStockQuotes.mockResolvedValueOnce([{ symbol: '2330.TW' }]);

    const response = await GET();
    const body = await response.json() as { quotes: { symbol: string }[] };

    expect(response.status).toBe(200);
    expect(body.quotes[0]?.symbol).toBe('2330.TW');
    expect(response.headers.get('cache-control')).toContain('s-maxage=60');
  });

  it('hides upstream failures', async () => {
    fetchStockQuotes.mockRejectedValueOnce(new Error('yahoo down'));

    const response = await GET();
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: '股價讀取失敗' });
  });
});
