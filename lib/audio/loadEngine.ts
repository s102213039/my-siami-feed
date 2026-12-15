import type { AudioEngine } from './engine';

let engine: AudioEngine | null = null;
let loading: Promise<AudioEngine> | null = null;

/** Loads the Web Audio graph on demand so the homepage does not ship it up front. */
export function loadAudioEngine(): Promise<AudioEngine> {
  if (engine) return Promise.resolve(engine);
  if (!loading) {
    loading = import('./engine').then(({ getAudioEngine }) => {
      engine = getAudioEngine();
      engine.hydrate();
      return engine;
    });
  }
  return loading;
}
