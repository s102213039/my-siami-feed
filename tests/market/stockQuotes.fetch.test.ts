import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  fetchStockQuotes,
  getCachedStockQuotes,
  resetQuoteCache,
  resolvePreviousClose,
} from '@/lib/market/stockQuotes';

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

  it('records an error when Yahoo omits the price', async () => {
    resetQuoteCache();
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({ chart: { result: [{ meta: {} }] } }),
    })));

    const quotes = await fetchStockQuotes(50_000);
    expect(quotes.every((quote) => quote.error)).toBe(true);
  });

  it('fills missing quote fields from the requested symbol', async () => {
    resetQuoteCache();
    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({
        chart: {
          result: [{
            meta: { regularMarketPrice: 50 },
          }],
        },
      }),
    })));

    const quotes = await fetchStockQuotes(80_000);
    expect(quotes[0]).toMatchObject({
      symbol: '2330.TW',
      displayName: '台積電',
      currency: 'TWD',
      price: 50,
      status: 'closed',
    });
    expect(quotes[0]?.change).toBeUndefined();
    expect(quotes[0]?.updatedAt).toBeUndefined();
  });

  it('returns cached quotes via getCachedStockQuotes only while cache is fresh', async () => {
    resetQuoteCache();
    expect(getCachedStockQuotes(1_000)).toBeNull();

    vi.stubGlobal('fetch', vi.fn(async () => ({
      ok: true,
      json: async () => ({
        chart: {
          result: [{
            meta: { regularMarketPrice: 50 },
          }],
        },
      }),
    })));

    const quotes = await fetchStockQuotes(10_000);
    expect(getCachedStockQuotes(20_000)).toBe(quotes);
    expect(getCachedStockQuotes(70_000)).toBeNull();
  });

  it('uses range=5d and falls back to second-to-last valid close after market close', async () => {
    resetQuoteCache();
    const fetchMock = vi.fn(async (url: string) => {
      expect(String(url)).toContain('range=5d&interval=1d');
      return {
        ok: true,
        json: async () => ({
          chart: {
            result: [{
              meta: {
                symbol: '2330.TW',
                shortName: 'TSMC',
                regularMarketPrice: 2020,
                chartPreviousClose: 2110,
                currency: 'TWD',
              },
              indicators: {
                quote: [{
                  close: [2110, null, 2050, 2000, 2020],
                }],
              },
            }],
          },
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const quotes = await fetchStockQuotes(120_000);
    expect(quotes[0]).toMatchObject({
      price: 2020,
      previousClose: 2000,
      change: 20,
      changePercent: 1,
      status: 'closed',
    });
  });

  it('resolves previousClose in priority order: previousClose -> closes[-2] -> chartPreviousClose', () => {
    expect(resolvePreviousClose({ previousClose: 100, chartPreviousClose: 90 }, [80, 95, 105])).toBe(100);
    expect(resolvePreviousClose({ chartPreviousClose: 90 }, [80, null, 95, 105])).toBe(95);
    expect(resolvePreviousClose({ chartPreviousClose: 90 }, [105])).toBe(90);
    expect(resolvePreviousClose({}, [null])).toBeUndefined();
  });
});
