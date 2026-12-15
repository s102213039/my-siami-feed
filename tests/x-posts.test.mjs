import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  compareXPosts,
  createdAfterIso,
  cursorFilter,
  matchesXPost,
  mergeLivePost,
  mergeLiveReply,
  orIlikeFilter,
  pageWindow,
  takePage,
} from '../lib/x/feedQuery.mjs';
import { HOT_HALF_LIFE_HOURS, engagementPoints, hotScore } from '../lib/x/hotScore.mjs';
import { isReplyTweet, mapTweetBatch } from '../lib/x/mapXPost.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const now = new Date('2026-12-15T08:00:00.000Z');

function post(overrides) {
  return {
    id: '1',
    kind: 'post',
    topic: 'ai-latest',
    text: '開放模型',
    author_name: '範例',
    author_username: 'sample',
    created_at: '2026-12-15T07:00:00.000Z',
    like_count: 1,
    repost_count: 0,
    reply_count: 0,
    quote_count: 0,
    hot_score: 1,
    ...overrides,
  };
}

test('hot score weights reposts above likes and decays on a 12 hour half-life', () => {
  const fresh = hotScore({ like: 0, repost: 1, reply: 0, quote: 0, view: 0 }, now, now);
  const likes = hotScore({ like: 3, repost: 0, reply: 0, quote: 0, view: 0 }, now, now);
  assert.equal(fresh, likes);
  assert.equal(engagementPoints({ like: 1, view: 100 }), 2);

  const later = new Date(now.getTime() + HOT_HALF_LIFE_HOURS * 60 * 60 * 1000);
  assert.equal(hotScore({ like: 10 }, now, later), 5);

  assert.equal(hotScore({ like: 10 }, 'not-a-date', now), 0);
  assert.equal(hotScore({ like: -4 }, now, now), 0);
  assert.equal(hotScore({ like: 8 }, later, now), hotScore({ like: 8 }, now, now));
});

test('maps note text, authors, replies, and metrics', () => {
  const { rows, skipped } = mapTweetBatch({
    data: [
      {
        id: '10',
        text: '短文',
        note_tweet: { text: '  長文優先  ' },
        author_id: 'u1',
        created_at: now.toISOString(),
        conversation_id: '10',
        public_metrics: {
          like_count: 2,
          retweet_count: 1,
          reply_count: 4,
          quote_count: 0,
          impression_count: 100,
        },
      },
      {
        id: '11',
        text: '回覆',
        author_id: 'u2',
        created_at: now.toISOString(),
        conversation_id: '10',
        in_reply_to_user_id: 'u1',
        referenced_tweets: [{ type: 'replied_to', id: '10' }],
        public_metrics: { like_count: 0, retweet_count: 0, reply_count: 0, quote_count: 0 },
      },
      {
        id: '12',
        text: '引用',
        author_id: 'u1',
        conversation_id: '12',
        referenced_tweets: [{ type: 'quoted', id: '10' }],
      },
      { id: '13', text: '   ', author_id: 'u1' },
    ],
    includes: {
      users: [
        { id: 'u1', username: 'ada', name: 'Ada', profile_image_url: 'https://example.com/a.png' },
        { id: 'u2', username: 'bob', name: 'Bob', profile_image_url: 'https://example.com/b.png' },
      ],
    },
  }, { topic: 'ai-trending', now });

  assert.equal(rows.length, 3);
  assert.deepEqual(skipped, ['13']);
  assert.equal(rows[0].text, '  長文優先  ');
  assert.equal(rows[0].kind, 'post');
  assert.equal(rows[0].parent_id, null);
  assert.equal(rows[0].author_username, 'ada');
  assert.equal(rows[0].author_avatar_url, 'https://example.com/a.png');
  assert.equal(rows[0].repost_count, 1);
  assert.equal(rows[0].view_count, 100);
  assert.equal(rows[0].topic, 'ai-trending');
  assert.equal(rows[0].url, 'https://x.com/ada/status/10');
  assert.ok(rows[0].hot_score > 0);

  assert.equal(rows[1].kind, 'reply');
  assert.equal(rows[1].parent_id, '10');
  assert.equal(isReplyTweet(rows[2]) , false);
  assert.equal(rows[2].kind, 'post');
});

