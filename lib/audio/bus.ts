import type { SoundId } from './presets';
import type { IncomingPostLike } from './cues';

export type AudioBusEvent =
  | { type: 'cue'; id: SoundId }
  | { type: 'post'; post: IncomingPostLike };

type Listener = (event: AudioBusEvent) => void;

const listeners = new Set<Listener>();

export function subscribeAudioBus(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function publishAudioBus(event: AudioBusEvent): void {
  for (const listener of listeners) listener(event);
}
