import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildXRss, rssTopic } from '../lib/x/rss.mjs';

test('builds an RSS document of at most 50 posts and escapes text', () => {
  const posts = Array.from({ length: 51 }, (_, index) => ({
    id: `id-${index}`,
    text: index === 0 ? 'A & B <模型>' : `貼文 ${index}`,
    url: 'https://x.com/ada/status/1',
    created_at: '2026-12-15T00:00:00.000Z',
  }));
  const xml = buildXRss(posts, { siteUrl: 'https://example.com' });
  assert.match(xml, /<rss version="2.0">/);
  assert.match(xml, /A &amp; B &lt;模型&gt;/);
  assert.equal(xml.split('<item>').length - 1, 50);
  assert.match(xml, /<link>https:\/\/example.com<\/link>/);
  assert.equal(rssTopic('?topic=ai-latest'), 'ai-latest');
  assert.equal(rssTopic('topic=ai-trending'), 'ai-trending');
  assert.equal(rssTopic('?topic=other'), null);
});
