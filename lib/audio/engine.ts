import { SOUND_PRESETS, type SoundId, type ToneStep } from './presets';
import {
  canPlayDecorative,
  clampVolume,
  defaultAudioSettings,
  parseAudioSettings,
  serializeAudioSettings,
  AUDIO_STORAGE_KEY,
} from './settings';
import type { SonificationNote } from './sonify';

export interface EngineSnapshot {
  muted: boolean;
  volume: number;
  ambient: boolean;
  reducedMotion: boolean;
  unlocked: boolean;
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
  setVolume(volume: number): void;
  setAmbient(enabled: boolean): void;
  playCue(id: SoundId): void;
  preview(id: SoundId): void;
  previewTone(tone: ToneStep): void;
  playNotes(notes: readonly SonificationNote[]): void;
  getAnalyser(): AnalyserNode | null;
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

function createEngine(): AudioEngine {
  let settings = defaultAudioSettings();
  let reducedMotion = false;
  let graph: Graph | null = null;
  let media: MediaQueryList | null = null;
  const listeners = new Set<Listener>();

  const emit = () => {
    for (const listener of listeners) listener();
  };

  const snapshot = (): EngineSnapshot => ({
    muted: settings.muted,
    volume: settings.volume,
    ambient: settings.ambient,
    reducedMotion,
    unlocked: graph !== null,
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
    graph.preview.gain.value = settings.volume;
    const ambientOn = settings.ambient && decorative;
    graph.ambient.gain.value = ambientOn ? 0.02 : 0;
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
    getAnalyser() {
      return graph?.analyser ?? null;
    },
  };

  return engine;
}

let singleton: AudioEngine | null = null;

export function getAudioEngine(): AudioEngine {
  if (!singleton) singleton = createEngine();
  return singleton;
}
