import { getQuoteStatus, quoteMove, type StockQuoteStatus } from '@/lib/market/quoteMath';
import { isTaiwanEquitySessionOpen } from '@/lib/market/shouldRefreshQuotes';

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
  source?: 'twse' | 'yahoo';
  sourceUrl: string;
  error?: string;
}

const STOCKS = [
  { symbol: '2330.TW', twseCode: '2330', displayName: '台積電' },
  { symbol: '2603.TW', twseCode: '2603', displayName: '長榮' },
  { symbol: '2615.TW', twseCode: '2615', displayName: '萬海' },
  { symbol: '00403A.TW', twseCode: '00403A', displayName: '主動統一升級50' },
  { symbol: '0050.TW', twseCode: '0050', displayName: '元大台灣50' },
] as const;

type StockConfig = (typeof STOCKS)[number];

function formatUpdatedAtFromMs(ms?: number) {
  if (!ms || !Number.isFinite(ms)) return undefined;

  return new Date(ms).toLocaleString('zh-TW', {
    timeZone: 'Asia/Taipei',
    hour12: false,
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function formatUpdatedAt(value?: number) {
  if (!value) return undefined;
  return formatUpdatedAtFromMs(value * 1000);
}

function isValidPrice(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0;
}

function parsePositiveNumber(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return isValidPrice(value) ? value : undefined;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed || trimmed === '-') return undefined;
    const parsed = Number(trimmed);
    return isValidPrice(parsed) ? parsed : undefined;
  }
  return undefined;
}

function firstBookPrice(book?: string): number | undefined {
  if (!book) return undefined;
  for (const token of book.split('_')) {
    const parsed = parsePositiveNumber(token);
    if (parsed !== undefined) return parsed;
  }
  return undefined;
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

  if (isValidPrice(meta.chartPreviousClose)) {
    return meta.chartPreviousClose;
  }

  const validCloses = (closes ?? []).filter(isValidPrice);
  if (validCloses.length >= 2) {
    return validCloses[validCloses.length - 2];
  }

  return undefined;
}

interface YahooTradingWindow {
  start?: number;
  end?: number;
}

export function resolveYahooMarketStatus(
  meta: {
    marketState?: string;
    currentTradingPeriod?: {
      pre?: YahooTradingWindow;
      regular?: YahooTradingWindow;
      post?: YahooTradingWindow;
    };
  },
  now = Date.now(),
): { marketState: string; status: StockQuoteStatus } {
  if (meta.marketState && meta.marketState.trim().length > 0) {
    const status = getQuoteStatus(meta.marketState);
    return { marketState: meta.marketState, status };
  }

  const nowSec = Math.floor(now / 1000);
  const regular = meta.currentTradingPeriod?.regular;
  if (typeof regular?.start === 'number' && typeof regular?.end === 'number') {
    if (nowSec >= regular.start && nowSec < regular.end) {
      return { marketState: 'REGULAR', status: 'regular' };
    }
    const pre = meta.currentTradingPeriod?.pre;
    if (typeof pre?.start === 'number' && typeof pre?.end === 'number' && pre.end > pre.start && nowSec >= pre.start && nowSec < pre.end) {
      return { marketState: 'PRE', status: 'prepost' };
    }
    const post = meta.currentTradingPeriod?.post;
    if (typeof post?.start === 'number' && typeof post?.end === 'number' && post.end > post.start && nowSec >= post.start && nowSec < post.end) {
      return { marketState: 'POST', status: 'prepost' };
    }
    return { marketState: 'CLOSED', status: 'closed' };
  }

  const open = isTaiwanEquitySessionOpen(new Date(now));
  return open
    ? { marketState: 'REGULAR', status: 'regular' }
    : { marketState: 'CLOSED', status: 'closed' };
}

interface TwseMsgItem {
  c?: string;
  n?: string;
  z?: string;
  pz?: string;
  y?: string;
  a?: string;
  b?: string;
  tlong?: string;
  trade?: {
    z?: string | number;
  };
}

async function fetchTwseQuotes(now: number): Promise<Map<string, StockQuote>> {
  const exCh = STOCKS.map((stock) => `tse_${stock.twseCode}.tw`).join('|');
  const response = await fetch(
    `https://mis.twse.com.tw/stock/api/getStockInfo.jsp?ex_ch=${encodeURIComponent(exCh)}&json=1&delay=0`,
    {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'Mozilla/5.0',
        Referer: 'https://mis.twse.com.tw/stock/fibest.jsp',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(5000),
    },
  );

  if (!response.ok) {
    throw new Error(`TWSE MIS request failed: ${response.status}`);
  }

  const payload = await response.json() as { msgArray?: TwseMsgItem[] };
  const rows = Array.isArray(payload.msgArray) ? payload.msgArray : [];
  const byCode = new Map<string, TwseMsgItem>();
  for (const row of rows) {
    if (typeof row.c === 'string' && row.c.trim()) {
      byCode.set(row.c.trim().toUpperCase(), row);
    }
  }

  const open = isTaiwanEquitySessionOpen(new Date(now));
  const status: StockQuoteStatus = open ? 'regular' : 'closed';
  const marketState = open ? 'REGULAR' : 'CLOSED';
  const result = new Map<string, StockQuote>();

  for (const stock of STOCKS) {
    const item = byCode.get(stock.twseCode.toUpperCase());
    if (!item) continue;

    const price =
      parsePositiveNumber(item.z) ??
      parsePositiveNumber(item.trade?.z) ??
      parsePositiveNumber(item.pz) ??
      firstBookPrice(item.b) ??
      firstBookPrice(item.a) ??
      parsePositiveNumber(item.y);

    if (price === undefined) continue;

    const previousClose = parsePositiveNumber(item.y);
    const { change, changePercent } = quoteMove(price, previousClose);
    const updatedAt = formatUpdatedAtFromMs(parsePositiveNumber(item.tlong));

    result.set(stock.symbol, {
      symbol: stock.symbol,
      name: item.n?.trim() || stock.displayName,
      displayName: stock.displayName,
      price,
      currency: 'TWD',
      previousClose,
      change,
      changePercent,
      marketState,
      status,
      updatedAt,
      source: 'twse',
      sourceUrl: `https://finance.yahoo.com/quote/${stock.symbol}`,
    });
  }

  return result;
}

async function fetchYahooStockQuote(
  stock: StockConfig,
  now: number,
): Promise<StockQuote> {
  const response = await fetch(
    `https://query1.finance.yahoo.com/v8/finance/chart/${stock.symbol}?range=1d&interval=1m`,
    {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'SiamiFeed/1.0',
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(6000),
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
          currentTradingPeriod?: {
            pre?: YahooTradingWindow;
            regular?: YahooTradingWindow;
            post?: YahooTradingWindow;
          };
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

  const resolvedState = resolveYahooMarketStatus(meta, now);

  return {
    symbol: meta.symbol || stock.symbol,
    name: meta.shortName || stock.displayName,
    displayName: stock.displayName,
    price: meta.regularMarketPrice,
    currency: meta.currency || 'TWD',
    previousClose,
    change,
    changePercent,
    marketState: resolvedState.marketState,
    status: resolvedState.status,
    updatedAt: formatUpdatedAt(meta.regularMarketTime),
    source: 'yahoo',
    sourceUrl: `https://finance.yahoo.com/quote/${stock.symbol}`,
  };
}

function buildErrorQuote(stock: StockConfig, error: unknown): StockQuote {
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
const ACTIVE_QUOTE_TTL_MS = 15_000;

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

function currentQuoteTtlMs(now: number): number {
  return isTaiwanEquitySessionOpen(new Date(now)) ? ACTIVE_QUOTE_TTL_MS : QUOTE_TTL_MS;
}

export function getCachedStockQuotes(now = Date.now()): StockQuote[] | null {
  if (quoteCache && isQuoteCacheFresh(quoteCache.storedAt, now, currentQuoteTtlMs(now))) {
    return quoteCache.quotes;
  }

  return null;
}

export async function fetchStockQuotes(
  now = Date.now(),
  options?: { force?: boolean },
) {
  // One isolate only. Other instances each keep their own cache window.
  // The response Cache-Control is what a shared CDN can honor.
  if (!options?.force) {
    const cached = getCachedStockQuotes(now);
    if (cached) {
      return cached;
    }
  }

  const twseQuotes = await fetchTwseQuotes(now).catch(() => new Map<string, StockQuote>());

  const quotes = await Promise.all(
    STOCKS.map(async (stock) => {
      const twseQuote = twseQuotes.get(stock.symbol);
      if (twseQuote) {
        return twseQuote;
      }
      return fetchYahooStockQuote(stock, now).catch((error) => buildErrorQuote(stock, error));
    })
  );

  if (quotes.some((quote) => !quote.error)) {
    quoteCache = { storedAt: now, quotes };
  }

  return quotes;
}
