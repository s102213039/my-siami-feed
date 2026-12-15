import { extractTerms } from './topics.mjs';

export function titleKeywords(title, limit = 3) {
  const words = [];
  for (const term of extractTerms(title)) {
    const word = term.label.replace(/^[#@]/, '');
    if (word.length < 2) continue;
    if (words.some((item) => item.toLowerCase() === word.toLowerCase())) continue;
    words.push(word);
    if (words.length >= limit) break;
  }
  return words;
}

export function relatedOrFilter(keywords) {
  return keywords.map((word) => {
    const escaped = String(word).replace(/[\\%_]/g, (char) => `\\${char}`).replaceAll('"', '""');
    return `text.ilike."%${escaped}%"`;
  }).join(',');
}

export function pickRelatedPosts(posts, title, limit = 5) {
  const keywords = titleKeywords(title).map((word) => word.toLowerCase());
  if (!keywords.length) return [];
  const ranked = [];
  for (const post of posts ?? []) {
    if (post?.kind && post.kind !== 'post') continue;
    const text = String(post?.text ?? '').toLowerCase();
    const hits = keywords.filter((word) => text.includes(word)).length;
    if (!hits) continue;
    ranked.push({ post, hits, time: Date.parse(post?.created_at ?? '') || 0 });
  }
  ranked.sort((left, right) => right.hits - left.hits || right.time - left.time);
  return ranked.slice(0, limit).map((item) => item.post);
}
