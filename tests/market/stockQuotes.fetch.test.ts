import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchStockQuotes } from '@/lib/market/stockQuotes';

describe('fetchStockQuotes', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads meta prices, keeps a failed symbol, and reuses the minute cache', async () => {
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes('2603.TW')) {
        return { ok: false, status: 503, json: async () => ({}) };
      }

      return {
        ok: true,
        json: async () => ({
          chart: {
            result: [{
              meta: {
                symbol: '2330.TW',
                shortName: 'TSMC',
                regularMarketPrice: 100,
                previousClose: 90,
                currency: 'TWD',
                marketState: 'REGULAR',
                regularMarketTime: 1_765_000_000,
              },
            }],
          },
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const first = await fetchStockQuotes(1_000);
    const second = await fetchStockQuotes(2_000);

    expect(first).toHaveLength(5);
    expect(first.some((quote) => quote.error)).toBe(true);
    expect(first.find((quote) => quote.symbol === '2330.TW')?.change).toBe(10);
    expect(second).toBe(first);
    expect(fetchMock).toHaveBeenCalledTimes(5);
  });
});
