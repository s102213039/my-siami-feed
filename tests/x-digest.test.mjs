import assert from 'node:assert/strict';
import { test } from 'node:test';
import { selectDailyHighlights } from '../lib/x/dailyDigest.mjs';

const NOW = Date.parse('2026-12-15T12:00:00.000Z');
const HOUR = 60 * 60 * 1000;

function post(overrides = {}) {
  return {
    id: '1',
    kind: 'post',
    hot_score: 1,
    created_at: new Date(NOW - HOUR).toISOString(),
    ...overrides,
  };
}

test('excludes posts older than 24 hours', () => {
  const selected = selectDailyHighlights([
    post({ id: 'stale', created_at: new Date(NOW - 24 * HOUR - 1).toISOString(), hot_score: 100 }),
    post({ id: 'edge', created_at: new Date(NOW - 24 * HOUR).toISOString(), hot_score: 1 }),
    post({ id: 'now', created_at: new Date(NOW).toISOString(), hot_score: 1 }),
    post({ id: 'future', created_at: new Date(NOW + 1).toISOString(), hot_score: 100 }),
    post({ id: 'bad', created_at: 'yesterday', hot_score: 100 }),
  ], NOW);

  assert.deepEqual(selected.map((item) => item.id), ['now', 'edge']);
});

test('excludes replies', () => {
  const bare = post({ id: 'bare', hot_score: 3 });
  delete bare.kind;

  const selected = selectDailyHighlights([
    post({ id: 'reply', kind: 'reply', hot_score: 9 }),
    post({ id: 'quote', kind: 'quote', hot_score: 8 }),
    post({ id: 'post', kind: 'post', hot_score: 2 }),
    bare,
  ], NOW);

  assert.deepEqual(selected.map((item) => item.id), ['bare', 'post']);
});

test('returns at most 10 posts', () => {
  const posts = Array.from({ length: 12 }, (_, index) => post({
    id: `p${index}`,
    hot_score: index,
  }));
  const selected = selectDailyHighlights(posts, NOW);

  assert.equal(selected.length, 10);
  assert.deepEqual(
    selected.map((item) => item.id),
    ['p11', 'p10', 'p9', 'p8', 'p7', 'p6', 'p5', 'p4', 'p3', 'p2'],
  );
});

test('puts the newer post first when hot scores match', () => {
  const selected = selectDailyHighlights([
    post({ id: 'old', hot_score: 4, created_at: new Date(NOW - 3 * HOUR).toISOString() }),
    post({ id: 'mid', hot_score: 4, created_at: new Date(NOW - HOUR).toISOString() }),
    post({ id: 'low', hot_score: 'n/a', created_at: new Date(NOW - 2 * HOUR).toISOString() }),
  ], NOW);

  assert.deepEqual(selected.map((item) => item.id), ['mid', 'old', 'low']);
});
