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
  return '未知';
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
      className="mb-3 rounded-xl border border-line/35 bg-surface px-3 py-2.5"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2 id="stock-ticker-heading" className="text-xs font-semibold tracking-wider text-accent">
            即時股價
          </h2>
          <span className="hidden text-[11px] text-muted sm:inline">
            Yahoo Finance 免費行情
          </span>
        </div>
        <span className="text-[11px] text-muted">
          盤中點 Logo 更新
        </span>
      </div>

      {error && (
        <p role="alert" className="rounded-lg border border-line/40 bg-elevated px-3 py-2 text-xs text-up">
          {error}
        </p>
      )}

      {!loading && quotes.length === 0 && !error && (
        <p className="text-xs text-muted">目前沒有可顯示的行情。</p>
      )}

      {isInitialLoading && (
        <p role="status" className="sr-only">
          即時股價載入中
        </p>
      )}

      <div
        aria-busy={isInitialLoading ? 'true' : undefined}
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5"
      >
        {isInitialLoading ? (
          Array.from({ length: 5 }).map((_, index) => (
            <div
              key={`stock-placeholder-${index}`}
              aria-hidden="true"
              className="h-[68px] animate-pulse rounded-lg border border-line/30 bg-elevated motion-reduce:animate-none"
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
                className="flex min-h-[64px] min-w-0 flex-col justify-between rounded-lg border border-line/30 bg-elevated/70 px-2.5 py-2 transition hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="truncate text-xs font-semibold text-ink">
                    {cardTitle}
                  </span>
                  <span className="shrink-0 rounded border border-line/40 px-1 py-0.5 text-[10px] leading-none text-muted">
                    {statusLabel}
                  </span>
                </div>

                {quote.error ? (
                  <p className="mt-1 text-[11px] text-up">
                    讀取失敗
                  </p>
                ) : (
                  <div className="mt-1 flex items-baseline justify-between gap-1.5 lg:block">
                    <p className="text-sm font-semibold tabular-nums leading-tight text-ink sm:text-[15px]">
                      {formatNumber(quote.price)}
                    </p>
                    <p className={`truncate text-[11px] font-medium tabular-nums leading-tight lg:mt-0.5 ${accentClass}`}>
                      {changePrefix}{formatNumber(quote.change)} ({changePrefix}{formatNumber(quote.changePercent)}%)
                    </p>
                  </div>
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
