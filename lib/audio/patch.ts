export const WAVEFORMS = ['sine', 'triangle', 'sawtooth', 'square'] as const;
export const FILTER_TYPES = ['lowpass', 'highpass', 'bandpass'] as const;

export type WaveformName = (typeof WAVEFORMS)[number];
export type FilterName = (typeof FILTER_TYPES)[number];

export interface SynthPatch {
  version: 1;
  waveform: WaveformName;
  attackMs: number;
  decayMs: number;
  sustain: number;
  releaseMs: number;
  filterType: FilterName;
  filterHz: number;
  filterQ: number;
  gain: number;
  noteHz: number;
}

function clamp(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

function pick<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && allowed.includes(value as T) ? value as T : fallback;
}

export function defaultSynthPatch(): SynthPatch {
  return {
    version: 1,
    waveform: 'sine',
    attackMs: 24,
    decayMs: 140,
    sustain: 0.4,
    releaseMs: 200,
    filterType: 'lowpass',
    filterHz: 1600,
    filterQ: 0.7,
    gain: 0.06,
    noteHz: 440,
  };
}

export function clampPatch(input: Partial<SynthPatch> | null | undefined): SynthPatch {
  const defaults = defaultSynthPatch();
  return {
    version: 1,
    waveform: pick(input?.waveform, WAVEFORMS, defaults.waveform),
    attackMs: Math.round(clamp(input?.attackMs, 5, 800, defaults.attackMs)),
    decayMs: Math.round(clamp(input?.decayMs, 5, 900, defaults.decayMs)),
    sustain: Math.round(clamp(input?.sustain, 0, 1, defaults.sustain) * 100) / 100,
    releaseMs: Math.round(clamp(input?.releaseMs, 20, 1200, defaults.releaseMs)),
    filterType: pick(input?.filterType, FILTER_TYPES, defaults.filterType),
    filterHz: Math.round(clamp(input?.filterHz, 80, 8000, defaults.filterHz)),
    filterQ: Math.round(clamp(input?.filterQ, 0.2, 12, defaults.filterQ) * 100) / 100,
    gain: Math.round(clamp(input?.gain, 0.01, 0.08, defaults.gain) * 1000) / 1000,
    noteHz: Math.round(clamp(input?.noteHz, 80, 1600, defaults.noteHz)),
  };
}

export function serializePatch(patch: SynthPatch): string {
  return JSON.stringify(clampPatch(patch), null, 2);
}

export function parsePatch(raw: string): SynthPatch | null {
  try {
    const data = JSON.parse(raw) as unknown;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    return clampPatch(data as Partial<SynthPatch>);
  } catch {
    return null;
  }
}
