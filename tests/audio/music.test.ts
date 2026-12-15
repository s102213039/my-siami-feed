import assert from 'node:assert/strict';
import test from 'node:test';
import { densityForCount, planMusic, tempoForCount } from '../../lib/audio/generative.ts';
import { isFinanceNews, scoreNewsMood } from '../../lib/audio/mood.ts';
import { clampPatch, parsePatch, serializePatch } from '../../lib/audio/patch.ts';

test('finance headlines set the mood and ignore unrelated copy', () => {
  const bright = scoreNewsMood([
    { title: '台股上漲', summary: '權值股看好', categoryName: '財經' },
    { title: '地震', summary: '山區下滑', categoryName: '社會' },
  ]);
  assert.equal(bright.mood, 'bright');
  assert.equal(bright.financeCount, 1);
  assert.equal(bright.articleCount, 2);
  assert.equal(isFinanceNews({ title: '社區活動', summary: '週末散步' }), false);

  const heavy = scoreNewsMood([
    { title: '股市重挫', summary: '外資賣超，市場看壞', categoryName: '金融' },
  ]);
  assert.equal(heavy.mood, 'heavy');
  assert.ok(heavy.score < 0);

  const calm = scoreNewsMood([{ title: '今日氣象', summary: '多雲' }]);
  assert.equal(calm.mood, 'calm');
  assert.equal(calm.score, 0);
});

test('article count changes tempo and rhythm, mood changes the chords', () => {
  assert.equal(tempoForCount(0), 72);
  assert.equal(densityForCount(0), 'pad');
  assert.equal(tempoForCount(10), 116);
  assert.equal(densityForCount(10), 'arp');

  const quiet = planMusic([]);
  assert.equal(quiet.bpm, 72);
  assert.equal(quiet.density, 'pad');
  assert.deepEqual(quiet.chordNames, ['C', 'Am', 'F', 'G']);
  assert.ok(quiet.notes.length >= 12);
  assert.equal(quiet.loopMs, Math.round((60000 / 72) * 16));

  const busy = planMusic(Array.from({ length: 9 }, (_, index) => ({
    title: `台股下跌 ${index}`,
    summary: '利空與虧損',
    categoryName: '財經',
  })));
  assert.equal(busy.mood.mood, 'heavy');
  assert.equal(busy.bpm, 116);
  assert.equal(busy.density, 'arp');
  assert.deepEqual(busy.chordNames, ['Am', 'F', 'Dm', 'E']);
  assert.ok(busy.notes.length > quiet.notes.length);
  assert.ok(busy.notes.every((note) => note.gain <= 0.08 && note.frequency > 40));
});

test('synth patches clamp and round-trip as JSON', () => {
  const wild = clampPatch({
    waveform: 'square',
    attackMs: 5000,
    decayMs: -4,
    sustain: 2,
    releaseMs: 1,
    filterType: 'bandpass',
    filterHz: 20,
    filterQ: 40,
    gain: 1,
    noteHz: 9000,
  });
  assert.equal(wild.attackMs, 800);
  assert.equal(wild.decayMs, 5);
  assert.equal(wild.sustain, 1);
  assert.equal(wild.releaseMs, 20);
  assert.equal(wild.filterHz, 80);
  assert.equal(wild.filterQ, 12);
  assert.equal(wild.gain, 0.08);
  assert.equal(wild.noteHz, 1600);
  assert.equal(wild.waveform, 'square');
  assert.equal(wild.filterType, 'bandpass');

  const parsed = parsePatch(serializePatch(wild));
  assert.deepEqual(parsed, wild);
  assert.equal(parsePatch('nope'), null);
  assert.equal(parsePatch('[]'), null);
  assert.equal(parsePatch(JSON.stringify({ waveform: 'noise' }))?.waveform, 'sine');
});
