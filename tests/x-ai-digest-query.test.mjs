import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  X_POSTS_SELECT_COLUMNS,
  classifySupabaseError,
  fetchXAiDigest,
  parseDigestParams,
} from '../lib/x-ai-digest/query.mjs';

const NOW = Date.parse('2026-12-15T13:20:00.000Z');

function createReadOnlySupabaseMock({ data = [], error = null, throwError = null } = {}) {
  const operations = [];

  const builder = {
    select(columns) {
      operations.push(['select', columns]);
      return builder;
    },
    eq(column, value) {
      operations.push(['eq', column, value]);
      return builder;
    },
    gte(column, value) {
      operations.push(['gte', column, value]);
      return builder;
    },
    lt(column, value) {
      operations.push(['lt', column, value]);
      return builder;
    },
    lte(column, value) {
      operations.push(['lte', column, value]);
      return builder;
    },
    order(column, opts) {
      operations.push(['order', column, opts]);
      return builder;
    },
    limit(count) {
      operations.push(['limit', count]);
      if (throwError) {
        return Promise.reject(throwError);
      }
      return Promise.resolve({ data, error });
    },
    insert() {
      throw new Error('Write operation insert() is forbidden');
    },
    update() {
      throw new Error('Write operation update() is forbidden');
    },
    delete() {
      throw new Error('Write operation delete() is forbidden');
    },
    upsert() {
      throw new Error('Write operation upsert() is forbidden');
    },
  };

  const client = {
    from(table) {
      operations.push(['from', table]);
      return builder;
    },
    rpc() {
      throw new Error('Write/RPC operation rpc() is forbidden');
    },
  };

  return { client, operations };
}

test('parseDigestParams: accepts URLSearchParams and array query objects', () => {
  const fromUrl = parseDigestParams(
    new URLSearchParams('window=24h&topic=agents-coding&limit=8'),
  );
  assert.equal(fromUrl.ok, true);
  if (fromUrl.ok) {
    assert.deepEqual(fromUrl.params, {
      window: '24h',
      date: null,
      topic: 'agents-coding',
      limit: 8,
    });
  }

  const fromRecord = parseDigestParams({
    window: ['today'],
    date: ['2026-12-15'],
    limit: ['3'],
  });
  assert.equal(fromRecord.ok, true);
  if (fromRecord.ok) {
    assert.equal(fromRecord.params.date, '2026-12-15');
    assert.equal(fromRecord.params.limit, 3);
  }

  assert.equal(parseDigestParams({ window: 'weekly' }).ok, false);
  assert.equal(parseDigestParams({ date: '2026-02-30' }).ok, false);
  assert.equal(parseDigestParams({ topic: 'unknown-topic' }).ok, false);
  assert.equal(parseDigestParams({ limit: '99' }).ok, false);
  assert.equal(parseDigestParams({ limit: 'abc' }).ok, false);
});

test('fetchXAiDigest: runs strictly read-only select query for today window', async () => {
  const { client, operations } = createReadOnlySupabaseMock({
    data: [
      {
        id: 'p1',
        kind: 'post',
        author_username: 'ai_dev',
        author_name: 'AI Dev',
        text: 'Claude Code MCP tooling improves debugging speed',
        url: 'https://x.com/ai_dev/status/1',
        created_at: '2026-12-15T09:00:00.000Z',
        like_count: 35,
        repost_count: 10,
        reply_count: 3,
        quote_count: 2,
        view_count: 1200,
        topic: 'ai-trending',
        hot_score: 75,
        fetched_at: '2026-12-15T10:00:00.000Z',
      },
      {
        id: 'p2',
        kind: 'post',
        author_username: 'chip_watch',
        text: 'Nvidia Blackwell B200 GPU rack scaling',
        created_at: '2026-12-15T10:00:00.000Z',
        like_count: 80,
        repost_count: 25,
        reply_count: 5,
        quote_count: 4,
        hot_score: 140,
      },
    ],
  });

  const result = await fetchXAiDigest(client, { window: 'today', now: NOW });

  assert.equal(result.ok, true);
  assert.equal(result.status, 'ok');
  assert.equal(result.httpStatus, 200);
  assert.equal(result.summary.totalPosts, 2);
  assert.equal(result.topics.length, 2);
  assert.equal(result.topics[0].id, 'chips-infra');
  assert.equal(result.topics[1].id, 'agents-coding');

  assert.deepEqual(operations[0], ['from', 'x_posts']);
  assert.deepEqual(operations[1], ['select', X_POSTS_SELECT_COLUMNS]);
  assert.deepEqual(operations[2], ['eq', 'kind', 'post']);
  assert.deepEqual(operations[3], ['gte', 'created_at', '2026-12-14T16:00:00.000Z']);
  assert.deepEqual(operations[4], ['lt', 'created_at', '2026-12-15T16:00:00.000Z']);
});

test('fetchXAiDigest: uses inclusive upper bound for 24h window and returns empty state', async () => {
  const { client, operations } = createReadOnlySupabaseMock({ data: [] });

  const result = await fetchXAiDigest(client, { window: '24h', now: NOW });
  assert.equal(result.ok, true);
  assert.equal(result.status, 'empty');
  assert.equal(result.httpStatus, 200);
  assert.equal(result.summary.totalPosts, 0);
  assert.deepEqual(operations[4], ['lte', 'created_at', '2026-12-15T13:20:00.000Z']);
});

test('fetchXAiDigest: returns 400 invalid_params without querying Supabase', async () => {
  const { client, operations } = createReadOnlySupabaseMock();

  const result = await fetchXAiDigest(client, { window: 'invalid', now: NOW });
  assert.equal(result.ok, false);
  assert.equal(result.status, 'invalid_params');
  assert.equal(result.httpStatus, 400);
  assert.equal(result.error?.code, 'INVALID_PARAMS');
  assert.equal(operations.length, 0);
});

test('fetchXAiDigest: handles table-not-ready, permission-denied, thrown errors, and missing client', async () => {
  const missingTable = await fetchXAiDigest(
    createReadOnlySupabaseMock({
      error: { code: 'PGRST205', message: "Could not find the table 'public.x_posts'" },
    }).client,
    { now: NOW },
  );
  assert.equal(missingTable.ok, false);
  assert.equal(missingTable.status, 'error');
  assert.equal(missingTable.httpStatus, 502);
  assert.equal(missingTable.error?.code, 'TABLE_NOT_READY');

  const rlsDenied = await fetchXAiDigest(
    createReadOnlySupabaseMock({
      error: { code: '42501', message: 'permission denied for table x_posts' },
    }).client,
    { now: NOW },
  );
  assert.equal(rlsDenied.httpStatus, 502);
  assert.equal(rlsDenied.error?.code, 'PERMISSION_DENIED');

  const thrown = await fetchXAiDigest(
    createReadOnlySupabaseMock({
      throwError: new Error('network timeout secret_token=should_not_leak'),
    }).client,
    { now: NOW },
  );
  assert.equal(thrown.httpStatus, 502);
  assert.equal(thrown.error?.code, 'FETCH_FAILED');
  assert.equal(thrown.error?.message.includes('should_not_leak'), false);

  const noClient = await fetchXAiDigest(null, { now: NOW });
  assert.equal(noClient.httpStatus, 502);
  assert.equal(noClient.error?.code, 'CLIENT_UNAVAILABLE');

  assert.equal(
    classifySupabaseError({ code: '42P01', message: 'relation "public.x_posts" does not exist' }).code,
    'TABLE_NOT_READY',
  );
});
