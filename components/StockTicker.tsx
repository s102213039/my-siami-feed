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
  return (
    <section className="mb-6 rounded-2xl border border-[#2a201c] bg-[#14100f] p-4 shadow-[0_18px_60px_rgba(0,0,0,0.25)]">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#ff7447]">
            Market Watch
          </p>
          <h2 className="mt-1 text-lg font-semibold text-zinc-50">
            即時股價
          </h2>
        </div>
        <p className="text-xs text-zinc-400">
          Yahoo Finance 免費行情，進入頁面時更新；盤中點標題可再更新
        </p>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-500/20 bg-red-500/10 p-3 text-sm text-red-300">
          {error}
        </p>
      )}

      {!loading && quotes.length === 0 && !error && (
        <p className="text-sm text-zinc-400">目前沒有可顯示的行情。</p>
      )}

      <div
        className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:grid-cols-5 lg:overflow-visible"
        tabIndex={0}
        role="region"
        aria-label="個股行情，可左右捲動"
      >
        {loading && quotes.length === 0 ? (
          <>
            <span role="status" className="sr-only">股價載入中</span>
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={`stock-placeholder-${index}`}
                className="h-28 w-36 shrink-0 animate-pulse rounded-xl border border-[#2a201c] bg-[#0d0a09] motion-reduce:animate-none lg:w-auto"
              />
            ))}
          </>
        ) : (
          quotes.map((quote) => {
            const change = quote.change;
            const hasChange = typeof change === 'number';
            const isUp = hasChange && change >= 0;
            const accentClass = !hasChange
              ? 'text-zinc-400'
              : isUp
                ? 'text-red-300'
                : 'text-emerald-300';
            const changePrefix = hasChange && isUp ? '+' : '';
            const sourceUrl = safeHttpUrl(quote.sourceUrl);

            return (
              <a
                key={quote.symbol}
                href={sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-36 shrink-0 rounded-xl border border-[#2a201c] bg-[#0d0a09] p-2 transition hover:border-[#ff7447]/60 hover:bg-[#17110f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff7447]/40 lg:w-auto"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-zinc-50">
                      {getCardTitle(quote)}
                      <span className="sr-only">（另開視窗）</span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-zinc-400">
                      {quote.symbol}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-[#2a201c] px-1.5 py-0.5 text-[10px] text-zinc-400">
                    {getStatusLabel(quote.status)}
                  </span>
                </div>

                {quote.error ? (
                  <p className="mt-4 text-xs leading-5 text-red-300">
                    讀取失敗，稍後重試
                  </p>
                ) : (
                  <>
                    <p className="mt-3 text-xl font-semibold text-zinc-50">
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

export default memo(StockTicker);
