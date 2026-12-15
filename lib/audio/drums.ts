export const DRUM_STEPS = 16;

export interface DrumStep {
  kick: boolean;
  snare: boolean;
  hat: boolean;
}

export interface DrumPattern {
  version: 1;
  bpm: number;
  metronome: boolean;
  steps: DrumStep[];
}

export type MetronomeClick = 'downbeat' | 'beat';
export type DrumHit = 'kick' | 'snare' | 'hat' | MetronomeClick;

export function clampBpm(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 96;
  return Math.round(Math.min(200, Math.max(40, value)));
}

export function defaultDrumPattern(): DrumPattern {
  return {
    version: 1,
    bpm: 96,
    metronome: true,
    steps: Array.from({ length: DRUM_STEPS }, (_, index) => ({
      kick: index % 4 === 0,
      snare: index % 8 === 4,
      hat: index % 2 === 0,
    })),
  };
}

function stepFrom(value: unknown, fallback: DrumStep): DrumStep {
  if (!value || typeof value !== 'object') return fallback;
  const record = value as Partial<DrumStep>;
  return {
    kick: record.kick === true,
    snare: record.snare === true,
    hat: record.hat === true,
  };
}

export function clampDrumPattern(input: unknown): DrumPattern {
  const defaults = defaultDrumPattern();
  const raw = input && typeof input === 'object' ? input as Partial<DrumPattern> : {};
  const source = Array.isArray(raw.steps) ? raw.steps : [];
  return {
    version: 1,
    bpm: clampBpm(raw.bpm),
    metronome: typeof raw.metronome === 'boolean' ? raw.metronome : defaults.metronome,
    steps: Array.from({ length: DRUM_STEPS }, (_, index) => stepFrom(source[index], defaults.steps[index])),
  };
}

export function serializeDrumPattern(pattern: DrumPattern): string {
  return JSON.stringify(clampDrumPattern(pattern), null, 2);
}

export function parseDrumPattern(raw: string): DrumPattern | null {
  try {
    const data = JSON.parse(raw) as unknown;
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    return clampDrumPattern(data);
  } catch {
    return null;
  }
}

/** One 16th-note, in seconds. */
export function stepSeconds(bpm: number): number {
  return 60 / clampBpm(bpm) / 4;
}

export function metronomeClick(step: number): MetronomeClick | null {
  const index = ((step % DRUM_STEPS) + DRUM_STEPS) % DRUM_STEPS;
  if (index === 0) return 'downbeat';
  if (index % 4 === 0) return 'beat';
  return null;
}

export function hitsForStep(pattern: DrumPattern, step: number): DrumHit[] {
  const index = ((step % DRUM_STEPS) + DRUM_STEPS) % DRUM_STEPS;
  const cell = pattern.steps[index];
  if (!cell) return [];
  const hits: DrumHit[] = [];
  if (cell.kick) hits.push('kick');
  if (cell.snare) hits.push('snare');
  if (cell.hat) hits.push('hat');
  if (pattern.metronome) {
    const click = metronomeClick(index);
    if (click) hits.push(click);
  }
  return hits;
}
