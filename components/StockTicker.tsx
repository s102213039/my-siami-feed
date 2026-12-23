import { memo } from 'react';
import { RefreshCw } from 'lucide-react';
import type { StockQuote } from '@/lib/market/stockQuotes';
import { safeHttpUrl } from '@/lib/url/safeHttpUrl';

interface StockTickerProps {
  quotes: StockQuote[];
  loading?: boolean;
  refreshing?: boolean;
  error?: string;
  onRefresh?: () => void;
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

function getCardTitle(quote: StockQuote) {
  const code = quote.symbol.replace(/\.TW$/i, '');
  return `${code} ${quote.displayName}`;
}

function getSourceLabel(quotes: StockQuote[]) {
  if (quotes.some((quote) => quote.source === 'twse')) {
    return 'TWSE 即時行情';
  }
  if (quotes.some((quote) => quote.source === 'yahoo')) {
    return 'Yahoo 行情';
  }
  return '台股行情';
}

function StockTicker({ quotes, loading, refreshing, error, onRefresh }: StockTickerProps) {
  const isInitialLoading = Boolean(loading && quotes.length === 0);
  const latestUpdatedAt = quotes.find((quote) => quote.updatedAt)?.updatedAt;
  const sourceLabel = getSourceLabel(quotes);

  return (
    <section aria-labelledby="stock-ticker-heading" className="mb-5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h2 id="stock-ticker-heading" className="text-xs font-semibold tracking-wider text-accent">
            即時股價
          </h2>
          <span className="text-[11px] text-muted">
            {sourceLabel}
          </span>
          {latestUpdatedAt && (
            <span className="text-[11px] tabular-nums text-muted">
              更新 {latestUpdatedAt}
            </span>
          )}
        </div>
        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={Boolean(refreshing)}
            aria-label="立即更新股價"
            className="inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border border-line/70 bg-surface px-2.5 py-1 text-[11px] font-medium text-ink transition hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-60"
          >
            <RefreshCw
              size={12}
              aria-hidden="true"
              className={refreshing ? 'animate-spin' : undefined}
            />
            <span>{refreshing ? '更新中' : '更新'}</span>
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-2.5 rounded-lg border border-line/70 bg-surface px-3 py-2 text-xs text-up">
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
        className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5"
      >
        {isInitialLoading ? (
          Array.from({ length: 5 }).map((_, index) => (
            <div
              key={`stock-placeholder-${index}`}
              aria-hidden="true"
              className="h-[68px] animate-pulse rounded-xl border border-line/50 bg-surface motion-reduce:animate-none"
            />
          ))
        ) : (
          quotes.map((quote) => {
            const change = quote.change;
            const hasChange = typeof change === 'number';
            const isUp = hasChange && change > 0;
            const isDown = hasChange && change < 0;
            const accentClass = !hasChange || (!isUp && !isDown)
              ? 'text-muted'
              : isUp
                ? 'text-up'
                : 'text-down';
            const changePrefix = isUp ? '+' : '';
            const sourceUrl = safeHttpUrl(quote.sourceUrl);
            const cardTitle = getCardTitle(quote);
            const statusLabel = getStatusLabel(quote.status);
            const isRegular = quote.status === 'regular';
            const windowHint = sourceUrl ? '（另開新視窗）' : '';
            const ariaLabel = quote.error
              ? `${cardTitle}（${quote.symbol}），${statusLabel}，讀取失敗，稍後重試${windowHint}`
              : `${cardTitle}（${quote.symbol}），${statusLabel}，價格 ${formatNumber(quote.price)}，漲跌 ${changePrefix}${formatNumber(quote.change)}，幅度 ${changePrefix}${formatNumber(quote.changePercent)}%${windowHint}`;
            const cardClass = 'flex min-h-[68px] min-w-0 flex-col justify-between rounded-xl border border-line/70 bg-surface px-3.5 py-2.5 transition hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';
            const cardBody = (
              <>
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-xs font-semibold text-ink">
                    {cardTitle}
                  </span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium leading-none ${
                      isRegular
                        ? 'bg-accent/15 text-accent'
                        : 'bg-elevated text-muted'
                    }`}
                  >
                    {statusLabel}
                  </span>
                </div>

                {quote.error ? (
                  <p className="mt-1.5 text-[11px] text-up">
                    讀取失敗
                  </p>
                ) : (
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <p className="text-base font-bold tabular-nums leading-tight text-ink">
                      {formatNumber(quote.price)}
                    </p>
                    <p className={`truncate text-xs font-medium tabular-nums leading-tight ${accentClass}`}>
                      {changePrefix}{formatNumber(quote.change)} ({changePrefix}{formatNumber(quote.changePercent)}%)
                    </p>
                  </div>
                )}
              </>
            );

            if (!sourceUrl) {
              return (
                <div key={quote.symbol} aria-label={ariaLabel} className={cardClass}>
                  {cardBody}
                </div>
              );
            }

            return (
              <a
                key={quote.symbol}
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={ariaLabel}
                className={cardClass}
              >
                {cardBody}
              </a>
            );
          })
        )}
      </div>
    </section>
  );
}

export default memo(StockTicker);
