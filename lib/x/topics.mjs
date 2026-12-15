const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'this', 'that', 'from', 'are', 'was', 'you',
  'not', 'but', 'have', 'has', 'its', 'into', 'about', 'http', 'https', 'www',
]);

const HASHTAG = /#([\p{L}\p{N}_]{2,40})/gu;
const MENTION = /@([A-Za-z0-9_]{2,30})/g;
const LATIN = /[A-Za-z][A-Za-z0-9]{2,}/g;
const CJK_RUN = /\p{Script=Han}{2,}/gu;

function pushTerm(terms, seen, kind, label) {
  const key = label.toLowerCase();
  if (seen.has(key)) return;
  seen.add(key);
  terms.push({ kind, label: kind === 'keyword' && /[A-Za-z]/.test(label) ? key : label, key });
}

export function extractTerms(text) {
  HASHTAG.lastIndex = 0;
  MENTION.lastIndex = 0;
  LATIN.lastIndex = 0;
  CJK_RUN.lastIndex = 0;
  const source = String(text ?? '');
  const terms = [];
  const seen = new Set();

  for (const match of source.matchAll(HASHTAG)) {
    pushTerm(terms, seen, 'hashtag', `#${match[1]}`);
  }
  for (const match of source.matchAll(MENTION)) {
    pushTerm(terms, seen, 'mention', `@${match[1]}`);
  }

  const stripped = source
    .replace(HASHTAG, ' ')
    .replace(MENTION, ' ')
    .replace(/https?:\/\/\S+/g, ' ');

  for (const match of stripped.matchAll(LATIN)) {
    const word = match[0].toLowerCase();
    if (STOP_WORDS.has(word)) continue;
    pushTerm(terms, seen, 'keyword', word);
  }

  for (const match of stripped.matchAll(CJK_RUN)) {
    const run = match[0];
    if (run.length <= 6) {
      pushTerm(terms, seen, 'keyword', run);
      continue;
    }
    for (let index = 0; index + 2 <= run.length && index < 8; index += 2) {
      pushTerm(terms, seen, 'keyword', run.slice(index, index + 2));
    }
  }

  return terms;
}

export function rankTopics(posts, limit = 12) {
  const totals = new Map();

  for (const post of posts) {
    if (post?.kind && post.kind !== 'post') continue;
    const hot = Number(post?.hot_score);
    const hotScore = Number.isFinite(hot) && hot > 0 ? hot : 0;
    const seen = new Set();

    for (const term of extractTerms(post?.text)) {
      if (seen.has(term.key)) continue;
      seen.add(term.key);
      const current = totals.get(term.key) ?? {
        key: term.key,
        label: term.label,
        kind: term.kind,
        count: 0,
        hotSum: 0,
      };
      current.count += 1;
      current.hotSum += hotScore;
      totals.set(term.key, current);
    }
  }

  return [...totals.values()]
    .map((item) => ({
      ...item,
      score: Math.round((item.count + item.hotSum) * 1000) / 1000,
    }))
    .sort((left, right) => right.score - left.score || right.count - left.count || left.label.localeCompare(right.label))
    .slice(0, limit);
}

export function hourlyCounts(posts, now = Date.now(), hours = 12) {
  const hourMs = 60 * 60 * 1000;
  const end = Math.floor(now / hourMs) * hourMs;
  const buckets = [];

  for (let index = hours - 1; index >= 0; index -= 1) {
    const start = end - index * hourMs;
    buckets.push({
      start,
      label: new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Taipei',
        hour: '2-digit',
        hourCycle: 'h23',
      }).format(new Date(start)),
      count: 0,
    });
  }

  const origin = buckets[0]?.start ?? end;
  for (const post of posts) {
    if (post?.kind && post.kind !== 'post') continue;
    const time = Date.parse(post?.created_at ?? '');
    if (!Number.isFinite(time)) continue;
    const index = Math.floor((time - origin) / hourMs);
    if (index >= 0 && index < buckets.length) buckets[index].count += 1;
  }

  return buckets;
}
