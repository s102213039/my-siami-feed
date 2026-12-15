import type { MetronomeClick } from './drums.ts';
import type { SynthPatch } from './patch.ts';
import { panPosition } from './stage.ts';

function noiseBuffer(context: AudioContext): AudioBuffer {
  const key = '__siamiNoise';
  const stored = (context as AudioContext & { [key]?: AudioBuffer })[key];
  if (stored) return stored;
  const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let index = 0; index < channel.length; index += 1) {
    channel[index] = Math.random() * 2 - 1;
  }
  (context as AudioContext & { [key]?: AudioBuffer })[key] = buffer;
  return buffer;
}

function envGain(context: AudioContext, when: number, peak: number, duration: number): GainNode {
  const gain = context.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak), when + Math.min(0.012, duration / 3));
  gain.gain.exponentialRampToValueAtTime(0.0001, when + duration);
  return gain;
}

export function playKick(context: AudioContext, destination: AudioNode, when: number) {
  const osc = context.createOscillator();
  const gain = envGain(context, when, 0.09, 0.18);
  osc.type = 'sine';
  osc.frequency.setValueAtTime(156, when);
  osc.frequency.exponentialRampToValueAtTime(48, when + 0.12);
  osc.connect(gain);
  gain.connect(destination);
  osc.start(when);
  osc.stop(when + 0.2);
}

export function playSnare(context: AudioContext, destination: AudioNode, when: number) {
  const noise = context.createBufferSource();
  noise.buffer = noiseBuffer(context);
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1800, when);
  filter.Q.setValueAtTime(0.7, when);
  const gain = envGain(context, when, 0.05, 0.14);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  noise.start(when);
  noise.stop(when + 0.16);

  const body = context.createOscillator();
  const bodyGain = envGain(context, when, 0.03, 0.1);
  body.type = 'triangle';
  body.frequency.setValueAtTime(196, when);
  body.connect(bodyGain);
  bodyGain.connect(destination);
  body.start(when);
  body.stop(when + 0.12);
}

export function playHat(context: AudioContext, destination: AudioNode, when: number) {
  const noise = context.createBufferSource();
  noise.buffer = noiseBuffer(context);
  const filter = context.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(7000, when);
  const gain = envGain(context, when, 0.028, 0.045);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  noise.start(when);
  noise.stop(when + 0.06);
}

export function playTick(context: AudioContext, destination: AudioNode, when: number, click: MetronomeClick) {
  const osc = context.createOscillator();
  const gain = envGain(context, when, click === 'downbeat' ? 0.05 : 0.028, 0.05);
  osc.type = 'sine';
  osc.frequency.setValueAtTime(click === 'downbeat' ? 1400 : 980, when);
  osc.connect(gain);
  gain.connect(destination);
  osc.start(when);
  osc.stop(when + 0.07);
}

export interface LiveVoice {
  osc: OscillatorNode;
  gain: GainNode;
}

export function startLiveVoice(
  context: AudioContext,
  destination: AudioNode,
  frequency: number,
  patch: SynthPatch
): LiveVoice {
  const now = context.currentTime;
  const attack = Math.max(0.005, patch.attackMs / 1000);
  const decay = Math.max(0.005, patch.decayMs / 1000);
  const peak = Math.max(0.0001, patch.gain);
  const sustain = Math.max(0.0001, peak * patch.sustain);
  const osc = context.createOscillator();
  const gain = context.createGain();
  const filter = context.createBiquadFilter();
  filter.type = patch.filterType;
  filter.frequency.setValueAtTime(patch.filterHz, now);
  filter.Q.setValueAtTime(patch.filterQ, now);
  osc.type = patch.waveform;
  osc.frequency.setValueAtTime(Math.max(1, frequency), now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peak, now + attack);
  gain.gain.exponentialRampToValueAtTime(sustain, now + attack + decay);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  osc.start(now);
  return { osc, gain };
}

export function releaseLiveVoice(context: AudioContext, voice: LiveVoice, releaseMs: number) {
  const now = context.currentTime;
  const release = Math.max(0.02, releaseMs / 1000);
  voice.gain.gain.cancelScheduledValues(now);
  voice.gain.gain.setValueAtTime(Math.max(0.0001, voice.gain.gain.value), now);
  voice.gain.gain.exponentialRampToValueAtTime(0.0001, now + release);
  voice.osc.stop(now + release + 0.03);
}

function placePanner(panner: PannerNode, x: number, y: number, z: number, when: number) {
  if (typeof panner.positionX?.setValueAtTime === 'function') {
    panner.positionX.setValueAtTime(x, when);
    panner.positionY.setValueAtTime(y, when);
    panner.positionZ.setValueAtTime(z, when);
    return;
  }
  panner.setPosition(x, y, z);
}

export function playPanned(
  context: AudioContext,
  destination: AudioNode,
  frequency: number,
  pan: number,
  sweep: boolean
) {
  const when = context.currentTime;
  const start = panPosition(pan);
  const end = panPosition(sweep ? -start.x : start.x);
  const osc = context.createOscillator();
  const gain = envGain(context, when, 0.05, sweep ? 1.5 : 0.35);
  const panner = context.createPanner();
  panner.panningModel = 'HRTF';
  panner.distanceModel = 'linear';
  panner.refDistance = 1;
  panner.maxDistance = 8;
  placePanner(panner, start.x, start.y, start.z, when);
  if (sweep && typeof panner.positionX?.linearRampToValueAtTime === 'function') {
    panner.positionX.linearRampToValueAtTime(end.x, when + 1.4);
  }
  if (context.listener.positionX) {
    context.listener.positionX.setValueAtTime(0, when);
    context.listener.positionY.setValueAtTime(0, when);
    context.listener.positionZ.setValueAtTime(0, when);
  }
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(Math.max(1, frequency), when);
  osc.connect(gain);
  gain.connect(panner);
  panner.connect(destination);
  osc.start(when);
  osc.stop(when + (sweep ? 1.55 : 0.4));
}

export type StudioHit = 'kick' | 'snare' | 'hat' | MetronomeClick;

export function scheduleStudioHit(
  context: AudioContext,
  destination: AudioNode,
  when: number,
  hit: StudioHit,
) {
  if (hit === 'kick') {
    playKick(context, destination, when);
    return;
  }
  if (hit === 'snare') {
    playSnare(context, destination, when);
    return;
  }
  if (hit === 'hat') {
    playHat(context, destination, when);
    return;
  }
  playTick(context, destination, when, hit);
}
