export const SPEECH_RATE_MIN = 0.6;
export const SPEECH_RATE_MAX = 1.6;
export const SPEECH_RATES = [0.8, 1, 1.2, 1.4] as const;
export const SPEECH_TEXT_LIMIT = 500;

export interface VoiceLike {
  lang: string;
  name: string;
  voiceURI: string;
  localService?: boolean;
}

export function clampSpeechRate(rate: number): number {
  if (!Number.isFinite(rate)) return 1;
  const clamped = Math.min(SPEECH_RATE_MAX, Math.max(SPEECH_RATE_MIN, rate));
  return Math.round(clamped * 10) / 10;
}

export function chineseVoiceScore(voice: Pick<VoiceLike, 'lang' | 'name'>): number {
  const value = `${voice.lang} ${voice.name}`.toLowerCase();
  if (/zh[-_]tw|cmn-hant|zh-hant|taiwan/.test(value)) return 30;
  if (/zh[-_]hk|hong\s*kong|yue/.test(value)) return 20;
  if (/zh|cmn|chinese|mandarin/.test(value)) return 10;
  return 0;
}

export function rankChineseVoices(voices: readonly VoiceLike[]): VoiceLike[] {
  return voices
    .filter((voice) => chineseVoiceScore(voice) > 0)
    .slice()
    .sort((left, right) => {
      const score = chineseVoiceScore(right) - chineseVoiceScore(left);
      if (score !== 0) return score;
      if (Boolean(left.localService) !== Boolean(right.localService)) {
        return left.localService ? -1 : 1;
      }
      return left.name.localeCompare(right.name, 'zh-Hant');
    });
}

export function pickChineseVoice(
  voices: readonly VoiceLike[],
  preferredURI?: string | null
): VoiceLike | null {
  const ranked = rankChineseVoices(voices);
  if (preferredURI) {
    const preferred = ranked.find((voice) => voice.voiceURI === preferredURI);
    if (preferred) return preferred;
  }
  return ranked[0] ?? null;
}

export function articleSpeechText(title: string, summary: string): string {
  const titlePart = title.trim();
  const summaryPart = summary.trim();
  const text = [titlePart, summaryPart].filter(Boolean).join('。');
  if (text.length <= SPEECH_TEXT_LIMIT) return text;
  return `${text.slice(0, SPEECH_TEXT_LIMIT).trim()}。`;
}
