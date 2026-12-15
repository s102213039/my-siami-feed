import { startSampleCapture, type SampleCapture } from './capture.ts';
import type { ScoreNote } from './generative.ts';
import { ambientBusGain } from './playlist.ts';
import { defaultSynthPatch, type SynthPatch } from './patch.ts';
import { SOUND_PRESETS, type SoundId, type ToneStep } from './presets.ts';
import {
  canPlayDecorative,
  clampVolume,
  defaultAudioSettings,
  parseAudioSettings,
  serializeAudioSettings,
  AUDIO_STORAGE_KEY,
} from './settings.ts';
import type { SonificationNote } from './sonify.ts';
import {
  playPanned,
  releaseLiveVoice,
  scheduleStudioHit,
  startLiveVoice,
  type LiveVoice,
  type StudioHit,
} from './studioNodes.ts';
import { encodeWav } from './wav.ts';

export type { StudioHit };

export interface EngineSnapshot {
  muted: boolean;
  siteMuted: boolean;
  volume: number;
  ambient: boolean;
  reducedMotion: boolean;
  unlocked: boolean;
  recording: boolean;
}

type Listener = () => void;

interface Graph {
  context: AudioContext;
  master: GainNode;
  preview: GainNode;
  ambient: GainNode;
  analyser: AnalyserNode;
  ambientOscs: OscillatorNode[];
}

export interface AudioEngine {
  getSnapshot(): EngineSnapshot;
  subscribe(listener: Listener): () => void;
  hydrate(): void;
  unlock(): void;
  setMuted(muted: boolean): void;
  setSiteMuted(siteMuted: boolean): void;
  setVolume(volume: number): void;
  setAmbient(enabled: boolean): void;
  playCue(id: SoundId): void;
  preview(id: SoundId): void;
  previewTone(tone: ToneStep): void;
  playNotes(notes: readonly SonificationNote[]): void;
  previewPatch(patch: SynthPatch): void;
  startLoop(notes: readonly ScoreNote[], loopMs: number): void;
  stopLoop(): void;
  getAnalyser(): AnalyserNode | null;
  setNarrationDuck(ducked: boolean): void;
  currentTime(): number;
  scheduleHit(hit: StudioHit, when?: number): void;
  beginNote(frequency: number, patch?: SynthPatch): void;
  endNote(frequency: number): void;
  playAtPan(frequency: number, pan: number, sweep?: boolean): void;
  startRecording(): void;
  stopRecording(): Uint8Array | null;
}

function createContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor = window.AudioContext
    ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  return new Ctor();
}

function scheduleTones(graph: Graph, tones: readonly ToneStep[], destination: AudioNode, when: number) {
  for (const tone of tones) {
    const start = when + tone.startMs / 1000;
    const duration = Math.max(0.03, tone.durationMs / 1000);
    const osc = graph.context.createOscillator();
    const gain = graph.context.createGain();
    const filter = graph.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(tone.filterHz ?? 2000, start);
    osc.type = tone.type;
    osc.frequency.setValueAtTime(Math.max(1, tone.frequency), start);
    if (tone.endFrequency && tone.endFrequency > 0) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, tone.endFrequency), start + duration);
    }
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, tone.gain), start + Math.min(0.02, duration / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    osc.start(start);
    osc.stop(start + duration + 0.04);
  }
}

function scheduleScore(graph: Graph, notes: readonly ScoreNote[], destination: AudioNode, when: number): OscillatorNode[] {
  const voices: OscillatorNode[] = [];
  for (const note of notes) {
    const start = when + note.startMs / 1000;
    const duration = Math.max(0.05, note.durationMs / 1000);
    const osc = graph.context.createOscillator();
    const gain = graph.context.createGain();
    const filter = graph.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, start);
    osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.max(1, note.frequency), start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, note.gain), start + Math.min(0.08, duration / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
    voices.push(osc);
  }
  return voices;
}

function schedulePatch(graph: Graph, patch: SynthPatch, destination: AudioNode, when: number) {
  const attack = Math.max(0.005, patch.attackMs / 1000);
  const decay = Math.max(0.005, patch.decayMs / 1000);
  const release = Math.max(0.02, patch.releaseMs / 1000);
  const hold = 0.32;
  const peak = Math.max(0.0001, patch.gain);
  const sustain = Math.max(0.0001, peak * patch.sustain);
  const noteOff = when + attack + decay + hold;
  const osc = graph.context.createOscillator();
  const gain = graph.context.createGain();
  const filter = graph.context.createBiquadFilter();
  filter.type = patch.filterType;
  filter.frequency.setValueAtTime(patch.filterHz, when);
  filter.Q.setValueAtTime(patch.filterQ, when);
  osc.type = patch.waveform;
  osc.frequency.setValueAtTime(Math.max(1, patch.noteHz), when);
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(peak, when + attack);
  gain.gain.exponentialRampToValueAtTime(sustain, when + attack + decay);
  gain.gain.setValueAtTime(sustain, noteOff);
  gain.gain.exponentialRampToValueAtTime(0.0001, noteOff + release);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(destination);
  osc.start(when);
  osc.stop(noteOff + release + 0.05);
}

