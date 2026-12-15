import { InlineSvg } from '@/components/InlineSvg';

const AI_ICONS = [
  { name: 'ai/spark.svg', title: '火花' },
  { name: 'ai/nodes.svg', title: '節點' },
  { name: 'ai/chip.svg', title: '晶片' },
  { name: 'ai/signal.svg', title: '訊號' },
  { name: 'ai/layers.svg', title: '層次' },
  { name: 'ai/orbit.svg', title: '軌道' },
  { name: 'ai/book.svg', title: '書冊' },
  { name: 'ai/wave.svg', title: '波動' },
] as const;

const FINANCE_ICONS = [
  { name: 'finance/candle.svg', title: '蠟燭' },
  { name: 'finance/coin.svg', title: '錢幣' },
  { name: 'finance/building.svg', title: '建築' },
  { name: 'finance/chart.svg', title: '圖表' },
  { name: 'finance/vault.svg', title: '金庫' },
  { name: 'finance/percent.svg', title: '百分比' },
  { name: 'finance/scale.svg', title: '天平' },
  { name: 'finance/flow.svg', title: '資金流' },
] as const;

const CHAT_ICONS = [
  { name: 'chat/bubble.svg', title: '對話泡' },
  { name: 'chat/reply.svg', title: '回覆' },
  { name: 'chat/quote.svg', title: '引述' },
  { name: 'chat/pen.svg', title: '書寫' },
  { name: 'chat/listen.svg', title: '聆聽' },
  { name: 'chat/link.svg', title: '連結' },
  { name: 'chat/thread.svg', title: '討論串' },
  { name: 'chat/whisper.svg', title: '低語' },
] as const;

const LIVE_ICONS = [
  { name: 'live/pulse.svg', title: '脈衝' },
  { name: 'live/card.svg', title: '貼文' },
  { name: 'live/broadcast.svg', title: '廣播' },
  { name: 'live/clock.svg', title: '時間' },
  { name: 'live/pin.svg', title: '釘選' },
  { name: 'live/share.svg', title: '轉傳' },
  { name: 'live/inbox.svg', title: '收件' },
  { name: 'live/signal.svg', title: '訊號強度' },
] as const;

type ArtKind = 'ai' | 'finance' | 'chat' | 'live';

function matchCategoryArt(categoryName: string): ArtKind | null {
  if (categoryName.includes('即時')) return 'live';
  if (categoryName.includes('對話')) return 'chat';
  if (categoryName.includes('AI') && categoryName.includes('趨勢')) return 'ai';
  if (categoryName.includes('金融')) return 'finance';
  return null;
}

const FINANCE_CHARTS = [
  { name: 'finance/trend.svg', title: '走勢圖' },
  { name: 'finance/candles.svg', title: 'K 線圖' },
  { name: 'finance/pie.svg', title: '圓餅圖' },
] as const;

function ArtPanel({
  hero,
  heroTitle,
  icons,
  charts,
}: {
  hero: string;
  heroTitle: string;
  icons: readonly { name: string; title: string }[];
  charts?: readonly { name: string; title: string }[];
}) {
  return (
    <figure className="min-w-0 rounded-xl border border-line bg-surface p-4">
      <InlineSvg name={hero} title={heroTitle} className="illustration-motion mx-auto h-40 w-full text-ink" />
      <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
        {icons.map((icon) => (
          <InlineSvg
            key={icon.name}
            name={icon.name}
            title={icon.title}
            className="h-8 w-8 text-ink"
          />
        ))}
      </div>
      {charts && (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {charts.map((chart) => (
            <InlineSvg
              key={chart.name}
              name={chart.name}
              title={chart.title}
              className="illustration-motion h-24 w-full text-ink"
            />
          ))}
        </div>
      )}
    </figure>
  );
}

function AiPanel() {
  return (
    <ArtPanel
      hero="ai-trends-hero.svg"
      heroTitle="AI 趨勢"
      icons={AI_ICONS}
    />
  );
}

function FinancePanel() {
  return (
    <ArtPanel
      hero="finance-hero.svg"
      heroTitle="金融市場"
      icons={FINANCE_ICONS}
      charts={FINANCE_CHARTS}
    />
  );
}

function ChatPanel() {
  return (
    <ArtPanel
      hero="chat-hero.svg"
      heroTitle="與 AI 對話"
      icons={CHAT_ICONS}
    />
  );
}

function LivePanel() {
  return (
    <ArtPanel
      hero="live-hero.svg"
      heroTitle="即時 X"
      icons={LIVE_ICONS}
    />
  );
}

export default function SectionArt({
  selectedCategory,
  categoryName,
}: {
  selectedCategory: string;
  categoryName: string;
}) {
  const kind = selectedCategory === 'all' ? 'all' : matchCategoryArt(categoryName);

  if (kind === 'all') {
    return (
      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <AiPanel />
        <FinancePanel />
        <ChatPanel />
      </div>
    );
  }

  const panel = kind === 'ai'
    ? <AiPanel />
    : kind === 'finance'
      ? <FinancePanel />
      : kind === 'chat'
        ? <ChatPanel />
        : kind === 'live'
          ? <LivePanel />
          : null;

  if (!panel) return null;

  return <div className="mb-6">{panel}</div>;
}

export function EmptyStateArt({ categoryName }: { categoryName: string }) {
  const kind = matchCategoryArt(categoryName);
  const items = kind === 'ai'
    ? [{ name: 'ai-trends-empty.svg', title: '目前沒有 AI 趨勢新聞' }]
    : kind === 'finance'
      ? [{ name: 'finance-empty.svg', title: '目前沒有金融市場新聞' }]
      : kind === 'chat'
        ? [{ name: 'chat-empty.svg', title: '目前沒有與 AI 對話的內容' }]
        : kind === 'live'
          ? [{ name: 'live-empty.svg', title: '目前沒有即時 X 內容' }]
          : [{ name: 'empty.svg', title: '目前沒有符合條件的內容' }];

  return (
    <div className={`mx-auto mb-6 grid max-w-3xl grid-cols-1 gap-4 ${items.length > 1 ? 'sm:grid-cols-3' : ''}`}>
      {items.map((item) => (
        <InlineSvg
          key={item.name}
          name={item.name}
          title={item.title}
          className="illustration-motion mx-auto h-36 w-full max-w-xs text-ink"
        />
      ))}
    </div>
  );
}
