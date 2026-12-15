import assert from 'node:assert/strict';
import test from 'node:test';
import { midiFrequency, midiInputSupported, midiNoteEvent } from '../../lib/audio/midi.ts';

test('midi notes become stable pitches and ignore other messages', () => {
  assert.equal(midiFrequency(69), 440);
  assert.equal(midiFrequency(60), 261.63);
  assert.equal(midiFrequency(1.5), null);
  assert.equal(midiFrequency(-1), null);
  assert.deepEqual(midiNoteEvent([0x90, 60, 20]), { type: 'on', note: 60, frequency: 261.63 });
  assert.deepEqual(midiNoteEvent([0x90, 60, 0]), { type: 'off', note: 60, frequency: 261.63 });
  assert.deepEqual(midiNoteEvent([0x80, 69, 0]), { type: 'off', note: 69, frequency: 440 });
  assert.equal(midiNoteEvent([0xb0, 7, 100]), null);
  assert.equal(midiNoteEvent([0x90]), null);
  assert.equal(midiInputSupported(null), false);
  assert.equal(midiInputSupported({}), false);
  assert.equal(midiInputSupported({ requestMIDIAccess() { return Promise.resolve(); } }), true);
});