function createEngine(): AudioEngine {
  let settings = defaultAudioSettings();
  let reducedMotion = false;
  let graph: Graph | null = null;
  let media: MediaQueryList | null = null;
  let loopTimer: ReturnType<typeof setInterval> | null = null;
  let loopOscs: OscillatorNode[] = [];
  let narrationDuck = false;
  let capture: SampleCapture | null = null;
  const held = new Map<number, { voice: LiveVoice; releaseMs: number }>();
  const listeners = new Set<Listener>();

  const haltLoop = () => {
    if (loopTimer !== null) {
      clearInterval(loopTimer);
      loopTimer = null;
    }
    for (const osc of loopOscs) {
      try {
        osc.stop();
      } catch {
        // The voice already ended.
      }
    }
    loopOscs = [];
  };

  const emit = () => {
    for (const listener of listeners) listener();
  };

  const snapshot = (): EngineSnapshot => ({
    muted: settings.muted,
    siteMuted: settings.siteMuted,
    volume: settings.volume,
    ambient: settings.ambient,
    reducedMotion,
    unlocked: graph !== null,
    recording: capture !== null,
  });

  const persist = () => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(AUDIO_STORAGE_KEY, serializeAudioSettings(settings));
    } catch {
      // Private mode can reject storage. The session still keeps the choice.
    }
  };

  const stopAmbient = () => {
    if (!graph) return;
    for (const osc of graph.ambientOscs) {
      try {
        osc.stop();
      } catch {
        // Oscillator was already stopped.
      }
    }
    graph.ambientOscs = [];
  };

  const ensureAmbient = () => {
    if (!graph || graph.ambientOscs.length > 0) return;
    const voices: Array<[number, number]> = [[196, 0.22], [198.5, 0.16], [392, 0.07]];
    for (const [frequency, amount] of voices) {
      const osc = graph.context.createOscillator();
      const gain = graph.context.createGain();
      osc.type = 'sine';
      osc.frequency.value = frequency;
      gain.gain.value = amount;
      osc.connect(gain);
      gain.connect(graph.ambient);
      osc.start();
      graph.ambientOscs.push(osc);
    }
  };

  const applyGains = () => {
    if (!graph) return;
    const decorative = canPlayDecorative(settings, reducedMotion);
    graph.master.gain.value = decorative ? settings.volume : 0;
    graph.preview.gain.value = settings.siteMuted ? 0 : settings.volume;
    const ambientOn = settings.ambient && decorative;
    graph.ambient.gain.value = ambientBusGain(ambientOn, narrationDuck);
    if (ambientOn) ensureAmbient();
    else stopAmbient();
  };

  const bindMotion = () => {
    if (media || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    media = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotion = media.matches;
    const onChange = () => {
      reducedMotion = media?.matches ?? false;
      applyGains();
      emit();
    };
    media.addEventListener('change', onChange);
  };

  const buildGraph = (): Graph | null => {
    const context = createContext();
    if (!context) return null;
    const master = context.createGain();
    const preview = context.createGain();
    const ambient = context.createGain();
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -20;
    compressor.knee.value = 12;
    compressor.ratio.value = 3;
    compressor.attack.value = 0.003;
    compressor.release.value = 0.18;
    const analyser = context.createAnalyser();
    analyser.fftSize = 1024;
    ambient.connect(master);
    master.connect(compressor);
    preview.connect(compressor);
    compressor.connect(analyser);
    analyser.connect(context.destination);
    return { context, master, preview, ambient, analyser, ambientOscs: [] };
  };

  const engine: AudioEngine = {
    getSnapshot: snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    hydrate() {
      if (typeof window === 'undefined') return;
      try {
        settings = parseAudioSettings(window.localStorage.getItem(AUDIO_STORAGE_KEY));
      } catch {
        settings = defaultAudioSettings();
      }
      bindMotion();
      applyGains();
      emit();
    },
    unlock() {
      if (!graph) {
        graph = buildGraph();
        if (!graph) return;
      }
      if (graph.context.state === 'suspended') void graph.context.resume();
      applyGains();
      emit();
    },
    setMuted(muted) {
      settings = { ...settings, muted };
      if (!muted) engine.unlock();
      applyGains();
      persist();
      emit();
    },
    setSiteMuted(siteMuted) {
      settings = { ...settings, siteMuted };
      applyGains();
      persist();
      emit();
    },
    setVolume(volume) {
      settings = { ...settings, volume: clampVolume(volume) };
      applyGains();
      persist();
      emit();
    },
    setAmbient(enabled) {
      settings = { ...settings, ambient: enabled };
      if (enabled) engine.unlock();
      applyGains();
      persist();
      emit();
    },
    playCue(id) {
      if (!canPlayDecorative(settings, reducedMotion) || !graph) return;
      scheduleTones(graph, SOUND_PRESETS[id].tones, graph.master, graph.context.currentTime);
    },
    preview(id) {
      engine.unlock();
      if (!graph) return;
      scheduleTones(graph, SOUND_PRESETS[id].tones, graph.preview, graph.context.currentTime);
    },
    previewTone(tone) {
      engine.unlock();
      if (!graph) return;
      scheduleTones(graph, [tone], graph.preview, graph.context.currentTime);
    },
    playNotes(notes) {
      engine.unlock();
      if (!graph || notes.length === 0) return;
      const tones: ToneStep[] = notes.map((note) => ({
        type: 'sine',
        frequency: note.frequency,
        startMs: note.startMs,
        durationMs: note.durationMs,
        gain: note.gain,
        filterHz: 1800,
      }));
      scheduleTones(graph, tones, graph.preview, graph.context.currentTime);
    },
    previewPatch(patch) {
      engine.unlock();
      if (!graph) return;
      schedulePatch(graph, patch, graph.preview, graph.context.currentTime);
    },
    startLoop(notes, loopMs) {
      engine.unlock();
      haltLoop();
      if (!graph || notes.length === 0) return;
      const cycle = () => {
        if (!graph) return;
        for (const osc of loopOscs) {
          try {
            osc.stop();
          } catch {
            // The previous cycle already released this voice.
          }
        }
        loopOscs = scheduleScore(graph, notes, graph.preview, graph.context.currentTime + 0.04);
      };
      cycle();
      // ponytail: setInterval restarts the loop. Drift can stack a few milliseconds each cycle. A lookahead clock on AudioContext.currentTime is the upgrade when the loop must stay sample-tight.
      loopTimer = setInterval(cycle, Math.max(400, loopMs));
    },
    stopLoop() {
      haltLoop();
    },
    getAnalyser() {
      return graph?.analyser ?? null;
    },
    setNarrationDuck(ducked) {
      narrationDuck = ducked;
      applyGains();
      emit();
    },
    currentTime() {
      return graph?.context.currentTime ?? 0;
    },
    scheduleHit(hit, when) {
      engine.unlock();
      if (!graph) return;
      const at = typeof when === 'number' && Number.isFinite(when) ? when : graph.context.currentTime;
      scheduleStudioHit(graph.context, graph.preview, at, hit);
    },
    beginNote(frequency, patch) {
      engine.unlock();
      if (!graph || !Number.isFinite(frequency) || frequency <= 0) return;
      const voicePatch = patch ?? defaultSynthPatch();
      const previous = held.get(frequency);
      if (previous) releaseLiveVoice(graph.context, previous.voice, previous.releaseMs);
      held.set(frequency, {
        voice: startLiveVoice(graph.context, graph.preview, frequency, voicePatch),
        releaseMs: voicePatch.releaseMs,
      });
    },
    endNote(frequency) {
      if (!graph) return;
      const note = held.get(frequency);
      if (!note) return;
      held.delete(frequency);
      releaseLiveVoice(graph.context, note.voice, note.releaseMs);
    },
    playAtPan(frequency, pan, sweep = false) {
      engine.unlock();
      if (!graph || !Number.isFinite(frequency)) return;
      playPanned(graph.context, graph.preview, frequency, pan, sweep);
    },
    startRecording() {
      engine.unlock();
      if (!graph || capture) return;
      capture = startSampleCapture(graph.context, graph.analyser);
      emit();
    },
    stopRecording() {
      if (!capture || !graph) return null;
      const samples = capture.stop();
      capture = null;
      emit();
      return encodeWav(samples, graph.context.sampleRate);
    },
  };

  return engine;
}

let singleton: AudioEngine | null = null;

export function getAudioEngine(): AudioEngine {
  if (!singleton) singleton = createEngine();
  return singleton;
}
