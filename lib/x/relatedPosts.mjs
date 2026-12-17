import { extractTerms } from './topics.mjs';

const BROAD_TERMS = new Set([
  // Generic English / tech / finance buzzwords
  'ai', 'llm', 'gpt', 'api', 'app', 'apps', 'tech', 'news', 'market', 'markets',
  'stock', 'stocks', 'share', 'shares', 'finance', 'financial', 'crypto',
  'model', 'models', 'agent', 'agents', 'data', 'cloud', 'code', 'open',
  'china', 'usa', 'japan', 'taiwan', 'global', 'world', 'today', 'update',
  'report', 'video', 'new', 'top', 'best', 'etf', 'usd', 'twd', 'fed', 'ceo',
  'ipo', 'gdp', 'cpi', 'pce', 'chip', 'chips',
  // Generic Chinese finance / news high-frequency words
  '股市', '台股', '臺股', '美股', '日股', '港股', '陸股', '大盤', '市場', '指數',
  '股價', '個股', '類股', '權值', '權值股', '外資', '投信', '自營商', '法人',
  '投資', '投資人', '財經', '經濟', '金融', '產業', '科技', '企業', '公司',
  '營收', '財報', '獲利', '毛利', '新聞', '最新', '今日', '今天', '本週', '今年',
  '明年', '去年', '全球', '台灣', '臺灣', '美國', '中國', '日本', '歐洲', '政府',
  '政策', '趨勢', '分析', '報告', '消息', '焦點', '熱議', '模型', '應用', '工具',
  '系統', '平台', '服務', '產品', '技術', '晶片', '半導體', '伺服器', '供應鏈',
  '利率', '通膨', '匯率', '美元', '台幣', '新台幣', '盤中', '收盤', '開盤', '早盤',
  '尾盤', '漲停', '跌停', '上漲', '下跌', '大漲', '大跌', '反彈', '回檔', '創新高',
  '出貨', '訂單', '布局', '展望', '重點', '整理', '觀察', '曝光', '宣布', '推出',
  '更新', '升級', '開放', '部署', '本機', '權重', '開發', '研究',
]);

const STOCK_CODE_PATTERN = /\b\d{4,6}[A-Za-z]?\b/g;

function isBroadTerm(term) {
  const lower = String(term ?? '').trim().toLowerCase();
  if (!lower) return true;
  if (BROAD_TERMS.has(lower)) return true;

  // Treat 4-6 char CJK compounds composed purely of broad 2-char stems (e.g. 今日焦點, 今日最新觀察) as broad
  if (/^\p{Script=Han}{4,6}$/u.test(lower) && lower.length % 2 === 0) {
    let allBroad = true;
    for (let index = 0; index < lower.length; index += 2) {
      if (!BROAD_TERMS.has(lower.slice(index, index + 2))) {
        allBroad = false;
        break;
      }
    }
    if (allBroad) return true;
  }

  return false;
}

export function isSpecificEntity(term) {
  const raw = String(term ?? '').trim();
  const lower = raw.toLowerCase();
  if (!lower || isBroadTerm(lower)) return false;

  // Alphanumeric identifiers (e.g. Qwen4, GPT5, H200, GB200, 00403A) or stock codes (e.g. 2330, 0050)
  if (/(?=.*[a-z])(?=.*\d)/i.test(lower) && lower.length >= 3) return true;
  if (/^\d{4,6}[a-z]?$/i.test(lower)) return true;

  // Distinct Latin proper names / product names (4+ chars, not in BROAD_TERMS)
  if (/^[a-z][a-z0-9_-]{3,}$/.test(lower)) return true;

  // Multi-character CJK proper names (3+ chars, e.g. 台積電, 聯發科, 聯準會, 英特爾)
  if (/^\p{Script=Han}{3,6}$/u.test(raw)) return true;

  return false;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function textMatchesTerm(lowerText, term) {
  const lower = term.toLowerCase();
  if (/^[a-z0-9_-]+$/.test(lower)) {
    const pattern = new RegExp(`(?<![a-z0-9])${escapeRegex(lower)}(?![a-z0-9])`, 'i');
    return pattern.test(lowerText);
  }
  return lowerText.includes(lower);
}

export function titleKeywords(title, limit = 3) {
  const source = String(title ?? '');
  const candidates = [];
  const seen = new Set();

  const pushCandidate = (word) => {
    const clean = String(word ?? '').replace(/^[#@]/, '').trim();
    if (clean.length < 2) return;
    const key = clean.toLowerCase();
    if (seen.has(key) || isBroadTerm(key)) return;
    seen.add(key);
    candidates.push(clean);
  };

  // Extract explicit stock codes first (e.g. 2330, 0050, 00403A)
  for (const match of source.matchAll(STOCK_CODE_PATTERN)) {
    pushCandidate(match[0]);
  }

  for (const term of extractTerms(source)) {
    pushCandidate(term.label);
  }

  // Prioritize specific entities ahead of generic 2-char keywords
  candidates.sort((left, right) => {
    const leftSpecific = isSpecificEntity(left) ? 1 : 0;
    const rightSpecific = isSpecificEntity(right) ? 1 : 0;
    if (leftSpecific !== rightSpecific) return rightSpecific - leftSpecific;
    return right.length - left.length;
  });

  return candidates.slice(0, limit);
}

export function relatedOrFilter(keywords) {
  return keywords.map((word) => {
    const escaped = String(word).replace(/[\\%_]/g, (char) => `\\${char}`).replaceAll('"', '""');
    return `text.ilike."%${escaped}%"`;
  }).join(',');
}

export function pickRelatedPosts(posts, title, limit = 5) {
  const keywords = titleKeywords(title, 6);
  if (!keywords.length) return [];

  const ranked = [];
  for (const post of posts ?? []) {
    if (post?.kind && post.kind !== 'post') continue;
    const lowerText = String(post?.text ?? '').toLowerCase();
    if (!lowerText) continue;

    let hitCount = 0;
    let specificHits = 0;

    for (const word of keywords) {
      if (!textMatchesTerm(lowerText, word)) continue;
      hitCount += 1;
      if (isSpecificEntity(word)) specificHits += 1;
    }

    // Require at least 2 valid non-broad keyword hits OR at least 1 strong specific proper noun/ticker hit
    if (hitCount < 2 && specificHits < 1) continue;

    const score = specificHits * 2 + hitCount;
    ranked.push({
      post,
      score,
      hits: hitCount,
      time: Date.parse(post?.created_at ?? '') || 0,
    });
  }

  ranked.sort((left, right) => right.score - left.score || right.hits - left.hits || right.time - left.time);
  return ranked.slice(0, limit).map((item) => item.post);
}
