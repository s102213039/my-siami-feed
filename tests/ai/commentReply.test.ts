import { describe, expect, it } from 'vitest';
import {
  boundReply,
  buildNoAiConfiguredReply,
  normalizeWhitespace,
  wantsTsmcQuote,
  yahooSymbolForComment,
} from '@/lib/ai/commentReply';

const post = {
  title: '台積電消息',
  summary: '摘要',
  content: '內文',
  detail: '細節',
  source_url: 'https://example.com/story',
};

describe('comment reply helpers', () => {
  it('normalizes whitespace and bounds a reply', () => {
    expect(normalizeWhitespace('  台股 \n 開盤  ')).toBe('台股 開盤');
    expect(boundReply(`\u0000${'甲'.repeat(2005)}`, 2000)).toHaveLength(2000);
  });

  it('detects a TSMC quote request and picks the listing', () => {
    expect(wantsTsmcQuote('台積電現在股價多少')).toBe(true);
    expect(wantsTsmcQuote('今天天氣如何')).toBe(false);
    expect(yahooSymbolForComment('TSM price')).toBe('TSM');
    expect(yahooSymbolForComment('TSMC 股價')).toBe('2330.TW');
    expect(yahooSymbolForComment('台積電 ADR 報價')).toBe('TSM');
  });

  it('builds a fallback reply without calling a model', () => {
    const plain = buildNoAiConfiguredReply({
      post,
      comment: '  這則新聞後續呢  ',
    });

    expect(plain).toContain('這則新聞後續呢');
    expect(plain).toContain('GOOGLE_GENERATIVE_AI_API_KEY');

    const quoted = buildNoAiConfiguredReply({
      post,
      comment: '台積電股價',
      marketQuote: {
        symbol: '2330.TW',
        name: '台積電',
        price: 1000,
        currency: 'TWD',
        previousClose: 980,
        marketState: 'REGULAR',
        updatedAt: '2026/12/15 10:00:00',
        sourceUrl: 'https://finance.yahoo.com/quote/2330.TW',
      },
    });

    expect(quoted).toContain('1,000');
    expect(quoted).toContain('上漲');
    expect(quoted).toContain('finance.yahoo.com');

    const dropped = buildNoAiConfiguredReply({
      post: { ...post, detail: undefined, content: undefined, source_url: undefined },
      comment: '股價在前面 台積電',
      marketQuote: {
        symbol: '2330.TW',
        name: '台積電',
        price: 90,
        currency: 'TWD',
        previousClose: 100,
        sourceUrl: 'https://finance.yahoo.com/quote/2330.TW',
      },
    });
    expect(dropped).toContain('下跌');
    expect(dropped).toContain('未知');
  });
});
