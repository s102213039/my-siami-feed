import assert from 'node:assert/strict';
import test from 'node:test';
import { spectrumBars, waveformYs } from '../../lib/audio/visual.ts';

test('waveform and spectrum stay inside the canvas', () => {
  assert.deepEqual(waveformYs([0, 128, 255], 100), [0, 50, 99.609375]);
  const bars = spectrumBars([0, 255, 128, 64], 2);
  assert.equal(bars.length, 2);
  assert.equal(bars[0], 1);
  assert.ok(bars[1] < 1);
  assert.deepEqual(spectrumBars([], 4).length, 4);
});
