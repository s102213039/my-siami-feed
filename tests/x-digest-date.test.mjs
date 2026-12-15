import assert from 'node:assert/strict';
import { test } from 'node:test';
import { taipeiDateLabel, taipeiDayRange } from '../lib/x/digestDate.mjs';

test('labels a taipei calendar day and rejects impossible dates', () => {
  assert.equal(taipeiDateLabel('2026-12-14T16:00:00.000Z'), '2026-12-15');
  assert.equal(taipeiDateLabel('2026-12-14T15:59:59.000Z'), '2026-12-14');
  assert.deepEqual(taipeiDayRange('2026-12-15'), {
    start: '2026-12-14T16:00:00.000Z',
    end: '2026-12-15T16:00:00.000Z',
  });
  assert.equal(taipeiDayRange('2026-02-31'), null);
  assert.equal(taipeiDayRange('nope'), null);
});
