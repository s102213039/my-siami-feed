import assert from 'node:assert/strict';
import test from 'node:test';
import { cueForIncomingPost, nextMarketCue } from '../../lib/audio/cues.ts';
import { SOUND_IDS, SOUND_PRESETS } from '../../lib/audio/presets.ts';
import {
  canPlayDecorative,
  defaultAudioSettings,
  parseAudioSettings,
  serializeAudioSettings,
} from '../../lib/audio/settings.ts';
import { parseSeries, sonifySeries } from '../../lib/audio/sonify.ts';
import {
  articleSpeechText,
  clampSpeechRate,
  pickChineseVoice,
  type VoiceLike,
} from '../../lib/audio/speech.ts';

const voices: VoiceLike[] = [
  { lang: 'en-US', name: 'Samantha', voiceURI: 'en' },
  { lang: 'zh-CN', name: 'Tingting', voiceURI: 'cn', localService: true },
  { lang: 'zh-TW', name: 'Meijia', voiceURI: 'tw', localService: true },
];

test('sound stays off until the stored choice says otherwise', () => {
  const defaults = defaultAudioSettings();
  assert.equal(defaults.muted, true);
  assert.equal(defaults.ambient, false);
  assert.equal(canPlayDecorative(defaults, false), false);
  assert.equal(canPlayDecorative({ ...defaults, muted: false }, true), false);
  assert.equal(canPlayDecorative({ ...defaults, muted: false }, false), true);
});

test('preferences survive a round trip and reject garbage', () => {
  const stored = serializeAudioSettings({ muted: false, siteMuted: true, volume: 2, ambient: true });
  assert.deepEqual(parseAudioSettings(stored), { muted: false, siteMuted: true, volume: 1, ambient: true });
  assert.equal(parseAudioSettings(JSON.stringify({ muted: false })).siteMuted, false);
  assert.equal(canPlayDecorative({ ...defaultAudioSettings(), muted: false, siteMuted: true }, false), false);
  assert.deepEqual(parseAudioSettings('not-json'), defaultAudioSettings());
  assert.deepEqual(parseAudioSettings(null), defaultAudioSettings());
  assert.equal(parseAudioSettings(JSON.stringify({ volume: Number.NaN })).volume, 0.4);
});

test('market chimes wait for a later move and keep the larger one', () => {
  const first = nextMarketCue({}, [
    { symbol: '2330.TW', changePercent: 0.2 },
    { symbol: '2317.TW', changePercent: -0.4 },
  ], false);
  assert.equal(first.cue, null);
  assert.equal(first.primed, true);

  const both = nextMarketCue(first.moves, [
    { symbol: '2330.TW', changePercent: 2.4 },
    { symbol: '2317.TW', changePercent: -3 },
  ], true);
  assert.equal(both.cue, 'market-down');

  const held = nextMarketCue(both.moves, [
    { symbol: '2330.TW', changePercent: 5 },
    { symbol: '2317.TW', changePercent: -3.4 },
  ], true);
  assert.equal(held.cue, null);

  const recovered = nextMarketCue(held.moves, [
    { symbol: '2330.TW', changePercent: 0.2 },
    { symbol: '2317.TW', changePercent: 1.8 },
  ], true);
  assert.equal(recovered.cue, 'market-up');
});

test('incoming posts choose article, X, or silence', () => {
  assert.equal(cueForIncomingPost({ postType: 'news', title: '央行決議' }), 'article');
  assert.equal(cueForIncomingPost({
    postType: 'news',
    title: '新貼文',
    sourceUrl: 'https://x.com/example/status/1',
  }), 'x-post');
  assert.equal(cueForIncomingPost({
    postType: 'message',
    title: 'hello',
    sourceUrl: 'https://twitter.com/example/status/2',
  }), 'x-post');
  assert.equal(cueForIncomingPost({ postType: 'message', title: '留言' }), null);
  assert.equal(cueForIncomingPost({}), null);
});

test('sonification maps height to pitch and ignores empty input', () => {
  assert.deepEqual(sonifySeries([]), []);
  assert.deepEqual(parseSeries(''), []);
  assert.deepEqual(parseSeries('812, 814.5, drop -1'), [812, 814.5, -1]);

  const notes = sonifySeries([1, 1, 1]);
  assert.equal(notes.length, 3);
  assert.equal(notes[0].frequency, notes[2].frequency);

  const rising = sonifySeries([10, 20]);
  assert.ok(rising[1].frequency > rising[0].frequency);
  assert.ok(rising[1].startMs > rising[0].startMs);
});

test('speech prefers Taiwan Chinese and stays inside a calm rate', () => {
  assert.equal(clampSpeechRate(4), 1.6);
  assert.equal(clampSpeechRate(0), 0.6);
  assert.equal(clampSpeechRate(Number.NaN), 1);
  assert.equal(pickChineseVoice(voices)?.voiceURI, 'tw');
  assert.equal(pickChineseVoice(voices, 'cn')?.voiceURI, 'cn');
  assert.equal(pickChineseVoice(voices, 'en')?.voiceURI, 'tw');
  assert.equal(articleSpeechText(' 標題 ', '摘要'), '標題。摘要');
  assert.equal(articleSpeechText('', ''), '');
  assert.equal(articleSpeechText('題', '字'.repeat(600)).length <= 501, true);
});

test('every feed cue has a quiet synthesized preset', () => {
  assert.ok(SOUND_IDS.length >= 8);
  for (const id of SOUND_IDS) {
    assert.ok(SOUND_PRESETS[id].tones.length > 0);
    assert.ok(SOUND_PRESETS[id].tones.every((tone) => tone.gain <= 0.08));
  }
});
