import assert from 'node:assert/strict';
import { test } from 'node:test';
import { aggregateXAiDigest, normalizeXPost } from '../lib/x-ai-digest/aggregate.mjs';
import { classifyPostTopic, computeHeatScore } from '../lib/x-ai-digest/topics.mjs';
import {
  formatTaipeiDateTime,
  getTaipeiDateKey,
  isValidDateKey,
  resolveDigestWindow,
} from '../lib/x-ai-digest/window.mjs';

const NOW = Date.parse('2026-12-15T13:20:00.000Z'); // 21:20 Asia/Taipei on 2026-12-15

test('window: handles Taipei midnight boundaries and h23 formatting', () => {
  assert.equal(getTaipeiDateKey('2026-12-15T15:59:59.999Z'), '2026-12-15');
  assert.equal(getTaipeiDateKey('2026-12-15T16:00:00.000Z'), '2026-12-16');

  assert.equal(formatTaipeiDateTime('2026-12-15T15:59:00.000Z'), '12/15 23:59');
  assert.equal(formatTaipeiDateTime('2026-12-15T16:00:00.000Z'), '12/16 00:00');
});

test('window: validates calendar dates and rejects impossible dates', () => {
  assert.equal(isValidDateKey('2026-12-15'), true);
  assert.equal(isValidDateKey('2024-02-29'), true);
  assert.equal(isValidDateKey('2026-02-30'), false);
  assert.equal(isValidDateKey('2026-13-01'), false);
  assert.equal(isValidDateKey('not-a-date'), false);
});

test('window: resolves today, historical dates, and rolling 24h windows', () => {
  const todayResult = resolveDigestWindow({ window: 'today', now: NOW });
  assert.equal(todayResult.ok, true);
  if (todayResult.ok) {
    assert.equal(todayResult.window.mode, 'today');
    assert.equal(todayResult.window.dateKey, '2026-12-15');
    assert.equal(todayResult.window.startIso, '2026-12-14T16:00:00.000Z');
    assert.equal(todayResult.window.endIso, '2026-12-15T16:00:00.000Z');
    assert.equal(todayResult.window.endInclusive, false);
    assert.equal(todayResult.window.prevDateKey, '2026-12-14');
    assert.equal(todayResult.window.nextDateKey, null);
    assert.equal(todayResult.window.isToday, true);
  }

  const pastResult = resolveDigestWindow({ window: 'today', date: '2026-12-13', now: NOW });
  assert.equal(pastResult.ok, true);
  if (pastResult.ok) {
    assert.equal(pastResult.window.prevDateKey, '2026-12-12');
    assert.equal(pastResult.window.nextDateKey, '2026-12-14');
    assert.equal(pastResult.window.isToday, false);
  }

  const rollingResult = resolveDigestWindow({ window: '24h', now: NOW });
  assert.equal(rollingResult.ok, true);
  if (rollingResult.ok) {
    assert.equal(rollingResult.window.mode, '24h');
    assert.equal(rollingResult.window.startIso, '2026-12-14T13:20:00.000Z');
    assert.equal(rollingResult.window.endIso, '2026-12-15T13:20:00.000Z');
    assert.equal(rollingResult.window.endInclusive, true);
  }

  assert.equal(resolveDigestWindow({ window: '7d', now: NOW }).ok, false);
  assert.equal(resolveDigestWindow({ window: 'today', date: '2026-02-30', now: NOW }).ok, false);
});

test('topics: classifies across all 7 AI topics with bilingual keywords', () => {
  const cases = [
    ['OpenAI shared new GPT-5 and Claude Opus reasoning model benchmarks', 'models-releases'],
    ['Using Claude Code with an MCP server transforms our coding agent workflow', 'agents-coding'],
    ['Running DeepSeek open weights locally with Ollama and llama.cpp quantization', 'open-source-local'],
    ['Nvidia Blackwell B200 cluster demand accelerates TSMC CoWoS capacity', 'chips-infra'],
    ['Sora and Veo push text-to-video multimodal generation forward', 'multimodal-creative'],
    ['New arXiv preprint studies RLVR and scaling law dynamics in Transformers', 'research-papers'],
    ['AI startup closes Series B funding at $2B valuation under EU AI Act compliance', 'industry-policy'],
  ];

  for (const [text, expectedTopicId] of cases) {
    const res = classifyPostTopic({ text, topic: 'ai-trending' });
    assert.equal(res.topicId, expectedTopicId, `Expected ${expectedTopicId} for "${text}"`);
    assert.ok(res.matchedKeywords.length > 0);
  }
});

test('topics: enforces word boundaries and falls back to general-ai', () => {
  const falsePositiveCheck = classifyPostTopic({
    text: 'Studying co3 chemistry and scmcps protocols in daily lab notes',
    topic: 'ai-latest',
  });
  assert.equal(falsePositiveCheck.topicId, 'general-ai');
  assert.deepEqual(falsePositiveCheck.matchedKeywords, []);
});

