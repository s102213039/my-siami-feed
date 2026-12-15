'use client';

import Link from 'next/link';
import { ContrastTable } from '@/components/ContrastTable';
import type { GalleryTheme } from '@/lib/galleryThemes';
import { InlineSvg } from '@/components/InlineSvg';
import PostCard from '@/components/PostCard';
import StockTicker from '@/components/StockTicker';
import { ReadingControl } from '@/components/ReadingControl';
import { ThemeToggle } from '@/components/ThemeToggle';
import type { StockQuote } from '@/lib/market/stockQuotes';

const COLOR_TOKENS = [
  { token: 'bg', className: 'bg-bg' },
  { token: 'surface', className: 'bg-surface' },
  { token: 'elevated', className: 'bg-elevated' },
  { token: 'ink', className: 'bg-ink' },
  { token: 'muted', className: 'bg-muted' },
  { token: 'line', className: 'bg-line' },
  { token: 'accent', className: 'bg-accent' },
  { token: 'accent-fill', className: 'bg-accent-fill' },
  { token: 'up', className: 'bg-up' },
  { token: 'down', className: 'bg-down' },
] as const;

const CATEGORY_COLORS = [
  { name: 'cat-ai', className: 'bg-cat-ai text-on-cat' },
  { name: 'cat-finance', className: 'bg-cat-finance text-on-cat' },
  { name: 'cat-chat', className: 'bg-cat-chat text-on-cat' },
] as const;

// 間距刻度沒有 --space-7，從 6 直接到 8。
const SPACE_STEPS = [
  { step: 1, className: 'w-[var(--space-1)]' },
  { step: 2, className: 'w-[var(--space-2)]' },
  { step: 3, className: 'w-[var(--space-3)]' },
  { step: 4, className: 'w-[var(--space-4)]' },
  { step: 5, className: 'w-[var(--space-5)]' },
  { step: 6, className: 'w-[var(--space-6)]' },
  { step: 8, className: 'w-[var(--space-8)]' },
] as const;

const RADII = [
  { name: 'rounded-sm', className: 'rounded-sm' },
  { name: 'rounded-md', className: 'rounded-md' },
  { name: 'rounded-lg', className: 'rounded-lg' },
  { name: 'rounded-xl', className: 'rounded-xl' },
] as const;

const SHADOWS = [
  { name: 'shadow-sm', className: 'shadow-sm' },
  { name: 'shadow-md', className: 'shadow-md' },
  { name: 'shadow-lg', className: 'shadow-lg' },
] as const;

const HEROES = [
  { name: 'ai-trends-hero.svg', title: 'AI 趨勢主視覺' },
  { name: 'ai-trends-empty.svg', title: 'AI 趨勢空狀態' },
  { name: 'finance-hero.svg', title: '金融市場主視覺' },
  { name: 'finance-empty.svg', title: '金融市場空狀態' },
  { name: 'chat-hero.svg', title: '與 AI 對話主視覺' },
  { name: 'chat-empty.svg', title: '與 AI 對話空狀態' },
  { name: 'live-hero.svg', title: '即時 X 主視覺' },
  { name: 'live-empty.svg', title: '即時 X 空狀態' },
  { name: 'empty.svg', title: '空狀態' },
  { name: 'error.svg', title: '錯誤頁' },
] as const;

const FINANCE_CHARTS = [
  { name: 'finance/trend.svg', title: '走勢圖' },
  { name: 'finance/candles.svg', title: 'K 線圖' },
  { name: 'finance/pie.svg', title: '圓餅圖' },
] as const;

const BANNERS = [
  { name: 'banners/ai.svg', title: 'AI 橫幅' },
  { name: 'banners/finance.svg', title: '金融橫幅' },
  { name: 'banners/chat.svg', title: '對話橫幅' },
  { name: 'banners/live.svg', title: '即時橫幅' },
] as const;

const BANNER_ICONS = [
  { name: 'banners/ai/flare.svg', title: '閃光' },
  { name: 'banners/ai/link.svg', title: '連結' },
  { name: 'banners/ai/chip.svg', title: '晶片' },
  { name: 'banners/ai/arc.svg', title: '弧線' },
  { name: 'banners/ai/page.svg', title: '頁面' },
  { name: 'banners/ai/pulse.svg', title: '脈衝' },
  { name: 'banners/finance/bar.svg', title: '長條' },
  { name: 'banners/finance/wick.svg', title: '影線' },
  { name: 'banners/finance/slice.svg', title: '切片' },
  { name: 'banners/finance/coin.svg', title: '錢幣' },
  { name: 'banners/finance/vault.svg', title: '金庫' },
  { name: 'banners/finance/axis.svg', title: '軸線' },
  { name: 'banners/chat/bubble.svg', title: '對話泡' },
  { name: 'banners/chat/reply.svg', title: '回覆' },
  { name: 'banners/chat/pen.svg', title: '書寫' },
  { name: 'banners/chat/quote.svg', title: '引述' },
  { name: 'banners/chat/ear.svg', title: '聆聽' },
  { name: 'banners/chat/thread.svg', title: '討論串' },
  { name: 'banners/live/pulse.svg', title: '脈衝' },
  { name: 'banners/live/card.svg', title: '貼文' },
  { name: 'banners/live/tower.svg', title: '塔台' },
  { name: 'banners/live/clock.svg', title: '時間' },
  { name: 'banners/live/pin.svg', title: '釘選' },
  { name: 'banners/live/inbox.svg', title: '收件' },
] as const;

