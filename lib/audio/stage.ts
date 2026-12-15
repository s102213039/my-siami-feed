export interface PanPoint {
  x: number;
  y: number;
  z: number;
}

export function panPosition(value: number): PanPoint {
  const x = Number.isFinite(value) ? Math.min(1, Math.max(-1, value)) : 0;
  return { x, y: 0, z: 0.4 };
}

export interface KeyboardNote {
  key: string;
  name: string;
  hz: number;
}

export const KEYBOARD_NOTES: readonly KeyboardNote[] = [
  { key: 'a', name: 'C4', hz: 261.63 },
  { key: 'w', name: 'C#4', hz: 277.18 },
  { key: 's', name: 'D4', hz: 293.66 },
  { key: 'e', name: 'D#4', hz: 311.13 },
  { key: 'd', name: 'E4', hz: 329.63 },
  { key: 'f', name: 'F4', hz: 349.23 },
  { key: 't', name: 'F#4', hz: 369.99 },
  { key: 'g', name: 'G4', hz: 392 },
  { key: 'y', name: 'G#4', hz: 415.3 },
  { key: 'h', name: 'A4', hz: 440 },
  { key: 'u', name: 'A#4', hz: 466.16 },
  { key: 'j', name: 'B4', hz: 493.88 },
  { key: 'k', name: 'C5', hz: 523.25 },
];

export function keyboardNoteFor(key: string): KeyboardNote | null {
  const found = KEYBOARD_NOTES.find((note) => note.key === key.toLowerCase());
  return found ?? null;
}
