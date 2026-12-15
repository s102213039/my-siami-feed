// 互動加權後按 12 小時半衰期衰減。
// 天花板：瀏覽只以 0.01 計，避免純曝光壓過實際互動。要改權重就改 HOT_WEIGHTS。

export const HOT_WEIGHTS = {
  like: 1,
  repost: 3,
  reply: 2,
  quote: 2,
  view: 0.01,
};

export const HOT_HALF_LIFE_HOURS = 12;

function count(value) {
  const number = Number(value ?? 0);
  if (!Number.isFinite(number) || number <= 0) return 0;
  return number;
}

export function engagementPoints(metrics = {}) {
  return count(metrics.like) * HOT_WEIGHTS.like
    + count(metrics.repost) * HOT_WEIGHTS.repost
    + count(metrics.reply) * HOT_WEIGHTS.reply
    + count(metrics.quote) * HOT_WEIGHTS.quote
    + count(metrics.view) * HOT_WEIGHTS.view;
}

export function hotScore(metrics, createdAt, now = new Date()) {
  const points = engagementPoints(metrics);
  const createdMs = createdAt instanceof Date
    ? createdAt.getTime()
    : Date.parse(createdAt ?? '');
  const nowMs = now instanceof Date ? now.getTime() : Date.parse(now ?? '');

  if (!Number.isFinite(createdMs) || !Number.isFinite(nowMs)) return 0;

  const ageHours = Math.max(0, (nowMs - createdMs) / 3_600_000);
  const decay = 2 ** (-ageHours / HOT_HALF_LIFE_HOURS);
  return Math.round(points * decay * 1000) / 1000;
}