test('topics: prefers hot_score when valid and falls back to engagement weights', () => {
  const withNumericHot = computeHeatScore({
    hot_score: 180.456,
    like_count: 10,
    repost_count: 2,
  });
  assert.equal(withNumericHot.scoreSource, 'hot_score');
  assert.equal(withNumericHot.score, 180.46);

  const withStringHot = computeHeatScore({
    hot_score: '42.5',
    like_count: 10,
  });
  assert.equal(withStringHot.scoreSource, 'hot_score');
  assert.equal(withStringHot.score, 42.5);

  const fallback = computeHeatScore({
    hot_score: null,
    like_count: 10,
    repost_count: 3,
    reply_count: 2,
    quote_count: 1,
    view_count: 500,
  });
  // 10*1 + 3*3 + 2*2 + 1*2 + 500*0.01 = 10 + 9 + 4 + 2 + 5 = 30
  assert.equal(fallback.scoreSource, 'engagement');
  assert.equal(fallback.score, 30);
});

test('aggregate: filters replies and out-of-window posts, dedupes, sorts, and sanitizes URLs', () => {
  const windowRes = resolveDigestWindow({ window: 'today', now: NOW });
  assert.equal(windowRes.ok, true);
  if (!windowRes.ok) return;

  const rows = [
    {
      id: 'reply-ignored',
      kind: 'reply',
      text: 'Claude Opus reply with giant score',
      created_at: '2026-12-15T08:00:00.000Z',
      hot_score: 999,
    },
    {
      id: 'stale-ignored',
      kind: 'post',
      text: 'GPT-5 yesterday post',
      created_at: '2026-12-14T15:59:59.000Z', // 23:59:59+08 previous day
      hot_score: 500,
    },
    {
      id: 'future-boundary-ignored',
      kind: 'post',
      text: 'GPT-5 next Taipei midnight exact boundary',
      created_at: '2026-12-15T16:00:00.000Z', // 00:00+08 next day (exclusive)
      hot_score: 500,
    },
    {
      id: 'model-1',
      kind: 'post',
      author_username: 'alice',
      author_name: 'Alice',
      text: 'Claude Sonnet coding evals look strong today',
      url: 'javascript:alert(1)',
      created_at: '2026-12-15T06:00:00.000Z',
      like_count: 20,
      repost_count: 5,
      hot_score: 40,
    },
    {
      id: 'model-1', // duplicate ID with higher score
      kind: 'post',
      author_username: 'alice',
      author_name: 'Alice',
      text: 'Claude Sonnet coding evals look strong today',
      url: 'https://x.com/alice/status/1',
      created_at: '2026-12-15T06:00:00.000Z',
      like_count: 40,
      repost_count: 10,
      hot_score: 85,
    },
    {
      id: 'model-2',
      kind: 'post',
      author_username: 'bob',
      text: 'OpenAI o3 reasoning model update',
      url: 'https://x.com/bob/status/2',
      created_at: '2026-12-15T07:00:00.000Z',
      like_count: 100,
      repost_count: 20,
      hot_score: 120,
    },
    {
      id: 'chip-1',
      kind: 'post',
      text: 'Nvidia GB200 cluster deployment and TSMC capacity update',
      created_at: '2026-12-15T09:00:00.000Z',
      like_count: 50,
      repost_count: 10,
      hot_score: null, // uses engagement: 50 + 30 = 80
    },
    {
      id: 'general-1',
      kind: 'post',
      text: 'Some general tech commentary without specific subtopic keywords',
      created_at: '2026-12-15T10:00:00.000Z',
      hot_score: 999, // fallback general-ai must still rank after concrete topics
    },
  ];

  const digest = aggregateXAiDigest(rows, {
    window: windowRes.window,
    maxPostsPerTopic: 1,
  });

  assert.equal(digest.summary.totalPosts, 4);
  assert.equal(digest.summary.topicCount, 3);
  assert.deepEqual(
    digest.topics.map((t) => t.id),
    ['models-releases', 'chips-infra', 'general-ai'],
  );

  // models-releases had 2 posts (totalHeat 205), capped to 1 post in output
  const modelsTopic = digest.topics[0];
  assert.equal(modelsTopic.postCount, 2);
  assert.equal(modelsTopic.totalHeat, 205);
  assert.equal(modelsTopic.posts.length, 1);
  assert.equal(modelsTopic.posts[0].id, 'model-2');

  // chips-infra computed fallback engagement score 80
  assert.equal(digest.topics[1].posts[0].heatScore, 80);
  assert.equal(digest.topics[1].posts[0].scoreSource, 'engagement');

  // unsafe URL sanitized to null
  const unsafeNormalized = normalizeXPost({
    id: 'u1',
    text: 'hi',
    url: 'javascript:alert(1)',
    author_avatar_url: 'data:image/png;base64,abc',
  });
  assert.equal(unsafeNormalized.url, null);
  assert.equal(unsafeNormalized.author_avatar_url, null);
});

test('aggregate: supports topicFilter while preserving availableTopics and summary', () => {
  const digest = aggregateXAiDigest(
    [
      {
        id: 'p1',
        kind: 'post',
        text: 'Claude Code MCP workflow',
        hot_score: 50,
      },
      {
        id: 'p2',
        kind: 'post',
        text: 'Nvidia Blackwell B200 GPU',
        hot_score: 90,
      },
    ],
    { topicFilter: 'agents-coding' },
  );

  assert.equal(digest.summary.totalPosts, 2);
  assert.equal(digest.availableTopics.length, 2);
  assert.equal(digest.topics.length, 1);
  assert.equal(digest.topics[0].id, 'agents-coding');
});
