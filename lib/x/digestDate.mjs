const DAY_MS = 24 * 60 * 60 * 1000;

export function taipeiDateLabel(now = new Date()) {
  const date = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export function taipeiDayRange(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date))) return null;
  const start = new Date(`${date}T00:00:00+08:00`);
  if (Number.isNaN(start.getTime()) || taipeiDateLabel(start) !== date) return null;
  return {
    start: start.toISOString(),
    end: new Date(start.getTime() + DAY_MS).toISOString(),
  };
}
