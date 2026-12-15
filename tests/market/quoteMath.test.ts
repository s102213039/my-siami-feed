import { describe, expect, it } from 'vitest';
import { isQuoteCacheFresh } from '@/lib/market/stockQuotes';
import { getQuoteStatus, quoteMove } from '@/lib/market/quoteMath';

describe('quote math', () => {
  it('maps Yahoo market states', () => {
    expect(getQuoteStatus('REGULAR')).toBe('regular');
    expect(getQuoteStatus('PRE')).toBe('prepost');
    expect(getQuoteStatus('POST')).toBe('prepost');
    expect(getQuoteStatus('PREPRE')).toBe('prepost');
    expect(getQuoteStatus(undefined)).toBe('closed');
    expect(getQuoteStatus('CLOSED')).toBe('closed');
  });

  it('keeps a quote cache for one minute', () => {
    expect(isQuoteCacheFresh(1_000, 60_999)).toBe(true);
    expect(isQuoteCacheFresh(1_000, 61_000)).toBe(false);
  });

  it('computes change and skips a zero previous close for percent', () => {
    expect(quoteMove(110, 100)).toEqual({ change: 10, changePercent: 10 });
    expect(quoteMove(90, 0)).toEqual({ change: 90, changePercent: undefined });
    expect(quoteMove(90, undefined)).toEqual({ change: undefined, changePercent: undefined });
  });
});
