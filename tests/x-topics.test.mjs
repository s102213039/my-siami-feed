import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addedPostCount } from '../lib/x/feedQuery.mjs';
import { postsToMarkdown } from '../lib/x/exportFeed.mjs';
import { isFollowed, parseFollowed, toggleFollowed } from '../lib/x/followed.mjs';
import { linkPreviews } from '../lib/x/preview.mjs';
import { extractTerms, hourlyCounts, rankTopics } from '../lib/x/topics.mjs';

test('extracts hashtags, mentions, latin words, and short chinese phrases', () => {
  const terms = extractTerms('開源模型 #Qwen4 可以跑 @Ada and the https://example.com/a');
  const keys = terms.map((term) => term.key);
  assert.ok(keys.includes('#qwen4'));
  assert.ok(keys.includes('@ada'));
  assert.ok(keys.includes('開源模型'));
  assert.equal(keys.includes('and'), false);
  assert.equal(keys.includes('the'), false);
});

test('ranks topics by count plus hot score', () => {
  const ranked = rankTopics([
    { kind: 'post', text: '#Qwen4 模型', hot_score: 1 },
    { kind: 'post', text: '#Qwen4 再談', hot_score: 9 },
    { kind: 'post', text: '#MIRAGE 一次', hot_score: 1 },
    { kind: 'reply', text: '#Qwen4 留言不計', hot_score: 99 },
  ]);
  assert.equal(ranked[0].key, '#qwen4');
  assert.equal(ranked[0].count, 2);
  assert.ok(ranked[0].score > ranked.find((item) => item.key === '#mirage').score);
});

test('counts posts into taipei hourly buckets', () => {
  const now = Date.parse('2026-12-15T02:10:00.000Z');
  const buckets = hourlyCounts([
    { kind: 'post', created_at: '2026-12-15T02:05:00.000Z' },
    { kind: 'post', created_at: '2026-12-15T01:30:00.000Z' },
    { kind: 'reply', created_at: '2026-12-15T02:05:00.000Z' },
  ], now, 3);
  assert.equal(buckets.length, 3);
  assert.equal(buckets.at(-1).count, 1);
  assert.equal(buckets.at(-2).count, 1);
});

test('preview uses only urls already on the post', () => {
  const preview = linkPreviews({
    text: '看這張 https://cdn.example.com/pic.PNG 和說明 https://example.com/docs',
    url: 'https://x.com/ada/status/1',
  });
  assert.equal(preview.image, 'https://cdn.example.com/pic.PNG');
  assert.deepEqual(preview.links, [
    'https://x.com/ada/status/1',
    'https://example.com/docs',
  ]);
});

test('followed list toggles without duplicates', () => {
  assert.deepEqual(parseFollowed('["@Ada","ada","bob"]'), ['Ada', 'bob']);
  assert.deepEqual(parseFollowed('nope'), []);
  const once = toggleFollowed([], '@Ada');
  assert.deepEqual(toggleFollowed(once, 'ada'), []);
  assert.equal(isFollowed(once, 'ADA'), true);
});

test('markdown export records the active filters', () => {
  const markdown = postsToMarkdown(
    [{ author_name: 'Ada', author_username: 'ada', text: '你好', url: 'https://x.com/ada/status/1', created_at: '2026-12-15T00:00:00.000Z' }],
    { topic: 'ai-latest', range: '24h', query: '#Qwen4', followedOnly: true },
  );
  assert.match(markdown, /# 即時 X/);
  assert.match(markdown, /主題：ai-latest/);
  assert.match(markdown, /只看追蹤：是/);
  assert.match(markdown, /## Ada \(@ada\)/);
  assert.match(markdown, /\[原文\]\(https:\/\/x.com\/ada\/status\/1\)/);
});

test('added post count ignores updates of existing ids', () => {
  assert.equal(addedPostCount([{ id: '1' }], [{ id: '1' }, { id: '2' }]), 1);
});
