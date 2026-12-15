import assert from 'node:assert/strict';
import { test } from 'node:test';
import { pickRelatedPosts, relatedOrFilter, titleKeywords } from '../lib/x/relatedPosts.mjs';

test('pulls a few keywords from a title', () => {
  const words = titleKeywords('Qwen4 開放權重與本機部署');
  assert.ok(words.includes('qwen4') || words.some((word) => word.toLowerCase() === 'qwen4'));
  assert.ok(words.length <= 3);
});

test('picks at most five posts that share a title keyword', () => {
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