const ICONS = [
  { name: 'ai/spark.svg', title: '火花' },
  { name: 'ai/nodes.svg', title: '節點' },
  { name: 'ai/chip.svg', title: '晶片' },
  { name: 'ai/signal.svg', title: '訊號' },
  { name: 'ai/layers.svg', title: '層次' },
  { name: 'ai/orbit.svg', title: '軌道' },
  { name: 'ai/book.svg', title: '書本' },
  { name: 'ai/wave.svg', title: '波動' },
  { name: 'finance/candle.svg', title: 'K 線' },
  { name: 'finance/coin.svg', title: '錢幣' },
  { name: 'finance/building.svg', title: '建築' },
  { name: 'finance/chart.svg', title: '圖表' },
  { name: 'finance/vault.svg', title: '金庫' },
  { name: 'finance/percent.svg', title: '百分比' },
  { name: 'finance/scale.svg', title: '天平' },
  { name: 'finance/flow.svg', title: '資金流向' },
  { name: 'chat/bubble.svg', title: '對話泡' },
  { name: 'chat/reply.svg', title: '回覆' },
  { name: 'chat/quote.svg', title: '引述' },
  { name: 'chat/pen.svg', title: '書寫' },
  { name: 'chat/listen.svg', title: '聆聽' },
  { name: 'chat/link.svg', title: '連結' },
  { name: 'chat/thread.svg', title: '討論串' },
  { name: 'chat/whisper.svg', title: '低語' },
  { name: 'live/pulse.svg', title: '脈衝' },
  { name: 'live/card.svg', title: '貼文' },
  { name: 'live/broadcast.svg', title: '廣播' },
  { name: 'live/clock.svg', title: '時間' },
  { name: 'live/pin.svg', title: '釘選' },
  { name: 'live/share.svg', title: '轉傳' },
  { name: 'live/inbox.svg', title: '收件' },
  { name: 'live/signal.svg', title: '訊號強度' },
] as const;

const SAMPLE_QUOTES: StockQuote[] = [
  {
    symbol: '2330.TW',
    name: '台灣積體電路製造',
    displayName: '台積電',
    price: 1080,
    currency: 'TWD',
    previousClose: 1050,
    change: 30,
    changePercent: 2.86,
    marketState: 'REGULAR',
    status: 'regular',
    updatedAt: '2026/12/15 13:30:00',
    sourceUrl: 'https://example.com/2330',
  },
  {
    symbol: '2603.TW',
    name: '長榮海運',
    displayName: '長榮',
    price: 178.5,
    currency: 'TWD',
    previousClose: 186,
    change: -7.5,
    changePercent: -4.03,
    marketState: 'REGULAR',
    status: 'regular',
    updatedAt: '2026/12/15 13:30:00',
    sourceUrl: 'https://example.com/2603',
  },
];

function noop() {}