test('array input keeps the last copy of a duplicate id', () => {
  const { rows } = mapTweetBatch([
    { id: '1', text: '舊', author_id: 'u', created_at: now.toISOString(), conversation_id: '1' },
    { id: '1', text: '新', author: { id: 'u', username: 'sam', name: 'Sam' }, created_at: now.toISOString(), conversation_id: '1' },
  ], { topic: 'ai-latest', now });

  assert.equal(rows.length, 1);
  assert.equal(rows[0].text, '新');
  assert.equal(rows[0].author_username, 'sam');
});

test('feed filters, paging, and realtime merge', () => {
  const filters = { topic: 'ai-latest', range: '24h', query: '模型' };
  const fresh = post({ text: '新的開放模型' });
  const old = post({
    id: '2',
    text: '新的開放模型',
    created_at: '2026-12-13T00:00:00.000Z',
  });
  const otherTopic = post({ id: '3', text: '新的開放模型', topic: 'ai-trending' });

  assert.equal(matchesXPost(fresh, filters, now.getTime()), true);
  assert.equal(matchesXPost(old, filters, now.getTime()), false);
  assert.equal(matchesXPost(otherTopic, filters, now.getTime()), false);
  assert.equal(matchesXPost(post({ text: '無關', author_username: 'ModelFan' }), { ...filters, query: 'modelfan' }, now.getTime()), true);
  assert.equal(createdAfterIso('all', now.getTime()), null);

  const ranked = mergeLivePost(
    [post({ id: 'a', hot_score: 1 })],
    post({ id: 'b', hot_score: 9, text: '新的開放模型' }),
    filters,
    'hot',
    now.getTime(),
  );
  assert.deepEqual(ranked.map((item) => item.id), ['b', 'a']);

  const removed = mergeLivePost(ranked, post({ id: 'b', topic: 'other', text: '新的開放模型' }), filters, 'hot', now.getTime());
  assert.deepEqual(removed.map((item) => item.id), ['a']);

  assert.ok(compareXPosts(
    'latest',
    post({ id: 'a', created_at: '2026-12-15T01:00:00.000Z' }),
    post({ id: 'b', created_at: '2026-12-15T02:00:00.000Z' }),
  ) > 0);

  const replies = mergeLiveReply(
    [{ id: 'r1', kind: 'reply', created_at: '2026-12-15T01:00:00.000Z' }],
    { id: 'r2', kind: 'reply', created_at: '2026-12-15T00:30:00.000Z' },
  );
  assert.deepEqual(replies.map((item) => item.id), ['r2', 'r1']);

  assert.deepEqual(pageWindow(20), { from: 20, to: 40 });
  assert.equal(cursorFilter('latest', null), null);
  assert.equal(
    cursorFilter('latest', { id: 'b', created_at: '2026-12-15T00:00:00.000Z' }),
    'created_at.lt."2026-12-15T00:00:00.000Z",and(created_at.eq."2026-12-15T00:00:00.000Z",id.lt."b")',
  );
  assert.match(cursorFilter('hot', { id: 'b', created_at: '2026-12-15T00:00:00.000Z', hot_score: 3 }), /^hot_score\.lt\."3"/);
  assert.deepEqual(takePage([1, 2, 3], 2), { rows: [1, 2], hasMore: true });
  assert.match(orIlikeFilter('100%_a'), /\\%\\_/);
  assert.match(orIlikeFilter('a"b'), /""/);
});

test('ingest script rejects missing env and accepts an empty array without calling the network', () => {
  const script = resolve(root, 'scripts/ingest-x-posts.mjs');
  const env = { ...process.env };
  delete env.SUPABASE_URL;
  delete env.SUPABASE_SERVICE_ROLE_KEY;

  const missing = spawnSync(process.execPath, [script, '--topic', 'ai-latest'], {
    cwd: root,
    env,
    input: '[]',
    encoding: 'utf8',
  });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /SUPABASE_URL/);

  const empty = spawnSync(process.execPath, [script, '--topic', 'ai-latest'], {
    cwd: root,
    env: { ...env, SUPABASE_URL: 'https://example.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'test-key' },
    input: '[]',
    encoding: 'utf8',
  });
  assert.equal(empty.status, 0);
  assert.match(empty.stdout, /upserted=0/);

  const help = spawnSync(process.execPath, [script, '--help'], { cwd: root, encoding: 'utf8' });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /--topic/);
});
