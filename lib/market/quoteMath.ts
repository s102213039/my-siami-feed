export type StockQuoteStatus = 'regular' | 'closed' | 'prepost' | 'unknown';

export function getQuoteStatus(marketState?: string): StockQuoteStatus {
  if (!marketState) return 'closed';

  if (marketState === 'REGULAR') return 'regular';
  if (marketState === 'PRE' || marketState === 'POST' || marketState === 'PREPRE') {
    return 'prepost';
  }

  return 'closed';
}

export function quoteMove(price?: number, previousClose?: number) {
  const change = typeof price === 'number' && typeof previousClose === 'number'
    ? price - previousClose
    : undefined;
  const changePercent = typeof change === 'number' && previousClose
    ? (change / previousClose) * 100
    : undefined;

  return { change, changePercent };
}
