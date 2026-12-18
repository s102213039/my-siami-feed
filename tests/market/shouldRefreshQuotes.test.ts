import { afterEach, describe, expect, it, vi } from 'vitest';
import type { StockQuote } from '@/lib/market/stockQuotes';
import {
  isTaiwanEquitySessionOpen,
  shouldRefreshStockQuotes,
} from '@/lib/market/shouldRefreshQuotes';

function quote(status: StockQuote['status']): StockQuote {
  return {
    symbol: '2330.TW',
    name: '台積電',
    displayName: '台積電',
    currency: 'TWD',
    marketState: status.toUpperCase(),
    status,
    sourceUrl: 'https://finance.yahoo.com/quote/2330.TW',
  };
}

describe('Taiwan session and quote refresh', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });
  const mondayOpen = new Date('2026-12-14T01:00:00Z');
  const mondayBeforeClose = new Date('2026-12-14T05:29:00Z');
  const mondayClose = new Date('2026-12-14T05:30:00Z');
  const saturday = new Date('2026-12-12T02:00:00Z');

  it('treats weekdays 09:00-13:30 Taipei as the cash session', () => {
    expect(isTaiwanEquitySessionOpen(mondayOpen)).toBe(true);
    expect(isTaiwanEquitySessionOpen(mondayBeforeClose)).toBe(true);
    expect(isTaiwanEquitySessionOpen(mondayClose)).toBe(false);
    expect(isTaiwanEquitySessionOpen(saturday)).toBe(false);
  });

  it('refreshes while any quote is still trading', () => {
    expect(shouldRefreshStockQuotes([quote('regular')], saturday)).toBe(true);
    expect(shouldRefreshStockQuotes([quote('prepost')], saturday)).toBe(true);
  });

  it('refreshes during Taiwan cash session even if cached quotes say closed', () => {
    expect(shouldRefreshStockQuotes([quote('closed'), quote('closed')], mondayOpen)).toBe(true);
    expect(shouldRefreshStockQuotes([quote('closed'), quote('closed')], mondayClose)).toBe(false);
    expect(shouldRefreshStockQuotes([quote('closed'), quote('closed')], saturday)).toBe(false);
  });

  it('closes the session when the clock parts are incomplete', () => {
    const original = Intl.DateTimeFormat.prototype.formatToParts;
    Intl.DateTimeFormat.prototype.formatToParts = () => [{ type: 'weekday', value: 'Mon' }];

    try {
      expect(isTaiwanEquitySessionOpen(new Date('2026-12-14T01:00:00Z'))).toBe(false);
    } finally {
      Intl.DateTimeFormat.prototype.formatToParts = original;
    }
  });

  it('falls back to the Taipei session when status is unknown', () => {
    expect(shouldRefreshStockQuotes([quote('unknown')], mondayOpen)).toBe(true);
    expect(shouldRefreshStockQuotes([], saturday)).toBe(false);
  });
});
