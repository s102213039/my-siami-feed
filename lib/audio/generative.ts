import { scoreNewsMood, type MarketMood, type NewsSnippet } from './mood.ts';
// Node's test runner loads this file directly, so the sibling import keeps its .ts extension.

export type RhythmDensity = 'pad' | 'pulse' | 'arp';

export interface ScoreNote {
  frequency: number;
  startMs: number;
  durationMs: number;
  gain: number;
}

export interface MusicPlan {
  mood: MarketMood;
  bpm: number;
  density: RhythmDensity;
  chordNames: string[];
  notes: ScoreNote[];
  loopMs: number;
}

const PROGRESSIONS: Record<MarketMood['mood'], { names: string[]; chords: number[][] }> = {
  bright: {
    names: ['C', 'G', 'Am', 'F'],
    chords: [[60, 64, 67], [67, 71, 74], [69, 72, 76], [65, 69, 72]],
  },
  calm: {
    names: ['C', 'Am', 'F', 'G'],
    chords: [[60, 64, 67], [69, 72, 76], [65, 69, 72], [67, 71, 74]],
  },
  heavy: {
    names: ['Am', 'F', 'Dm', 'E'],
    chords: [[57, 60, 64], [65, 69, 72], [62, 65, 69], [64, 68, 71]],
  },
};

export function tempoForCount(count: number): number {
  if (count <= 0) return 72;
  if (count <= 3) return 84;
  if (count <= 8) return 100;
  return 116;
}

export function densityForCount(count: number): RhythmDensity {
  if (count <= 2) return 'pad';
  if (count <= 6) return 'pulse';
  return 'arp';
}

function midiToHz(midi: number): number {
  return Math.round(440 * 2 ** ((midi - 69) / 12) * 100) / 100;
}

export function planMusic(items: readonly NewsSnippet[]): MusicPlan {
  const mood = scoreNewsMood(items);
  const count = mood.financeCount > 0 ? mood.financeCount : mood.articleCount;
  const bpm = tempoForCount(count);
  const density = densityForCount(count);
  const progression = PROGRESSIONS[mood.mood];
  const beatMs = 60000 / bpm;
  const notes: ScoreNote[] = [];

  progression.chords.forEach((chord, bar) => {
    const barStart = bar * 4 * beatMs;
    for (const midi of chord) {
      notes.push({
        frequency: midiToHz(midi),
        startMs: Math.round(barStart),
        durationMs: Math.round(beatMs * 4 * 0.92),
        gain: density === 'pad' ? 0.034 : 0.02,
      });
    }

    if (density === 'pulse') {
      const root = chord[0];
      if (root !== undefined) {
        for (const beat of [0, 2]) {
          notes.push({
            frequency: midiToHz(root),
            startMs: Math.round(barStart + beat * beatMs),
            durationMs: Math.round(beatMs * 0.4),
            gain: 0.04,
          });
        }
      }
    }

    if (density === 'arp') {
      for (let step = 0; step < 8; step += 1) {
        const note = chord[step % chord.length];
        if (note === undefined) continue;
        notes.push({
          frequency: midiToHz(note),
          startMs: Math.round(barStart + step * beatMs * 0.5),
          durationMs: Math.round(beatMs * 0.35),
          gain: 0.028,
        });
      }
    }
  });

  return {
    mood,
    bpm,
    density,
    chordNames: progression.names,
    notes,
    loopMs: Math.round(beatMs * 16),
  };
}
