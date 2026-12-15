export const SOUND_IDS = [
  'click',
  'tab',
  'article',
  'x-post',
  'market-up',
  'market-down',
  'success',
  'error',
  'ambient',
] as const;

export type SoundId = (typeof SOUND_IDS)[number];

export interface ToneStep {
  type: 'sine' | 'triangle';
  frequency: number;
  endFrequency?: number;
  startMs: number;
  durationMs: number;
  gain: number;
  filterHz?: number;
}

export interface SoundPreset {
  id: SoundId;
  label: string;
  description: string;
  tones: ToneStep[];
}

export const SOUND_PRESETS: Record<SoundId, SoundPreset> = {
  click: {
    id: 'click',
    label: '點擊',
    description: '短促的輕點',
    tones: [{ type: 'sine', frequency: 740, startMs: 0, durationMs: 46, gain: 0.07, filterHz: 1800 }],
  },
  tab: {
    id: 'tab',
    label: '切換分頁',
    description: '兩個柔和音程',
    tones: [
      { type: 'sine', frequency: 494, startMs: 0, durationMs: 70, gain: 0.05, filterHz: 1600 },
      { type: 'sine', frequency: 622, startMs: 78, durationMs: 90, gain: 0.05, filterHz: 1600 },
    ],
  },
  article: {
    id: 'article',
    label: '新文章',
    description: '新新聞進來時的輕鈴',
    tones: [
      { type: 'sine', frequency: 880, startMs: 0, durationMs: 280, gain: 0.05, filterHz: 2000 },
      { type: 'triangle', frequency: 1320, startMs: 0, durationMs: 180, gain: 0.018, filterHz: 2200 },
    ],
  },
  'x-post': {
    id: 'x-post',
    label: '即時 X 新貼文',
    description: '較亮、仍然很短的提示',
    tones: [
      { type: 'sine', frequency: 988, startMs: 0, durationMs: 70, gain: 0.045, filterHz: 2400 },
      { type: 'sine', frequency: 1318, startMs: 64, durationMs: 90, gain: 0.04, filterHz: 2400 },
    ],
  },
  'market-up': {
    id: 'market-up',
    label: '金融大漲',
    description: '上行的小三度',
    tones: [
      { type: 'sine', frequency: 392, endFrequency: 523, startMs: 0, durationMs: 160, gain: 0.05, filterHz: 1800 },
      { type: 'sine', frequency: 523, endFrequency: 659, startMs: 150, durationMs: 200, gain: 0.05, filterHz: 1800 },
    ],
  },
  'market-down': {
    id: 'market-down',
    label: '金融大跌',
    description: '下行的小三度',
    tones: [
      { type: 'sine', frequency: 659, endFrequency: 523, startMs: 0, durationMs: 170, gain: 0.05, filterHz: 1400 },
      { type: 'triangle', frequency: 523, endFrequency: 392, startMs: 160, durationMs: 220, gain: 0.04, filterHz: 1200 },
    ],
  },
  success: {
    id: 'success',
    label: '成功',
    description: '安靜的雙音',
    tones: [
      { type: 'sine', frequency: 523, startMs: 0, durationMs: 220, gain: 0.045, filterHz: 1800 },
      { type: 'sine', frequency: 784, startMs: 0, durationMs: 220, gain: 0.03, filterHz: 2000 },
    ],
  },
  error: {
    id: 'error',
    label: '錯誤',
    description: '兩下低音，不刺耳',
    tones: [
      { type: 'triangle', frequency: 196, startMs: 0, durationMs: 90, gain: 0.05, filterHz: 700 },
      { type: 'triangle', frequency: 164, startMs: 120, durationMs: 120, gain: 0.05, filterHz: 700 },
    ],
  },
  ambient: {
    id: 'ambient',
    label: '輕柔環境音',
    description: '試聽一段低音墊。持續環境音由開關另控',
    tones: [
      { type: 'sine', frequency: 196, startMs: 0, durationMs: 1800, gain: 0.03, filterHz: 800 },
      { type: 'sine', frequency: 198.5, startMs: 0, durationMs: 1800, gain: 0.02, filterHz: 800 },
      { type: 'sine', frequency: 392, startMs: 0, durationMs: 1800, gain: 0.012, filterHz: 900 },
    ],
  },
};

export const SOUND_PRESET_LIST: SoundPreset[] = SOUND_IDS.map((id) => SOUND_PRESETS[id]);
