import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rankAuthors } from '../lib/x/authorRank.mjs';

test('merges username case and keeps the first spelling', () => {
  const ranked = rankAuthors([
    {
      author_username: 'Ada',
      author_name: 'Early',
      author_avatar_url: 'https://cdn.example/a.png',
      hot_score: 1,
      like_count: 2,
    },
    {
      kind: 'post',
      author_username: 'ada',
      author_name: 'Later',
      author_avatar_url: 'https://cdn.example/b.png',
      hot_score: '4',
      like_count: 3,
    },
    {
      author_username: 'ADA',
      author_name: '   ',
      author_avatar_url: '',
      hot_score: 'nope',
      like_count: 'bad',
    },
  ]);

  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].username, 'Ada');
  assert.equal(ranked[0].name, 'Early');
  assert.equal(ranked[0].avatar, 'https://cdn.example/a.png');
  assert.equal(ranked[0].postCount, 3);
  assert.equal(ranked[0].hotSum, 5);
  assert.equal(ranked[0].likeSum, 5);
});

test('skips rows without a username', () => {
  const ranked = rankAuthors([
    { author_username: '', hot_score: 9 },
    { author_username: '   ', hot_score: 9 },
    { author_username: null, hot_score: 9 },
    { hot_score: 9, like_count: 9 },
    { author_username: 'bob', hot_score: 1, like_count: 2 },
  ]);

  assert.equal(ranked.length, 1);
  assert.equal(ranked[0].username, 'bob');
  assert.equal(ranked[0].postCount, 1);
  assert.equal(ranked[0].likeSum, 2);
});

test('skips replies and still counts rows with no kind', () => {
  const ranked = rankAuthors([
    { kind: 'reply', author_username: 'replyguy', hot_score: 100, like_count: 50 },
    { kind: 'post', author_username: 'ada', hot_score: 2, like_count: 1 },
    { author_username: 'ada', hot_score: 3, like_count: 4 },
  ]);

  assert.deepEqual(ranked.map((row) => row.username), ['ada']);
  assert.equal(ranked[0].postCount, 2);
  assert.equal(ranked[0].hotSum, 5);
  assert.equal(ranked[0].likeSum, 5);
});

test('sorts by hot sum, then by post count', () => {
  const ranked = rankAuthors([
    { author_username: 'low', hot_score: 1 },
    { author_username: 'tied', hot_score: 4 },
    { author_username: 'busy', hot_score: 2 },
    { author_username: 'busy', hot_score: 2 },
    { author_username: 'hot', hot_score: 10 },
  ]);

  assert.deepEqual(
    ranked.map((row) => row.username),
    ['hot', 'busy', 'tied', 'low'],
  );
});
