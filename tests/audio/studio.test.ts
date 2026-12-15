import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampBpm,
  clampDrumPattern,
  defaultDrumPattern,
  decodeDrumShare,
  drumPatternFromSearch,
  drumPreset,
  drumShareSearch,
  encodeDrumShare,
  hitsForStep,
  loadDrumPattern,
  metronomeClick,
  parseDrumPattern,
  stepSeconds,
} from '../../lib/audio/drums.ts';
import { ambientBusGain, narrationIndexAfter, narrationQueue } from '../../lib/audio/playlist.ts';
import { keyboardNoteFor, panPosition } from '../../lib/audio/stage.ts';
import { concatFloats, encodeWav } from '../../lib/audio/wav.ts';

test('wav encoder writes a mono 16-bit header and clamps samples', () => {
  const wav = encodeWav(new Float32Array([0, 1, -2]), 44100);
  assert.equal(wav.length, 44 + 6);
  assert.equal(String.fromCharCode(...wav.slice(0, 4)), 'RIFF');
  assert.equal(String.fromCharCode(...wav.slice(8, 12)), 'WAVE');
  const view = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  assert.equal(view.getUint16(22, true), 1);
  assert.equal(view.getUint32(24, true), 44100);
  assert.equal(view.getInt16(44, true), 0);
  assert.equal(view.getInt16(46, true), 0x7fff);
  assert.equal(view.getInt16(48, true), -0x8000);

  const empty = encodeWav(new Float32Array(), Number.NaN);
  assert.equal(empty.length, 44);
  assert.equal(new DataView(empty.buffer, empty.byteOffset, empty.byteLength).getUint32(24, true), 44100);

  const merged = concatFloats([new Float32Array([1, 2]), new Float32Array([3])]);
  assert.deepEqual(Array.from(merged), [1, 2, 3]);
});

test('pan and keyboard stay inside one octave', () => {
  assert.deepEqual(panPosition(2), { x: 1, y: 0, z: 0.4 });
  assert.deepEqual(panPosition(-2), { x: -1, y: 0, z: 0.4 });
  assert.deepEqual(panPosition(Number.NaN), { x: 0, y: 0, z: 0.4 });
  assert.equal(keyboardNoteFor('A')?.name, 'C4');
  assert.equal(keyboardNoteFor('A')?.hz, 261.63);
  assert.equal(keyboardNoteFor('k')?.name, 'C5');
  assert.equal(keyboardNoteFor('q'), null);
});

test('narration ducks the bed and skips blank articles', () => {
  assert.equal(ambientBusGain(false, true), 0);
  assert.equal(ambientBusGain(true, false), 0.02);
  assert.equal(ambientBusGain(true, true), 0.004);
  const queue = narrationQueue([
    { id: 'a', title: '標題', summary: '摘要' },
    { id: 'b', title: '  ', summary: '' },
  ]);
  assert.deepEqual(queue, [{ id: 'a', text: '標題。摘要' }]);
  assert.equal(narrationIndexAfter(0, 2), 1);
  assert.equal(narrationIndexAfter(1, 2), null);
  assert.equal(narrationIndexAfter(0, 0), null);
});

test('drum pattern clamps and the metronome accents the bar', () => {
  assert.equal(clampBpm(10), 40);
  assert.equal(clampBpm('fast'), 96);
  const pattern = defaultDrumPattern();
  assert.equal(pattern.steps.length, 16);
  assert.equal(pattern.steps[0].kick, true);
  assert.equal(pattern.steps[4].snare, true);
  const clamped = clampDrumPattern({ bpm: 999, steps: [{ kick: true }] });
  assert.equal(clamped.bpm, 200);
  assert.equal(clamped.steps.length, 16);
  assert.equal(clamped.steps[0].kick, true);
  assert.equal(clamped.steps[1].kick, false);
  assert.equal(parseDrumPattern('['), null);
  assert.equal(parseDrumPattern('[]'), null);
  assert.equal(metronomeClick(0), 'downbeat');
  assert.equal(metronomeClick(4), 'beat');
  assert.equal(metronomeClick(16), 'downbeat');
  assert.equal(metronomeClick(1), null);
  assert.equal(stepSeconds(120), 0.125);
  assert.deepEqual(hitsForStep(pattern, 0), ['kick', 'hat', 'downbeat']);
  assert.deepEqual(hitsForStep(pattern, 4), ['kick', 'snare', 'hat', 'beat']);
  assert.deepEqual(hitsForStep(pattern, 1), []);
  assert.deepEqual(hitsForStep({ ...pattern, metronome: false }, 0), ['kick', 'hat']);
});

test('drum presets round-trip through a share code and a url', () => {
  const basic = drumPreset('basic');
  assert.ok(basic);
  assert.equal(encodeDrumShare(basic), encodeDrumShare(defaultDrumPattern()));
  assert.deepEqual(decodeDrumShare(encodeDrumShare(basic)), basic);
  const backbeat = drumPreset('backbeat');
  const sparse = drumPreset('sparse');
  assert.equal(backbeat?.bpm, 100);
  assert.equal(backbeat?.steps[4].snare, true);
  assert.equal(backbeat?.steps[4].kick, false);
  assert.equal(sparse?.bpm, 80);
  assert.equal(sparse?.metronome, false);
  assert.equal(sparse?.steps[0].kick, true);
  assert.equal(sparse?.steps[4].hat, true);
  assert.equal(sparse?.steps[4].kick, false);
  assert.equal(drumPreset('nope'), null);
  assert.equal(decodeDrumShare('nope'), null);
  assert.deepEqual(loadDrumPattern(null), defaultDrumPattern());
  assert.equal(loadDrumPattern(encodeDrumShare(sparse!)).bpm, 80);
  const search = drumShareSearch(backbeat!);
  assert.deepEqual(drumPatternFromSearch(search), backbeat);
  assert.equal(drumPatternFromSearch(''), null);
});
