import assert from 'node:assert/strict';
import { test } from 'node:test';
import { topicTrend } from '../lib/x/topicTrend.mjs';

test('counts each topic into the matching hour of the last 48', () => {
  const now = Date.parse('2026-12-15T10:20:00.000Z');
  const trend = topicTrend([
    { kind: 'post', topic: 'ai-latest', created_at: '2026-12-15T10:05:00.000Z' },
    { kind: 'post', topic: 'ai-latest', created_at: '2026-12-15T10:10:00.000Z' },
    { kind: 'post', topic: 'ai-trending', created_at: '2026-12-15T09:30:00.000Z' },
    { kind: 'reply', topic: 'ai-latest', created_at: '2026-12-15T10:05:00.000Z' },
    { kind: 'post', topic: 'other', created_at: '2026-12-15T10:05:00.000Z' },
    { kind: 'post', topic: 'ai-latest', created_at: '2026-12-01T10:05:00.000Z' },
  ], now, 48);

  assert.equal(trend.slots.length, 48);
  assert.equal(trend.series['ai-latest'].at(-1), 2);
  assert.equal(trend.series['ai-trending'].at(-2), 1);
  assert.equal(trend.series['ai-latest'].reduce((sum, count) => sum + count, 0), 2);
});
