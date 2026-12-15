export const TREND_TOPICS = ['ai-latest', 'ai-trending'];

const HOUR_MS = 60 * 60 * 1000;

function hourLabel(start) {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Taipei',
    hour: '2-digit',
    hourCycle: 'h23',
  }).format(new Date(start));
}

export function topicTrend(posts, now = Date.now(), hours = 48) {
  const end = Math.floor(now / HOUR_MS) * HOUR_MS;
  const slots = [];
  for (let index = hours - 1; index >= 0; index -= 1) {
    const start = end - index * HOUR_MS;
    slots.push({ start, label: hourLabel(start) });
  }
  const series = Object.fromEntries(TREND_TOPICS.map((topic) => [topic, slots.map(() => 0)]));
  const origin = slots[0]?.start ?? end;

  for (const post of posts ?? []) {
    if (post?.kind && post.kind !== 'post') continue;
    const counts = series[post?.topic];
    if (!counts) continue;
    const time = Date.parse(post?.created_at ?? '');
    if (!Number.isFinite(time)) continue;
    const index = Math.floor((time - origin) / HOUR_MS);
    if (index >= 0 && index < counts.length) counts[index] += 1;
  }

  return { slots, series };
}
