import { XMLParser } from 'fast-xml-parser';

export type FeedSource = {
  name: string;
  url: string;
  baseUrl?: string;
  limit?: number;
  isHermesLegacy?: boolean;
};

export type FeedItem = {
  sourceName: string;
  title: string;
  sourceUrl: string;
  rawContent: string;
  publishedAt?: string;
  score: number;
  isHermesLegacy?: boolean;
};

export type PreparedPost = {
  title: string;
  summary: string;
  content: string;
  detail: string;
  source_url: string;
};

export type GeminiDigestItem = {
  title: string;
  summary: string;
  content: string;
  source_url: string;
};

const KEYWORD_WEIGHTS: Array<[RegExp, number]> = [
  [/股票|股市|股價|台股|臺股|加權指數|大盤|finance/i, 5],
  [/台積電|臺積電|TSMC|半導體|晶片|先進製程/i, 5],
  [/國際股市|美股|那斯達克|道瓊|標普|費半|日股|港股/i, 4],
  [/總經|通膨|CPI|PCE|非農|央行|Fed|聯準會|利率|降息|升息/i, 4],
  [/匯率|新台幣|美元|日圓|外資/i, 3],
  [/供應鏈|AI|伺服器|輝達|NVIDIA|蘋果|Apple/i, 3],
  [/航運|長榮|陽明|萬海|運價/i, 3],
  [/ETF|0050|高股息|債券/i, 3],
  [/上市|證交所|櫃買|重大訊息/i, 2],
];

const parser = new XMLParser({
  ignoreAttributes: false,
  parseTagValue: false,
  trimValues: true,
});

function asArray<T>(value: T | T[] | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

export function normalizeWhitespace(value: string) {
  return value.replace(/\s+/g, ' ').trim();
}

export function stripHtml(value: string) {
  return normalizeWhitespace(
    value
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/g, ' ')
      .replace(/&#xD;/g, ' ')
  );
}

function getString(value: unknown) {
  return typeof value === 'string' ? value : '';
}

export function toAbsoluteUrl(link: string, baseUrl?: string) {
  if (!link) return '';

  try {
    return new URL(link, baseUrl).toString();
  } catch {
    return link;
  }
}

export function scoreItem(title: string, content: string) {
  const searchable = `${title} ${content}`;
  return KEYWORD_WEIGHTS.reduce((score, [pattern, weight]) => {
    return pattern.test(searchable) ? score + weight : score;
  }, 0);
}

export function parseFeed(xml: string, source: FeedSource): FeedItem[] {
  const parsed = parser.parse(xml) as {
    rss?: {
      channel?: {
        item?: unknown | unknown[];
      };
    };
  };

  return asArray(parsed.rss?.channel?.item)
    .map((item) => item as Record<string, unknown>)
    .map((item) => {
      const title = stripHtml(getString(item.title));
      const rawContent = stripHtml(
        getString(item['content:encoded']) || getString(item.description)
      );
      const sourceUrl = toAbsoluteUrl(
        getString(item.link) || getString(item.guid),
        source.baseUrl
      );
      const publishedAt = getString(item.pubDate) || getString(item['dc:date']);

      return {
        sourceName: source.name,
        title,
        sourceUrl,
        rawContent,
        publishedAt,
        score: scoreItem(title, rawContent),
        isHermesLegacy: source.isHermesLegacy,
      };
    })
    .filter((item) =>
      item.title && item.sourceUrl && (item.isHermesLegacy || item.score > 0)
    );
}

export function buildFallbackPost(item: FeedItem): PreparedPost {
  const base = normalizeWhitespace(item.rawContent || item.title);
  const summary = base.slice(0, 160) || item.title;
  const detailLines = [
    base.slice(0, 360),
    '（完整內容請點擊來源閱讀）',
  ].filter(Boolean);
  const detail = detailLines.join(' ');

  return {
    title: item.title.slice(0, 120),
    summary,
    content: detail,
    detail,
    source_url: item.sourceUrl,
  };
}

export function parseGeminiDigest(text: string): GeminiDigestItem[] {
  const trimmed = text.trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  const start = trimmed.indexOf('[');
  const end = trimmed.lastIndexOf(']');

  if (start < 0 || end < start) {
    throw new Error('Gemini digest did not contain a JSON array');
  }

  const parsed = JSON.parse(trimmed.slice(start, end + 1)) as unknown;

  if (!Array.isArray(parsed)) {
    throw new Error('Gemini digest JSON was not an array');
  }

  return parsed.flatMap((item) => {
    if (!item || typeof item !== 'object') return [];

    const row = item as Record<string, unknown>;

    if (
      typeof row.title !== 'string'
      || typeof row.summary !== 'string'
      || typeof row.content !== 'string'
      || typeof row.source_url !== 'string'
    ) {
      return [];
    }

    if (!row.title || !row.summary || !row.content || !row.source_url) return [];

    return [{
      title: row.title,
      summary: row.summary,
      content: row.content,
      source_url: row.source_url,
    }];
  });
}

export function prepareGeminiPosts(items: GeminiDigestItem[], limit: number): PreparedPost[] {
  return items.slice(0, limit).map((item) => {
    const base = normalizeWhitespace(item.content);
    const detailLines = [
      base.slice(0, 360),
      '（完整內容請點擊來源閱讀）',
    ].filter(Boolean);
    const detail = detailLines.join(' ');

    return {
      title: item.title.slice(0, 120),
      summary: item.summary,
      content: detail,
      detail,
      source_url: item.source_url,
    };
  });
}
