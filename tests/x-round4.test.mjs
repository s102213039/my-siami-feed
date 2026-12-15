import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { classifyPost, POST_CATEGORIES } from '../lib/x/classify.mjs';
import { rankAuthors } from '../lib/x/authorRank.mjs';
import { selectDailyHighlights } from '../lib/x/dailyDigest.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function source(relativePath) {
  return readFileSync(resolve(root, relativePath), 'utf8');
}

function categoryOf(result) {
  if (typeof result === 'string') return result;
  return result?.category ?? result?.id;
}

test('classifyPost marks a traditional Chinese model post as zh-community', () => {
  assert.equal(POST_CATEGORIES.some((item) => item.id === 'zh-community'), true);
  assert.equal(categoryOf(classifyPost('台灣中文模型發佈')), 'zh-community');
});

test('selectDailyHighlights ranks the higher hot_score first inside 24 hours', () => {
  const now = new Date();
  const cooler = {
    id: 'cooler',
    kind: 'post',
    text: '較冷',
    author_username: 'cool',
    created_at: new Date(now.getTime() - 2 * 60 * 60 * 1000).toISOString(),
    hot_score: 2,
  };
  const hotter = {
    id: 'hotter',
    kind: 'post',
    text: '較熱',
    author_username: 'hot',
    created_at: new Date(now.getTime() - 60 * 60 * 1000).toISOString(),
    hot_score: 9,
  };

  const picked = selectDailyHighlights([cooler, hotter], now);
  assert.equal(picked[0].id, 'hotter');
  assert.ok(picked[0].hot_score > (picked[1]?.hot_score ?? -Infinity));
});

test('rankAuthors merges the same username regardless of case', () => {
  const ranked = rankAuthors([
    { id: '1', kind: 'post', author_username: 'Ada', text: '第一則', hot_score: 1 },
    { id: '2', kind: 'post', author_username: 'ada', text: '第二則', hot_score: 3 },
  ]);
  const merged = ranked.find((row) => {
    const name = String(row.username ?? row.author_username ?? '').toLowerCase();
    return name === 'ada';
  });
  assert.equal(merged.postCount, 2);
});

test('daily digest and author screens expose the expected labels', () => {
  assert.match(source('components/XDailyDigest.tsx'), /今日精選/);
  assert.match(source('app/authors/page.tsx'), /AuthorLeaderboard/);
  assert.match(source('components/AuthorLeaderboard.tsx'), /作者排行/);
});
