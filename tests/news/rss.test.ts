import { describe, expect, it } from 'vitest';
import {
  buildFallbackPost,
  parseFeed,
  parseGeminiDigest,
  prepareGeminiPosts,
  scoreItem,
  stripHtml,
  toAbsoluteUrl,
} from '@/lib/news/rss';

const sampleRss = `<?xml version="1.0"?>
<rss><channel>
  <item>
    <title>台積電 股價 上漲</title>
    <link>/news/2330</link>
    <description><![CDATA[<p>台積電&nbsp;股價&#xD;創新高</p>]]></description>
    <pubDate>Mon, 15 Dec 2026 00:30:00 GMT</pubDate>
  </item>
  <item>
    <title>無關天氣</title>
    <link>https://example.com/weather</link>
    <description>今日多雲</description>
  </item>
</channel></rss>`;

describe('rss helpers', () => {
  it('strips tags and a few entities', () => {
    expect(stripHtml('<p>台股&nbsp;開盤</p>')).toBe('台股 開盤');
  });

  it('scores market keywords and resolves relative links', () => {
    expect(scoreItem('台積電股價', '')).toBeGreaterThanOrEqual(10);
    expect(scoreItem('今日多雲', '')).toBe(0);
    expect(toAbsoluteUrl('/news/1', 'https://www.twse.com.tw')).toBe('https://www.twse.com.tw/news/1');
    expect(toAbsoluteUrl('')).toBe('');
  });

  it('keeps scored items and drops unrelated ones', () => {
    const items = parseFeed(sampleRss, {
      name: 'TWSE',
      url: 'https://www.twse.com.tw/rss',
      baseUrl: 'https://www.twse.com.tw',
    });

    expect(items).toHaveLength(1);
    expect(items[0]?.sourceUrl).toBe('https://www.twse.com.tw/news/2330');
    expect(items[0]?.rawContent).toContain('台積電');
    expect(items[0]?.rawContent).not.toContain('<p>');
  });

  it('keeps Hermes items even with a zero score', () => {
    const items = parseFeed(sampleRss, {
      name: 'Hermes',
      url: 'https://news.google.com/rss',
      isHermesLegacy: true,
    });

    expect(items.map((item) => item.title)).toEqual(['台積電 股價 上漲', '無關天氣']);
  });

  it('builds a bounded fallback post', () => {
    const post = buildFallbackPost({
      sourceName: 'TWSE',
      title: '台積電',
      sourceUrl: 'https://example.com/a',
      rawContent: '甲'.repeat(400),
      score: 5,
    });

    expect(post.summary).toHaveLength(160);
    expect(post.detail.startsWith('甲'.repeat(360))).toBe(true);
    expect(post.detail).toContain('完整內容請點擊來源閱讀');
    expect(post.content).toBe(post.detail);
  });

  it('parses a fenced Gemini digest and drops incomplete rows', () => {
    const items = parseGeminiDigest(`
說明如下
\`\`\`json
[
  {"title":"台積電","summary":"上漲","content":"權值股帶動","source_url":"https://example.com/a"},
  {"title":"","summary":"缺標題","content":"略","source_url":"https://example.com/b"}
]
\`\`\`
`);

    expect(items).toEqual([{
      title: '台積電',
      summary: '上漲',
      content: '權值股帶動',
      source_url: 'https://example.com/a',
    }]);
    expect(prepareGeminiPosts(items, 15)[0]?.detail).toContain('權值股帶動');
  });

  it('drops digest rows whose fields are not strings', () => {
    expect(parseGeminiDigest('[{"title":1,"summary":"a","content":"b","source_url":"https://example.com"}]')).toEqual([]);
    expect(parseGeminiDigest('[null]')).toEqual([]);
  });

  it('ignores an empty channel and uses guid when link is missing', () => {
    expect(parseFeed('<rss><channel></channel></rss>', {
      name: 'TWSE',
      url: 'https://www.twse.com.tw/rss',
    })).toEqual([]);

    const [item] = parseFeed(`<rss><channel><item>
      <title>台積電股價</title>
      <guid>https://example.com/g</guid>
      <description>台積電股價</description>
    </item></channel></rss>`, {
      name: 'TWSE',
      url: 'https://www.twse.com.tw/rss',
    });
    expect(item?.sourceUrl).toBe('https://example.com/g');
  });

  it('rejects text that has no JSON array', () => {
    expect(() => parseGeminiDigest('沒有陣列')).toThrow(/JSON array/);
  });
});
