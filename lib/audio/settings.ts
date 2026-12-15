export const AUDIO_STORAGE_KEY = 'siami-feed-audio';

export interface AudioSettings {
  muted: boolean;
  siteMuted: boolean;
  volume: number;
  ambient: boolean;
}

export function defaultAudioSettings(): AudioSettings {
  return { muted: true, siteMuted: false, volume: 0.4, ambient: false };
}

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return defaultAudioSettings().volume;
  return Math.min(1, Math.max(0, value));
}

export function parseAudioSettings(raw: string | null): AudioSettings {
  const defaults = defaultAudioSettings();
  if (!raw) return defaults;

  try {
    const data = JSON.parse(raw) as {
      muted?: unknown;
      siteMuted?: unknown;
      volume?: unknown;
      ambient?: unknown;
    };

    if (!data || typeof data !== 'object') return defaults;

    return {
      muted: typeof data.muted === 'boolean' ? data.muted : defaults.muted,
      siteMuted: data.siteMuted === true,
      volume: clampVolume(typeof data.volume === 'number' ? data.volume : defaults.volume),
      ambient: data.ambient === true,
    };
  } catch {
    return defaults;
  }
}

export function serializeAudioSettings(settings: AudioSettings): string {
  return JSON.stringify({
    muted: settings.muted === true,
    siteMuted: settings.siteMuted === true,
    volume: clampVolume(settings.volume),
    ambient: settings.ambient === true,
  });
}

/** Automatic chimes and the ambient bed stay off while muted or reduced motion is on. */
export function canPlayDecorative(settings: AudioSettings, reducedMotion: boolean): boolean {
  return settings.muted === false && settings.siteMuted !== true && reducedMotion === false;
}
