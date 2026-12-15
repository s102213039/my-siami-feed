import { memo } from 'react';
import type { StockQuote } from '@/lib/market/stockQuotes';
import { safeHttpUrl } from '@/lib/url/safeHttpUrl';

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

function StockTicker({ quotes, loading, error }: StockTickerProps) {
  const isInitialLoading = Boolean(loading && quotes.length === 0);

  return (
    <section
      aria-labelledby="stock-ticker-heading"
      className="mb-6 rounded-xl border border-line bg-surface p-4 shadow-lg"
    >
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-accent">
            Market Watch
          </p>
          <h2 id="stock-ticker-heading" className="mt-1 text-lg font-semibold text-ink">
            即時股價
          </h2>
        </div>
        <p className="text-xs text-muted">
          Yahoo Finance 免費行情，進入頁面時更新；盤中點標題可再更新
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-line bg-elevated p-3 text-sm text-up">
          {error}
        </p>
      )}

      {!loading && quotes.length === 0 && !error && (
        <p className="text-sm text-muted">目前沒有可顯示的行情。</p>
      )}

      {isInitialLoading && (
        <p role="status" className="sr-only">
          即時股價載入中
        </p>
      )}

      <div
        aria-busy={isInitialLoading ? 'true' : undefined}
        className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5"
      >
        {isInitialLoading ? (
          Array.from({ length: 5 }).map((_, index) => (
            <div
              key={`stock-placeholder-${index}`}
              aria-hidden="true"
              className="h-28 animate-pulse rounded-xl border border-line bg-elevated motion-reduce:animate-none"
            />
          ))
        ) : (
          quotes.map((quote) => {
            const change = quote.change;
            const hasChange = typeof change === 'number';
            const isUp = hasChange && change >= 0;
            const accentClass = !hasChange
              ? 'text-muted'
              : isUp
                ? 'text-up'
                : 'text-down';
            const changePrefix = hasChange && isUp ? '+' : '';
            const sourceUrl = safeHttpUrl(quote.sourceUrl);
            const cardTitle = getCardTitle(quote);
            const statusLabel = getStatusLabel(quote.status);
            const ariaLabel = quote.error
              ? `${cardTitle}（${quote.symbol}），${statusLabel}，讀取失敗，稍後重試（另開新視窗）`
              : `${cardTitle}（${quote.symbol}），${statusLabel}，價格 ${formatNumber(quote.price)}，漲跌 ${changePrefix}${formatNumber(quote.change)}，幅度 ${changePrefix}${formatNumber(quote.changePercent)}%（另開新視窗）`;

            return (
              <a
                key={quote.symbol}
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={ariaLabel}
                className="block min-h-[44px] min-w-0 rounded-xl border border-line bg-elevated p-3 transition hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent sm:p-2.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-ink">
                      {cardTitle}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      {quote.symbol}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-line px-1.5 py-0.5 text-[10px] text-muted">
                    {statusLabel}
                  </span>
                </div>

                {quote.error ? (
                  <p className="mt-4 text-xs leading-5 text-up">
                    讀取失敗，稍後重試
                  </p>
                ) : (
                  <>
                    <p className="mt-3 text-lg font-semibold tabular-nums text-ink sm:text-xl">
                      {formatNumber(quote.price)}
                    </p>
                    <p className={`mt-1 text-xs font-medium tabular-nums break-words ${accentClass}`}>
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

export default memo(StockTicker);
