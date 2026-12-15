import assert from 'node:assert/strict';
import test from 'node:test';
import { defaultSynthPatch } from '../../lib/audio/patch.ts';

class Param {
  value = 0;
  setValueAtTime() { return this; }
  exponentialRampToValueAtTime() { return this; }
  linearRampToValueAtTime() { return this; }
  cancelScheduledValues() { return this; }
}

class Node {
  connect() { return this; }
  disconnect() {}
  start() {}
  stop() {}
  frequency = new Param();
  gain = new Param();
  Q = new Param();
  threshold = new Param();
  knee = new Param();
  ratio = new Param();
  attack = new Param();
  release = new Param();
  positionX = new Param();
  positionY = new Param();
  positionZ = new Param();
  fftSize = 0;
  type = 'sine';
  buffer: { getChannelData: () => Float32Array } | null = null;
  onaudioprocess: ((event: unknown) => void) | null = null;
}

class FakeContext {
  state = 'suspended';
  currentTime = 1.25;
  sampleRate = 44100;
  destination = new Node();
  listener = { positionX: new Param(), positionY: new Param(), positionZ: new Param() };
  resume() {
    this.state = 'running';
    return Promise.resolve();
  }
  createGain() { return new Node(); }
  createOscillator() { return new Node(); }
  createBiquadFilter() { return new Node(); }
  createDynamicsCompressor() { return new Node(); }
  createAnalyser() { return new Node(); }
  createPanner() { return new Node(); }
  createBuffer(_channels: number, length: number) {
    const data = new Float32Array(length);
    return { getChannelData: () => data };
  }
  createBufferSource() { return new Node(); }
  createScriptProcessor() { return new Node(); }
}

function installWindow() {
  const store = new Map<string, string>();
  let failGet = false;
  let failSet = false;
  let onMotion: (() => void) | null = null;
  let reduced = false;
  const windowStub = {
    AudioContext: FakeContext,
    localStorage: {
      getItem(key: string) {
        if (failGet) throw new Error('storage');
        return store.get(key) ?? null;
      },
      setItem(key: string, value: string) {
        if (failSet) throw new Error('storage');
        store.set(key, value);
      },
    },
    matchMedia() {
      return {
        get matches() { return reduced; },
        addEventListener(_type: string, listener: () => void) { onMotion = listener; },
        removeEventListener() {},
      };
    },
    set reduced(value: boolean) { reduced = value; },
    fireMotion() { onMotion?.(); },
    set failGet(value: boolean) { failGet = value; },
    set failSet(value: boolean) { failSet = value; },
  };
  Object.assign(globalThis, { window: windowStub });
  return windowStub;
}

test('engine drives a mocked audio context', async () => {
  const browser = installWindow();
  browser.localStorage.setItem('siami-feed-audio', JSON.stringify({
    muted: false,
    siteMuted: false,
    volume: 0.5,
    ambient: false,
  }));
  const { getAudioEngine } = await import('../../lib/audio/engine.ts');
  const engine = getAudioEngine();
  let notices = 0;
  const unsubscribe = engine.subscribe(() => { notices += 1; });
  assert.equal(engine.currentTime(), 0);
  assert.equal(engine.getAnalyser(), null);

  engine.hydrate();
  engine.unlock();
  assert.equal(engine.currentTime(), 1.25);
  assert.ok(engine.getAnalyser());
  assert.equal(engine.getSnapshot().unlocked, true);
  assert.equal(engine.getSnapshot().volume, 0.5);

  engine.setMuted(false);
  engine.setVolume(0.8);
  engine.setAmbient(true);
  engine.setSiteMuted(true);
  engine.setNarrationDuck(true);
  engine.setSiteMuted(false);
  engine.setNarrationDuck(false);
  engine.playCue('click');
  engine.preview('click');
  engine.previewTone({ type: 'sine', frequency: 440, startMs: 0, durationMs: 80, gain: 0.05 });
  engine.playNotes([]);
  engine.playNotes([{ frequency: 330, startMs: 0, durationMs: 100, gain: 0.04 }]);
  engine.previewPatch(defaultSynthPatch());
  engine.startLoop([], 500);
  engine.startLoop([{ frequency: 220, startMs: 0, durationMs: 200, gain: 0.04 }], 800);
  engine.stopLoop();
  engine.scheduleHit('kick');
  engine.scheduleHit('snare', 2);
  engine.scheduleHit('hat', Number.NaN);
  engine.scheduleHit('downbeat', 1);
  engine.beginNote(Number.NaN);
  engine.beginNote(440, defaultSynthPatch());
  engine.beginNote(440);
  engine.endNote(440);
  engine.endNote(880);
  engine.playAtPan(523.25, 0.4, true);
  engine.playAtPan(Number.NaN, 0, false);
  engine.startRecording();
  engine.startRecording();
  const wav = engine.stopRecording();
  assert.ok(wav && wav.byteLength >= 44);
  assert.equal(engine.stopRecording(), null);

  browser.reduced = true;
  browser.fireMotion();
  assert.equal(engine.getSnapshot().reducedMotion, true);
  engine.setAmbient(true);
  engine.playCue('click');

  browser.failSet = true;
  engine.setVolume(0.2);
  browser.failSet = false;
  browser.failGet = true;
  engine.hydrate();
  browser.failGet = false;

  unsubscribe();
  assert.ok(notices > 0);
});
