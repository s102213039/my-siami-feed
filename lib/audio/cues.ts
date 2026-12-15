export const BIG_MOVE_PERCENT = 1.5;

export type MarketMove = 'up' | 'down' | 'flat';

export interface MarketQuoteLike {
  symbol: string;
  changePercent?: number;
}

export interface IncomingPostLike {
  postType?: string | null;
  sourceUrl?: string | null;
  title?: string | null;
  categoryName?: string | null;
}

const X_HOST = /(?:^|\/\/)(?:www\.)?(?:x|twitter)\.com(?:\/|$)/i;

export function classifyMarketMove(changePercent?: number): MarketMove {
  if (typeof changePercent !== 'number' || !Number.isFinite(changePercent)) return 'flat';
  if (changePercent >= BIG_MOVE_PERCENT) return 'up';
  if (changePercent <= -BIG_MOVE_PERCENT) return 'down';
  return 'flat';
}

export function nextMarketCue(
  previous: Readonly<Record<string, MarketMove>>,
  quotes: readonly MarketQuoteLike[],
  primed: boolean
): {
  cue: 'market-up' | 'market-down' | null;
  moves: Record<string, MarketMove>;
  primed: boolean;
} {
  const moves: Record<string, MarketMove> = {};
  let best: { cue: 'market-up' | 'market-down'; magnitude: number } | null = null;

  for (const quote of quotes) {
    const move = classifyMarketMove(quote.changePercent);
    moves[quote.symbol] = move;
    if (!primed || move === 'flat') continue;

    const before = previous[quote.symbol] ?? 'flat';
    if (move === before) continue;

    const magnitude = Math.abs(quote.changePercent ?? 0);
    if (!best || magnitude > best.magnitude) {
      best = { cue: move === 'up' ? 'market-up' : 'market-down', magnitude };
    }
  }

  return {
    cue: primed ? best?.cue ?? null : null,
    moves,
    primed: primed || quotes.length > 0,
  };
}

export function isRealtimeXPost(input: IncomingPostLike): boolean {
  const url = input.sourceUrl ?? '';
  if (X_HOST.test(url)) return true;

  const text = `${input.title ?? ''} ${input.categoryName ?? ''}`;
  return /(?:twitter\.com|x\.com|推特|X\s*貼文)/i.test(text);
}

export function cueForIncomingPost(input: IncomingPostLike): 'article' | 'x-post' | null {
  if (isRealtimeXPost(input)) return 'x-post';
  if (input.postType === 'message') return null;

  const hasBody = Boolean((input.title ?? '').trim() || (input.sourceUrl ?? '').trim());
  if ((input.postType === 'news' || !input.postType) && hasBody) return 'article';
  return null;
}
