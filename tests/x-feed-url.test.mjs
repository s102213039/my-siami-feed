import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readShareQuery, writeShareQuery } from '../lib/x/feedUrl.mjs';

test('reads topic and keyword from a shareable query', () => {
  assert.deepEqual(readShareQuery('?topic=ai-latest&q=%E6%A8%A1%E5%9E%8B'), {
    topic: 'ai-latest',
    query: '模型',
  });
  assert.equal(readShareQuery('?topic=nope').topic, 'all');
  assert.equal(readShareQuery('').query, '');
});

test('writes only the supported topic and a trimmed keyword', () => {
  assert.equal(writeShareQuery('?range=24h', { topic: 'ai-trending', query: '  Qwen  ' }), '?range=24h&topic=ai-trending&q=Qwen');
  assert.equal(writeShareQuery('?topic=ai-latest&q=old', { topic: 'all', query: '  ' }), '');
});
