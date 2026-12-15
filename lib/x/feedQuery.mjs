import { engagementPoints } from './hotScore.mjs';

export const PAGE_SIZE = 20;

const RANGE_MS = {
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  all: null,
};

export function createdAfterIso(range, now = Date.now()) {
  const span = RANGE_MS[range] ?? null;
  if (span == null) return null;
  return new Date(now - span).toISOString();
}

export function storedHotRank(post) {
  if (post?.hot_score != null && Number.isFinite(Number(post.hot_score))) {
    return Number(post.hot_score);
  }

  return engagementPoints({
    like: post?.like_count,
    repost: post?.repost_count,
    reply: post?.reply_count,
    quote: post?.quote_count,
    view: 0,
  });
}

export function matchesXPost(post, filters, now = Date.now()) {
  if (!post || post.kind !== 'post') return false;
  if (filters.topic && filters.topic !== 'all' && post.topic !== filters.topic) return false;

  const after = createdAfterIso(filters.range, now);
  if (after) {
    const created = Date.parse(post.created_at ?? '');
    if (!Number.isFinite(created) || created < Date.parse(after)) return false;
  }

  const keyword = String(filters.query ?? '').trim().toLowerCase();
  if (!keyword) return true;

  const haystack = [post.text, post.author_name, post.author_username]
    .filter(Boolean)
    .join('\n')
    .toLowerCase();
  return haystack.includes(keyword);
}

export function compareXPosts(sort, left, right) {
  if (sort === 'hot') {
    const score = storedHotRank(right) - storedHotRank(left);
    if (score !== 0) return score;
  }

  const rightTime = Date.parse(right.created_at ?? '') || 0;
  const leftTime = Date.parse(left.created_at ?? '') || 0;
  if (rightTime !== leftTime) return rightTime - leftTime;
  return String(left.id).localeCompare(String(right.id));
}

export function addedPostCount(previous, next) {
  const ids = new Set(previous.map((post) => post.id));
  return next.filter((post) => !ids.has(post.id)).length;
}

export function mergeLivePost(posts, incoming, filters, sort, now = Date.now()) {
  if (!incoming || incoming.kind !== 'post') return posts;
  const rest = posts.filter((post) => post.id !== incoming.id);
  if (!matchesXPost(incoming, filters, now)) return rest;
  return [...rest, incoming].sort((left, right) => compareXPosts(sort, left, right));
}

export function mergeLiveReply(replies, incoming) {
  if (!incoming || incoming.kind !== 'reply') return replies;
  const rest = replies.filter((reply) => reply.id !== incoming.id);
  return [...rest, incoming].sort(
    (left, right) => (Date.parse(left.created_at ?? '') || 0) - (Date.parse(right.created_at ?? '') || 0),
  );
}

export function orIlikeFilter(keyword) {
  const trimmed = String(keyword ?? '').trim();
  const escaped = trimmed.replace(/[\\%_]/g, (char) => `\\${char}`);
  const pattern = `%${escaped}%`.replaceAll('"', '""');
  const quoted = `"${pattern}"`;
  return ['text', 'author_name', 'author_username']
    .map((column) => `${column}.ilike.${quoted}`)
    .join(',');
}

function quoteFilterValue(value) {
  return `"${String(value).replaceAll('"', '""')}"`;
}

export function cursorFilter(sort, cursor) {
  if (!cursor?.id || !cursor.created_at) return null;
  const id = quoteFilterValue(cursor.id);
  const created = quoteFilterValue(cursor.created_at);
  const hot = Number(cursor.hot_score);
  if (sort === 'hot' && Number.isFinite(hot)) {
    const score = quoteFilterValue(String(hot));
    return [
      `hot_score.lt.${score}`,
      `and(hot_score.eq.${score},created_at.lt.${created})`,
      `and(hot_score.eq.${score},created_at.eq.${created},id.lt.${id})`,
    ].join(',');
  }
  return `created_at.lt.${created},and(created_at.eq.${created},id.lt.${id})`;
}

export function pageWindow(offset, pageSize = PAGE_SIZE) {
  const start = Math.max(0, offset);
  return { from: start, to: start + pageSize };
}

export function takePage(rows, pageSize = PAGE_SIZE) {
  return {
    rows: rows.slice(0, pageSize),
    hasMore: rows.length > pageSize,
  };
}
