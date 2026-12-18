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

  it('falls back to Yahoo meta prices, keeps a failed symbol, and reuses the minute cache', async () => {
    resetQuoteCache();
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes('mis.twse.com.tw')) {
        return { ok: false, status: 503, json: async () => ({}) };
      }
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
    expect(first.find((quote) => quote.symbol === '2330.TW')?.source).toBe('yahoo');
    expect(second).toBe(first);
    expect(fetchMock).toHaveBeenCalledTimes(6);
  });

  it('records an error when TWSE and Yahoo omit the price and does not cache error-only results', async () => {
    resetQuoteCache();
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (String(url).includes('mis.twse.com.tw')) {
        return { ok: true, json: async () => ({ msgArray: [] }) };
      }
      return {
        ok: true,
        json: async () => ({ chart: { result: [{ meta: {} }] } }),
      };
    }));

    const quotes = await fetchStockQuotes(50_000);
    expect(quotes.every((quote) => quote.error)).toBe(true);
    expect(getCachedStockQuotes(51_000)).toBeNull();
  });

  it('parses TWSE real-time MIS quotes including trade.z fallback when z is "-"', async () => {
    resetQuoteCache();
    const tlong = String(new Date('2026-12-18T04:18:05Z').getTime());
    const fetchMock = vi.fn(async (url: string) => {
      expect(String(url)).toContain('mis.twse.com.tw');
      return {
        ok: true,
        json: async () => ({
          msgArray: [
            { c: '2330', n: '台積電', z: '2115.0000', y: '2090.0000', tlong },
            { c: '2603', n: '長榮', z: '-', trade: { z: '256.5000' }, y: '252.0000', tlong },
            { c: '2615', n: '萬海', z: '-', b: '99.2000_99.1000_', y: '99.4000', tlong },
            { c: '00403A', n: '主動統一升級50', z: '-', trade: { z: '7.7000' }, y: '7.8900', tlong },
            { c: '0050', n: '元大台灣50', z: '89.7000', y: '89.9500', tlong },
          ],
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const openTime = new Date('2026-12-18T04:18:10Z').getTime();
    const quotes = await fetchStockQuotes(openTime);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(quotes).toHaveLength(5);
    expect(quotes[0]).toMatchObject({
      symbol: '2330.TW',
      price: 2115,
      previousClose: 2090,
      change: 25,
      status: 'regular',
      source: 'twse',
    });
    expect(quotes[1]).toMatchObject({
      symbol: '2603.TW',
      price: 256.5,
      previousClose: 252,
      change: 4.5,
      source: 'twse',
    });
    expect(quotes[3]).toMatchObject({
      symbol: '00403A.TW',
      displayName: '主動統一升級50',
      price: 7.7,
      previousClose: 7.89,
      source: 'twse',
    });
    expect(quotes[3]?.change).toBeCloseTo(-0.19, 4);
    expect(quotes[4]?.change).toBeCloseTo(-0.25, 4);
  });

  it('bypasses cache when force is true', async () => {
    resetQuoteCache();
    let callCount = 0;
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (String(url).includes('mis.twse.com.tw')) {
        callCount += 1;
        return {
          ok: true,
          json: async () => ({
            msgArray: [
              { c: '2330', z: String(2100 + callCount), y: '2090' },
              { c: '2603', z: '256', y: '252' },
              { c: '2615', z: '99', y: '99.4' },
              { c: '00403A', z: '7.7', y: '7.89' },
              { c: '0050', z: '89.7', y: '89.95' },
            ],
          }),
        };
      }
      return { ok: false, status: 500, json: async () => ({}) };
    }));

    const t = new Date('2026-12-18T04:00:00Z').getTime();
    const first = await fetchStockQuotes(t);
    const second = await fetchStockQuotes(t + 1_000, { force: true });
    expect(first[0]?.price).toBe(2101);
    expect(second[0]?.price).toBe(2102);
  });

  it('fills missing quote fields from the requested symbol', async () => {
    resetQuoteCache();
    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (String(url).includes('mis.twse.com.tw')) {
        return { ok: false, status: 503, json: async () => ({}) };
      }
      return {
        ok: true,
        json: async () => ({
          chart: {
            result: [{
              meta: { regularMarketPrice: 50 },
            }],
          },
        }),
      };
    }));

    const saturdayTime = new Date('2026-12-12T04:00:00Z').getTime();
    const quotes = await fetchStockQuotes(saturdayTime);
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

    vi.stubGlobal('fetch', vi.fn(async (url: string) => {
      if (String(url).includes('mis.twse.com.tw')) {
        return { ok: false, status: 503, json: async () => ({}) };
      }
      return {
        ok: true,
        json: async () => ({
          chart: {
            result: [{
              meta: { regularMarketPrice: 50 },
            }],
          },
        }),
      };
    }));

    const quotes = await fetchStockQuotes(10_000);
    expect(getCachedStockQuotes(20_000)).toBe(quotes);
    expect(getCachedStockQuotes(70_000)).toBeNull();
  });

  it('uses range=1d&interval=1m and resolves chartPreviousClose & currentTradingPeriod when Yahoo omits marketState', async () => {
    resetQuoteCache();
    const nowSec = Math.floor(new Date('2026-12-18T04:00:00Z').getTime() / 1000);
    const fetchMock = vi.fn(async (url: string) => {
      if (String(url).includes('mis.twse.com.tw')) {
        return { ok: false, status: 503, json: async () => ({}) };
      }
      expect(String(url)).toContain('range=1d&interval=1m');
      return {
        ok: true,
        json: async () => ({
          chart: {
            result: [{
              meta: {
                symbol: '2330.TW',
                shortName: 'TSMC',
                regularMarketPrice: 2115,
                chartPreviousClose: 2090,
                currency: 'TWD',
                currentTradingPeriod: {
                  regular: { start: nowSec - 3600, end: nowSec + 3600 },
                },
              },
              indicators: {
                quote: [{
                  close: [2100, null, 2110, 2115],
                }],
              },
            }],
          },
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const quotes = await fetchStockQuotes(nowSec * 1000);
    expect(quotes[0]).toMatchObject({
      price: 2115,
      previousClose: 2090,
      change: 25,
      status: 'regular',
      source: 'yahoo',
    });
  });

  it('resolves previousClose in priority order: previousClose -> chartPreviousClose -> closes[-2]', () => {
    expect(resolvePreviousClose({ previousClose: 100, chartPreviousClose: 90 }, [80, 95, 105])).toBe(100);
    expect(resolvePreviousClose({ chartPreviousClose: 90 }, [80, null, 95, 105])).toBe(90);
    expect(resolvePreviousClose({}, [80, null, 95, 105])).toBe(95);
    expect(resolvePreviousClose({}, [null])).toBeUndefined();
  });
});
