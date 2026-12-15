const DAY_MS = 24 * 60 * 60 * 1000;

function timeMs(value) {
  if (value instanceof Date) {
    const ms = value.getTime();
    return Number.isFinite(ms) ? ms : null;
  }
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || value.trim() === '') return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function nowMs(now) {
  const ms = timeMs(now);
  return ms == null ? Date.now() : ms;
}

function hot(post) {
  const score = Number(post?.hot_score);
  return Number.isFinite(score) ? score : 0;
}

export function selectDailyHighlights(posts, now = Date.now()) {
  const end = nowMs(now);
  const start = end - DAY_MS;
  if (!Array.isArray(posts)) return [];

  return posts
    .filter((post) => {
      if (post?.kind != null && post.kind !== 'post') return false;
      const created = timeMs(post?.created_at);
      return created != null && created >= start && created <= end;
    })
    .sort((left, right) => hot(right) - hot(left) || timeMs(right.created_at) - timeMs(left.created_at))
    .slice(0, 10);
}
