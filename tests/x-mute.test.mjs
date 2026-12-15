import assert from 'node:assert/strict';
import { test } from 'node:test';
import { addMute, isMuted, parseMutes, removeMute } from '../lib/x/mute.mjs';

test('parses mute lists and ignores junk', () => {
  assert.deepEqual(parseMutes('{"authors":["Ada","ada"," @Bob "],"keywords":["廣告",""]}'), {
    authors: ['Ada', 'Bob'],
    keywords: ['廣告'],
  });
  assert.deepEqual(parseMutes('nope'), { authors: [], keywords: [] });
});

test('mutes an author or a keyword and can remove it', () => {
  const muted = addMute(addMute({ authors: [], keywords: [] }, 'authors', 'Ada'), 'keywords', '廣告');
  assert.equal(isMuted(muted, { author_username: 'ada', text: 'hello' }), true);
  assert.equal(isMuted(muted, { author_username: 'bea', text: '這是廣告' }), true);
  assert.equal(isMuted(muted, { author_username: 'bea', text: '模型' }), false);
  assert.deepEqual(removeMute(muted, 'keywords', '廣告').keywords, []);
});

test('keeps at most 50 mute entries', () => {
  let mutes = { authors: [], keywords: [] };
  for (let index = 0; index < 60; index += 1) mutes = addMute(mutes, 'keywords', `詞${index}`);
  assert.equal(mutes.keywords.length, 50);
});