function ThemePane({ theme, label }: { theme: GalleryTheme; label: string }) {
  return (
    <section data-theme={theme} className="relative min-w-0 bg-bg p-4 text-ink sm:p-6">
      <h2 className="text-2xl font-semibold">{label}</h2>

      <div className="mt-6">
        <h3 className="text-sm font-medium text-muted">色票</h3>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {COLOR_TOKENS.map(({ token, className }) => (
            <div key={token} className="border border-line">
              <div className={`h-10 ${className}`} />
              <p className="px-2 py-1 text-xs text-ink">{token}</p>
            </div>
          ))}
          {CATEGORY_COLORS.map((swatch) => (
            <div key={swatch.name} className="border border-line">
              <div className={`flex h-10 items-center px-2 text-xs ${swatch.className}`}>
                {swatch.name}
              </div>
            </div>
          ))}
        </div>
      </div>

      <ContrastTable theme={theme} />

      <div className="mt-8">
        <h3 className="text-sm font-medium text-muted">間距</h3>
        <ul className="mt-3 space-y-2 overflow-x-auto">
          {SPACE_STEPS.map(({ step, className }) => (
            <li key={step} className="flex items-center gap-3">
              <span className="w-16 shrink-0 font-mono text-xs text-muted">
                space-{step}
              </span>
              <span className={`block h-3 shrink-0 bg-accent-fill ${className}`} />
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-8">
        <h3 className="text-sm font-medium text-muted">圓角</h3>
        <div className="mt-3 flex flex-wrap gap-4">
          {RADII.map((radius) => (
            <div key={radius.name}>
              <div
                className={`h-16 w-16 border border-line bg-elevated ${radius.className}`}
              />
              <p className="mt-2 text-xs text-muted">{radius.name}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8">
        <h3 className="text-sm font-medium text-muted">陰影</h3>
        <div className="mt-3 flex flex-wrap gap-6 py-2">
          {SHADOWS.map((shadow) => (
            <div key={shadow.name}>
              <div className={`h-16 w-24 bg-elevated ${shadow.className}`} />
              <p className="mt-2 text-xs text-muted">{shadow.name}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-8">
        <h3 className="text-sm font-medium text-muted">字級</h3>
        <div className="mt-3">
          <p className="text-2xl font-semibold">標題</p>
          <p className="mt-2 text-base leading-7">
            正文用來檢查行高、顏色與換行。同一段文字在淺色與深色應各自繼承主題。
          </p>
          <p className="mt-2 text-sm text-muted">輔助文字，例如時間、來源與說明。</p>
          <p className="mt-2 font-mono text-lg tabular-nums">1,234.56</p>
        </div>
      </div>

      <div className="mt-8">
        <h3 className="text-sm font-medium text-muted">元件</h3>
        <div className="mt-3 flex flex-wrap gap-3">
          <button
            type="button"
            className="rounded-md bg-accent-fill px-4 py-2 text-sm font-medium text-on-accent"
          >
            主按鈕
          </button>
          <button
            type="button"
            className="rounded-md border border-line bg-surface px-4 py-2 text-sm font-medium text-ink"
          >
            次要按鈕
          </button>
        </div>
        <label htmlFor={`design-text-${theme}`} className="mt-4 block text-sm text-muted">
          文字欄位
          <input
            id={`design-text-${theme}`}
            type="text"
            placeholder="輸入內容"
            className="mt-1 w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink"
          />
        </label>
        <label htmlFor={`design-category-${theme}`} className="mt-4 block text-sm text-muted">
          分類
          <select
            id={`design-category-${theme}`}
            defaultValue="ai"
            className="select-field mt-1 w-full rounded-md border border-line bg-surface py-2 pl-3 text-sm text-ink"
          >
            <option value="ai">AI 趨勢</option>
            <option value="finance">財經</option>
          </select>
        </label>
        <div className="mt-6 min-w-0">
          <PostCard
            title="模型成本下降，應用開始擴散"
            summary="多家公司把既有流程改成較小的模型，重點從展示轉向日常使用。"
            content="成本下降後，團隊更願意把模型放進既有工具，而不是另開一個展示專案。"
            detail="本週的產品更新集中在速度與價格，較少提到全新能力。"
            type="news"
            categoryName="AI 趨勢"
            categoryColor="#8B5CF6"
            createdAt="2026-12-15T01:30:00.000Z"
            sourceUrl="https://example.com"
            commentCount={2}
            isExpanded={false}
            onToggle={noop}
          />
          <StockTicker quotes={SAMPLE_QUOTES} loading={false} />
        </div>
      </div>

      <div className="mt-8">
        <h3 className="text-sm font-medium text-muted">插畫</h3>
        <div className="mt-3 grid grid-cols-2 gap-4">
          {HEROES.map((item) => (
            <figure key={item.name} className="min-w-0">
              <InlineSvg name={item.name} title={item.title} className="illustration-motion h-28 w-full text-ink" />
              <figcaption className="mt-1 text-xs text-muted">{item.name}</figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-4 gap-3">
          {ICONS.map((item) => (
            <figure key={item.name} className="min-w-0">
              <InlineSvg name={item.name} title={item.title} className="h-12 w-12 text-ink" />
              <figcaption className="mt-1 break-all text-xs text-muted">{item.name}</figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {FINANCE_CHARTS.map((item) => (
            <figure key={item.name} className="min-w-0">
              <InlineSvg name={item.name} title={item.title} className="illustration-motion h-24 w-full text-ink" />
              <figcaption className="mt-1 text-xs text-muted">{item.name}</figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3">
          {BANNERS.map((item) => (
            <figure key={item.name} className="min-w-0">
              <InlineSvg name={item.name} title={item.title} className="illustration-motion h-24 w-full text-ink" />
              <figcaption className="mt-1 text-xs text-muted">{item.name}</figcaption>
            </figure>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-6">
          {BANNER_ICONS.map((item) => (
            <figure key={item.name} className="min-w-0">
              <InlineSvg name={item.name} title={item.title} className="h-8 w-8 text-ink" />
              <figcaption className="mt-1 break-all text-xs text-muted">{item.name}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function DesignGallery() {
  return (
    <>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">設計展示</h1>
          <Link href="/" className="mt-2 inline-block text-sm text-ink underline underline-offset-4">
            回到 Siami Feed
          </Link>
          <Link href="/themes" className="mt-1 inline-block text-sm text-accent">
            主題預覽
          </Link>
        </div>
        <div className="flex max-w-full flex-wrap items-center justify-end gap-3">
          <ReadingControl />
          <ThemeToggle />
        </div>
      </header>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <ThemePane theme="light" label="淺色" />
        <ThemePane theme="dark" label="深色" />
        <ThemePane theme="contrast" label="高對比" />
        <ThemePane theme="aaa" label="超高對比" />
        <ThemePane theme="paper" label="紙張" />
        <ThemePane theme="night" label="深夜藍" />
        <ThemePane theme="christmas" label="聖誕午夜" />
        <ThemePane theme="lunar" label="農曆新年" />
      </div>
    </>
  );
}
