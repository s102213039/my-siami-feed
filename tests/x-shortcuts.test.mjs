import assert from 'node:assert/strict';
import { test } from 'node:test';
import { feedShortcut, isTypingTarget } from '../lib/x/shortcuts.mjs';

test('maps live feed keys and ignores typing', () => {
  assert.equal(feedShortcut('j'), 'next');
  assert.equal(feedShortcut('k'), 'prev');
  assert.equal(feedShortcut('o'), 'open');
  assert.equal(feedShortcut('s'), 'save');
  assert.equal(feedShortcut('?'), 'help');
  assert.equal(feedShortcut('j', { typing: true }), null);
  assert.equal(feedShortcut('Enter'), null);
  assert.equal(isTypingTarget({ tagName: 'INPUT' }), true);
  assert.equal(isTypingTarget({ tagName: 'DIV', isContentEditable: true }), true);
  assert.equal(isTypingTarget({ tagName: 'BUTTON' }), false);
});
