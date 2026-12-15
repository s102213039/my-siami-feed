import type { StockQuote } from '@/lib/market/stockQuotes';

interface StockTickerProps {
  quotes: StockQuote[];
  loading?: boolean;
  error?: string;
}

function formatNumber(value?: number, fractionDigits = 2) {
  if (typeof value !== 'number') return '--';

  return new Intl.NumberFormat('zh-TW', {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits,
  }).format(value);
}

function getStatusLabel(status: StockQuote['status']) {
  if (status === 'regular') return '盤中';
  if (status === 'prepost') return '盤前後';
  if (status === 'closed') return '收盤';
  return '狀態未知';
}

const ETF_SYMBOLS = new Set(['00403A.TW', '0050.TW']);

function getCardTitle(quote: StockQuote) {
  if (ETF_SYMBOLS.has(quote.symbol)) {
    return quote.symbol.replace(/\.TW$/i, '');
  }

  return quote.displayName;
}

export default function StockTicker({ quotes, loading, error }: StockTickerProps) {
  return (
    <section className="mb-6 rounded-xl border border-line bg-surface p-4 shadow-lg">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">
            Market Watch
          </p>
          <h2 className="mt-1 text-lg font-semibold text-ink">
            即時股價
          </h2>
        </div>
        <p className="text-xs text-muted">
          Yahoo Finance 免費行情，約每分鐘更新
        </p>
      </div>

      {error && (
        <p className="rounded-xl border border-line bg-elevated p-3 text-sm text-up">
          {error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {loading && quotes.length === 0 ? (
          Array.from({ length: 5 }).map((_, index) => (
            <div
              key={`stock-placeholder-${index}`}
              className="h-28 animate-pulse rounded-xl border border-line bg-elevated"
            />
          ))
        ) : (
          quotes.map((quote) => {
            const isUp = typeof quote.change === 'number' && quote.change >= 0;
            const accentClass = isUp ? 'text-up' : 'text-down';
            const changePrefix = isUp ? '+' : '';

            return (
              <a
                key={quote.symbol}
                href={quote.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-0 rounded-xl border border-line bg-elevated p-2 transition hover:border-accent"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {getCardTitle(quote)}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {quote.symbol}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-line px-1.5 py-0.5 text-[10px] text-muted">
                    {getStatusLabel(quote.status)}
                  </span>
                </div>

                {quote.error ? (
                  <p className="mt-4 text-xs leading-5 text-up">
                    讀取失敗，稍後重試
                  </p>
                ) : (
                  <>
                    <p className="mt-3 text-xl font-semibold text-ink">
                      {formatNumber(quote.price)}
                    </p>
                    <p className={`mt-1 text-xs font-medium ${accentClass}`}>
                      {changePrefix}{formatNumber(quote.change)} / {changePrefix}{formatNumber(quote.changePercent)}%
                    </p>
                  </>
                )}
              </a>
            );
          })
        )}
      </div>
    </section>
  );
}
