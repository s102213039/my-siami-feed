import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isBookmarked, parseBookmarks, toggleBookmark } from '../lib/x/bookmarks.mjs';

test('parses bookmark ids and ignores junk', () => {
  assert.deepEqual(parseBookmarks('["a","a"," ",1]'), ['a', '1']);
  assert.deepEqual(parseBookmarks('nope'), []);
});

test('toggles a post id', () => {
  const saved = toggleBookmark([], 'post-1');
  assert.equal(isBookmarked(saved, 'post-1'), true);
  assert.deepEqual(toggleBookmark(saved, 'post-1'), []);
});
