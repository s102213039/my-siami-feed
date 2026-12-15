export function midiFrequency(note: number): number | null {
  if (!Number.isInteger(note) || note < 0 || note > 127) return null;
  return Math.round(440 * 2 ** ((note - 69) / 12) * 100) / 100;
}

export interface MidiNoteEvent {
  type: 'on' | 'off';
  note: number;
  frequency: number;
}

export function midiNoteEvent(data: ArrayLike<number>): MidiNoteEvent | null {
  if (data.length < 2) return null;
  const rawStatus = data[0];
  const note = data[1];
  if (rawStatus === undefined || note === undefined) return null;
  const status = rawStatus & 0xf0;
  const frequency = midiFrequency(note);
  if (frequency === null) return null;
  const velocity = data.length > 2 ? (data[2] ?? 0) : 0;
  if (status === 0x90 && velocity > 0) return { type: 'on', note, frequency };
  if (status === 0x80 || (status === 0x90 && velocity === 0)) return { type: 'off', note, frequency };
  return null;
}

export function midiInputSupported(host: { requestMIDIAccess?: unknown } | null | undefined): boolean {
  return typeof host?.requestMIDIAccess === 'function';
}
