import { getQuoteStatus, quoteMove, type StockQuoteStatus } from '@/lib/market/quoteMath';

export type { StockQuoteStatus };

export interface StockQuote {
  symbol: string;
  name: string;
  displayName: string;
  price?: number;
  currency: string;
  previousClose?: number;
  change?: number;
  changePercent?: number;
  marketState: string;
  status: StockQuoteStatus;
  updatedAt?: string;
  sourceUrl: string;
  error?: string;
}

const STOCKS = [
  { symbol: '2330.TW', displayName: '台積電' },
  { symbol: '2603.TW', displayName: '長榮' },
  { symbol: '2615.TW', displayName: '萬海' },
  { symbol: '00403A.TW', displayName: '統一台灣高息動能' },
  { symbol: '0050.TW', displayName: '元大台灣50' },
] as const;

function formatUpdatedAt(value?: number) {
  if (!value) return undefined;

  return new Date(value * 1000).toLocaleString('zh-TW', {
    timeZone: 'Asia/Taipei',
  });
}

function isValidPrice(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

export function resolvePreviousClose(
  meta: {
    previousClose?: number;
    chartPreviousClose?: number;
  },
  closes?: Array<number | null>
): number | undefined {
  if (isValidPrice(meta.previousClose)) {
    return meta.previousClose;
  }

  const validCloses = (closes ?? []).filter(isValidPrice);
  if (validCloses.length >= 2) {
    return validCloses[validCloses.length - 2];
  }

  if (isValidPrice(meta.chartPreviousClose)) {
    return meta.chartPreviousClose;
  }

  return undefined;
}

async function fetchStockQuote(
  stock: typeof STOCKS[number]
): Promise<StockQuote> {
  const response = await fetch(
    `https://query1.finance.yahoo.com/v8/finance/chart/${stock.symbol}?range=5d&interval=1d`,
    {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'SiamiFeed/1.0',
      },
      signal: AbortSignal.timeout(8000),
      next: { revalidate: 60 },
    }
  );

  if (!response.ok) {
    throw new Error(`Yahoo Finance request failed: ${response.status}`);
  }

  const payload = await response.json() as {
    chart?: {
      result?: {
        meta?: {
          symbol?: string;
          shortName?: string;
          regularMarketPrice?: number;
          previousClose?: number;
          chartPreviousClose?: number;
          currency?: string;
          marketState?: string;
          regularMarketTime?: number;
        };
        indicators?: {
          quote?: {
            close?: Array<number | null>;
          }[];
        };
      }[];
    };
  };
  const result = payload.chart?.result?.[0];
  const meta = result?.meta;

  if (!isValidPrice(meta?.regularMarketPrice)) {
    throw new Error('Yahoo Finance response did not include a price');
  }

  const previousClose = resolvePreviousClose(
    meta,
    result?.indicators?.quote?.[0]?.close,
  );

  const { change, changePercent } = quoteMove(
    meta.regularMarketPrice,
    previousClose,
  );

  return {
    symbol: meta.symbol || stock.symbol,
    name: meta.shortName || stock.displayName,
    displayName: stock.displayName,
    price: meta.regularMarketPrice,
    currency: meta.currency || 'TWD',
    previousClose,
    change,
    changePercent,
    marketState: meta.marketState || 'UNKNOWN',
    status: getQuoteStatus(meta.marketState),
    updatedAt: formatUpdatedAt(meta.regularMarketTime),
    sourceUrl: `https://finance.yahoo.com/quote/${stock.symbol}`,
  };
}

function buildErrorQuote(stock: typeof STOCKS[number], error: unknown): StockQuote {
  return {
    symbol: stock.symbol,
    name: stock.displayName,
    displayName: stock.displayName,
    currency: 'TWD',
    marketState: 'UNKNOWN',
    status: 'unknown',
    sourceUrl: `https://finance.yahoo.com/quote/${stock.symbol}`,
    error: error instanceof Error ? error.message : '股價讀取失敗',
  };
}

const QUOTE_TTL_MS = 60_000;

type QuoteCache = {
  storedAt: number;
  quotes: StockQuote[];
};

let quoteCache: QuoteCache | undefined;

export function resetQuoteCache() {
  quoteCache = undefined;
}

export function isQuoteCacheFresh(storedAt: number, now: number, ttlMs = QUOTE_TTL_MS) {
  return now - storedAt < ttlMs;
}

export function getCachedStockQuotes(now = Date.now()): StockQuote[] | null {
  if (quoteCache && isQuoteCacheFresh(quoteCache.storedAt, now)) {
    return quoteCache.quotes;
  }

  return null;
}

export async function fetchStockQuotes(now = Date.now()) {
  // One isolate only. Other instances each keep their own minute. The response
  // Cache-Control is what a shared CDN can honor.
  const cached = getCachedStockQuotes(now);
  if (cached) {
    return cached;
  }

  const quotes = await Promise.all(
    STOCKS.map(async (stock) =>
      fetchStockQuote(stock).catch((error) => buildErrorQuote(stock, error))
    )
  );

  quoteCache = { storedAt: now, quotes };
  return quotes;
}
