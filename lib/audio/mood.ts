export interface NewsSnippet {
  title: string;
  summary?: string;
  categoryName?: string;
}

export type MoodName = 'bright' | 'calm' | 'heavy';

export interface MarketMood {
  articleCount: number;
  financeCount: number;
  score: number;
  mood: MoodName;
  label: string;
}

const POSITIVE = ['上漲', '大漲', '成長', '獲利', '創新高', '看好', '復甦', '利多', '亮眼', '強勁', '買超', '突破', '增溫'];
const NEGATIVE = ['下跌', '大跌', '虧損', '衰退', '創新低', '看壞', '利空', '賣超', '崩跌', '崩盤', '裁員', '違約', '下滑', '重挫', '疲弱'];
const FINANCE = ['股', '匯', '金融', '央行', '台積', '利率', '財報', '基金', '債券', '油價', '指數', '營收', '財經', '升息', '降息', '外資'];

export function isFinanceNews(item: NewsSnippet): boolean {
  const text = `${item.title} ${item.summary ?? ''} ${item.categoryName ?? ''}`;
  return FINANCE.some((word) => text.includes(word));
}

function countWords(text: string, words: readonly string[]): number {
  return words.reduce((total, word) => total + (text.includes(word) ? 1 : 0), 0);
}

export function scoreNewsMood(items: readonly NewsSnippet[]): MarketMood {
  const finance = items.filter(isFinanceNews);
  const source = finance.length > 0 ? finance : items;
  let positive = 0;
  let negative = 0;

  for (const item of source) {
    const text = `${item.title} ${item.summary ?? ''}`;
    positive += countWords(text, POSITIVE);
    negative += countWords(text, NEGATIVE);
  }

  const hits = positive + negative;
  const raw = hits === 0 ? 0 : (positive - negative) / hits;
  const score = Math.round(Math.max(-1, Math.min(1, raw)) * 100) / 100;
  let mood: MoodName = 'calm';
  let label = '中性';
  if (score >= 0.2) {
    mood = 'bright';
    label = '偏多';
  } else if (score <= -0.2) {
    mood = 'heavy';
    label = '偏空';
  }

  return {
    articleCount: items.length,
    financeCount: finance.length,
    score,
    mood,
    label,
  };
}
