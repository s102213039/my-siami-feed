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
    steps: Array.from({ length: DRUM_STEPS }, (_, index) => stepFrom(source[index], defaults.steps[index] ?? { kick: false, snare: false, hat: false })),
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

export const DRUM_STORAGE_KEY = 'siami-feed-drum';

export const DRUM_PRESETS = [
  { id: 'basic', label: '基本', code: '' },
  { id: 'backbeat', label: '反拍', code: '10015040604050406040' },
  { id: 'sparse', label: '留白', code: '08001000400040004000' },
] as const;

function stepsFromOctal(mask: string): DrumStep[] {
  return Array.from({ length: DRUM_STEPS }, (_, index) => {
    const value = Number.parseInt(mask[index] ?? '0', 8);
    const bits = Number.isFinite(value) ? value : 0;
    return {
      kick: (bits & 1) === 1,
      snare: (bits & 2) === 2,
      hat: (bits & 4) === 4,
    };
  });
}

export function encodeDrumShare(pattern: DrumPattern): string {
  const safe = clampDrumPattern(pattern);
  const bpm = String(safe.bpm).padStart(3, '0');
  const metro = safe.metronome ? '1' : '0';
  const mask = safe.steps.map((step) => String(
    (step.kick ? 1 : 0) + (step.snare ? 2 : 0) + (step.hat ? 4 : 0),
  )).join('');
  return `${bpm}${metro}${mask}`;
}

export function decodeDrumShare(raw: string): DrumPattern | null {
  const match = /^(\d{3})([01])([0-7]{16})$/.exec(raw.trim());
  if (!match) return null;
  return clampDrumPattern({
    bpm: Number(match[1]),
    metronome: match[2] === '1',
    steps: stepsFromOctal(match[3] ?? ''),
  });
}

export function drumPreset(id: string): DrumPattern | null {
  const found = DRUM_PRESETS.find((preset) => preset.id === id);
  if (!found) return null;
  if (found.id === 'basic') return defaultDrumPattern();
  return decodeDrumShare(found.code);
}

export function loadDrumPattern(raw: string | null): DrumPattern {
  if (!raw) return defaultDrumPattern();
  return decodeDrumShare(raw) ?? parseDrumPattern(raw) ?? defaultDrumPattern();
}

export function drumPatternFromSearch(search: string): DrumPattern | null {
  const query = search.startsWith('?') ? search.slice(1) : search;
  const beat = new URLSearchParams(query).get('beat');
  if (!beat) return null;
  return decodeDrumShare(beat);
}

export function drumShareSearch(pattern: DrumPattern): string {
  return `?beat=${encodeDrumShare(pattern)}`;
}
