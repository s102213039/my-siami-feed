'use client';

import { clampSpeechRate } from '@/lib/audio/speech';

export const SPEECH_RATE_STORAGE_KEY = 'siami-speech-rate';
export const SPEECH_VOICE_STORAGE_KEY = 'siami-speech-voice';
export const SPEECH_PREFS_EVENT = 'siami-speech-prefs-change';

export interface SpeechPrefs {
  rate: number;
  voiceURI: string;
}

const DEFAULT_PREFS: SpeechPrefs = {
  rate: 1,
  voiceURI: '',
};

let cachedSnapshot: SpeechPrefs = DEFAULT_PREFS;

export function readSpeechPrefs(): SpeechPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const rawRate = window.localStorage.getItem(SPEECH_RATE_STORAGE_KEY);
    const rate = rawRate ? clampSpeechRate(Number(rawRate)) : 1;
    const voiceURI = window.localStorage.getItem(SPEECH_VOICE_STORAGE_KEY) ?? '';
    if (cachedSnapshot.rate === rate && cachedSnapshot.voiceURI === voiceURI) {
      return cachedSnapshot;
    }
    cachedSnapshot = { rate, voiceURI };
    return cachedSnapshot;
  } catch {
    return DEFAULT_PREFS;
  }
}

export function serverSpeechPrefs(): SpeechPrefs {
  return DEFAULT_PREFS;
}

export function subscribeSpeechPrefs(onChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener(SPEECH_PREFS_EVENT, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(SPEECH_PREFS_EVENT, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function writeSpeechRate(rate: number): void {
  if (typeof window === 'undefined') return;
  try {
    const clamped = clampSpeechRate(rate);
    window.localStorage.setItem(SPEECH_RATE_STORAGE_KEY, String(clamped));
    window.dispatchEvent(new Event(SPEECH_PREFS_EVENT));
  } catch {
    /* ignore blocked storage */
  }
}

export function writeSpeechVoice(voiceURI: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SPEECH_VOICE_STORAGE_KEY, voiceURI);
    window.dispatchEvent(new Event(SPEECH_PREFS_EVENT));
  } catch {
    /* ignore blocked storage */
  }
}
