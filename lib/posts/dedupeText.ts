const PLACEHOLDER_PATTERN = /[（(]\s*完整內容請點擊來源閱讀\s*[)）]/g;

const SOURCE_DOMAIN_MAP: Record<string, string> = {
  'cnyes.com': '鉅亨網',
  'news.cnyes.com': '鉅亨網',
  'money.udn.com': '經濟日報',
  'udn.com': '聯合新聞網',
  'ctee.com.tw': '工商時報',
  'tw.stock.yahoo.com': 'Yahoo 股市',
  'tw.news.yahoo.com': 'Yahoo 新聞',
  'cna.com.tw': '中央社',
  'technews.tw': '科技新報',
  'finance.technews.tw': '財經新報',
  'ithome.com.tw': 'iThome',
  'bnext.com.tw': '數位時代',
  'businessweekly.com.tw': '商周',
  'cw.com.tw': '天下雜誌',
  'wealth.com.tw': '財訊',
  'ec.ltn.com.tw': '自由財經',
  'news.ltn.com.tw': '自由時報',
  'ettoday.net': 'ETtoday',
  'finance.ettoday.net': 'ETtoday 財經',
  'reuters.com': 'Reuters',
  'bloomberg.com': 'Bloomberg',
  'wsj.com': 'WSJ',
  'x.com': 'X',
  'twitter.com': 'X',
};

export function stripPlaceholder(value?: string): string {
  if (!value) return '';
  return value.replace(PLACEHOLDER_PATTERN, '').replace(/\s+/g, ' ').trim();
}

export function stripSourceSuffix(value: string): string {
  const trimmed = value.trim();
  const match = trimmed.match(/^(.+?)\s*(?:[-–—|｜])\s*([^\s-–—|｜]{2,24})$/);
  if (match && match[1] && match[1].trim().length >= 8) {
    return match[1].trim();
  }
  return trimmed;
}

export function normalizeForComparison(value?: string): string {
  const cleaned = stripSourceSuffix(stripPlaceholder(value));
  return cleaned
    .toLowerCase()
    .replace(/[\p{P}\p{S}\s]+/gu, '');
}

function buildBigrams(value: string): Map<string, number> {
  const map = new Map<string, number>();
  for (let i = 0; i < value.length - 1; i += 1) {
    const gram = value.slice(i, i + 2);
    map.set(gram, (map.get(gram) ?? 0) + 1);
  }
  return map;
}

function bigramOverlapRatio(candidate: string, reference: string): number {
  if (candidate.length < 2 || reference.length < 2) return 0;
  const candGrams = buildBigrams(candidate);
  const refGrams = buildBigrams(reference);
  let shared = 0;
  let totalCand = 0;
  for (const [gram, count] of candGrams) {
    totalCand += count;
    shared += Math.min(count, refGrams.get(gram) ?? 0);
  }
  return totalCand > 0 ? shared / totalCand : 0;
}

export function isDuplicateText(
  candidate: string | undefined,
  references: Array<string | undefined>,
): boolean {
  const normCand = normalizeForComparison(candidate);
  if (!normCand) return true;

  for (const ref of references) {
    const normRef = normalizeForComparison(ref);
    if (!normRef) continue;

    if (normCand === normRef) return true;
    if (normRef.includes(normCand)) return true;

    if (normCand.includes(normRef)) {
      const extraChars = normCand.length - normRef.length;
      if (extraChars <= 10 || normRef.length / normCand.length >= 0.78) {
        return true;
      }
    }

    if (normCand.length >= 6 && normRef.length >= 6) {
      if (bigramOverlapRatio(normCand, normRef) >= 0.78) {
        return true;
      }
    }
  }

  return false;
}

export function extractSourceLabel(sourceUrl?: string): string | null {
  if (!sourceUrl) return null;
  try {
    const host = new URL(sourceUrl).hostname.toLowerCase().replace(/^www\./, '');
    if (SOURCE_DOMAIN_MAP[host]) return SOURCE_DOMAIN_MAP[host];
    const parts = host.split('.');
    if (parts.length >= 3) {
      const parent = parts.slice(-2).join('.');
      if (SOURCE_DOMAIN_MAP[parent]) return SOURCE_DOMAIN_MAP[parent];
      const twParent = parts.slice(-3).join('.');
      if (SOURCE_DOMAIN_MAP[twParent]) return SOURCE_DOMAIN_MAP[twParent];
    }
    return host;
  } catch {
    return null;
  }
}

export interface ResolvedCardBodies {
  summary: string;
  detail: string;
  insight: string;
}

export function resolveCardBodies(input: {
  title: string;
  summary?: string;
  detail?: string;
  content?: string;
  renderMarkdown?: boolean;
}): ResolvedCardBodies {
  const cleanSummaryRaw = stripPlaceholder(input.summary);
  const cleanDetailRaw = stripPlaceholder(input.detail);
  const cleanContentRaw = stripPlaceholder(input.content);

  const summary = isDuplicateText(cleanSummaryRaw, [input.title])
    ? ''
    : cleanSummaryRaw;

  if (input.renderMarkdown) {
    return {
      summary,
      detail: '',
      insight: cleanContentRaw,
    };
  }

  const detail = isDuplicateText(cleanDetailRaw, [input.title, summary])
    ? ''
    : cleanDetailRaw;

  const insight = isDuplicateText(cleanContentRaw, [input.title, summary, detail])
    ? ''
    : cleanContentRaw;

  return {
    summary,
    detail,
    insight,
  };
}
