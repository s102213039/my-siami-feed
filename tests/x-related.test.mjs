import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pickRelatedPosts, relatedOrFilter, titleKeywords } from '../lib/x/relatedPosts.mjs';

test('pulls specific non-broad keywords from a title', () => {
  const words = titleKeywords('Qwen4 開放權重與本機部署');
  assert.ok(words.includes('qwen4') || words.some((word) => word.toLowerCase() === 'qwen4'));
  assert.ok(words.length <= 3);
});

test('ignores purely broad high-frequency terms like AI or 股市', () => {
  assert.deepEqual(titleKeywords('AI 股市 今日焦點'), []);
  const posts = [
    { id: 'broad1', kind: 'post', text: '今天 AI 話題很多', created_at: '2026-12-15T00:00:00.000Z' },
    { id: 'broad2', kind: 'post', text: '台股股市早盤震盪', created_at: '2026-12-15T01:00:00.000Z' },
  ];
  assert.deepEqual(pickRelatedPosts(posts, 'AI 股市 今日最新觀察', 5), []);
});

test('picks posts matching a specific proper noun/model or multiple valid keywords', () => {
  const posts = [
    { id: 'old', kind: 'post', text: '談到 Qwen4', created_at: '2026-12-14T00:00:00.000Z' },
    { id: 'new', kind: 'post', text: 'Qwen4 又更新', created_at: '2026-12-15T00:00:00.000Z' },
    { id: 'reply', kind: 'reply', text: 'Qwen4', created_at: '2026-12-15T01:00:00.000Z' },
    { id: 'other', kind: 'post', text: '無關內容', created_at: '2026-12-15T02:00:00.000Z' },
  ];
  const picked = pickRelatedPosts(posts, 'Qwen4 模型', 5);
  assert.deepEqual(picked.map((post) => post.id), ['new', 'old']);
  assert.match(relatedOrFilter(['Qwen4']), /text\.ilike\."%Qwen4%"/);
});

test('rejects single weak 2-char keyword match and requires multi-keyword or proper entity hit', () => {
  const posts = [
    { id: 'weak', kind: 'post', text: '今天航運表現平平', created_at: '2026-12-15T00:00:00.000Z' },
    { id: 'strong', kind: 'post', text: '長榮航運紅海運價續揚', created_at: '2026-12-15T01:00:00.000Z' },
  ];
  const picked = pickRelatedPosts(posts, '長榮 航運 運價 紅海', 5);
  assert.deepEqual(picked.map((post) => post.id), ['strong']);
});
