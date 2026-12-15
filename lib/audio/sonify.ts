export interface SonificationNote {
  frequency: number;
  startMs: number;
  durationMs: number;
  gain: number;
}

export interface SonifyOptions {
  minHz?: number;
  maxHz?: number;
  stepMs?: number;
  noteMs?: number;
}

/** A short fictional session used by the sound lab. Not a live quote. */
export const SAMPLE_PRICE_SERIES = [812, 814, 809, 816, 821, 818, 827, 824, 831, 828, 836];

export function parseSeries(text: string): number[] {
  const matches = text.match(/-?\d+(?:\.\d+)?/g);
  if (!matches) return [];
  return matches.map(Number).filter((value) => Number.isFinite(value));
}

export function sonifySeries(values: readonly number[], options: SonifyOptions = {}): SonificationNote[] {
  const finite = values.filter((value) => Number.isFinite(value));
  if (finite.length === 0) return [];

  const minHz = options.minHz ?? 220;
  const maxHz = options.maxHz ?? 880;
  const stepMs = options.stepMs ?? 170;
  const noteMs = options.noteMs ?? 150;
  const lo = Math.min(...finite);
  const hi = Math.max(...finite);
  const span = hi - lo;

  return finite.map((value, index) => {
    const ratio = span === 0 ? 0.5 : (value - lo) / span;
    const frequency = minHz * Math.pow(maxHz / minHz, ratio);
    return {
      frequency: Math.round(frequency * 100) / 100,
      startMs: index * stepMs,
      durationMs: noteMs,
      gain: 0.045 + ratio * 0.03,
    };
  });
}
