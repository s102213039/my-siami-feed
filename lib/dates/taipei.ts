const TAIPEI_TIME_ZONE = 'Asia/Taipei';

const dateKeyFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TAIPEI_TIME_ZONE,
});

const monthDayFormatter = new Intl.DateTimeFormat('zh-TW', {
  timeZone: TAIPEI_TIME_ZONE,
  month: 'numeric',
  day: 'numeric',
});

const dateFormatter = new Intl.DateTimeFormat('zh-TW', {
  timeZone: TAIPEI_TIME_ZONE,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat('zh-TW', {
  timeZone: TAIPEI_TIME_ZONE,
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function getTaipeiDateKey(iso: string | Date): string {
  return dateKeyFormatter.format(typeof iso === 'string' ? new Date(iso) : iso);
}

export function getTodayTaipeiDateKey(): string {
  return dateKeyFormatter.format(new Date());
}

export function formatTaipeiMonthDay(dateKey: string): string {
  const date = new Date(`${dateKey}T12:00:00+08:00`);
  return monthDayFormatter.format(date);
}

export function formatTaipeiDate(iso: string | Date): string {
  return dateFormatter.format(typeof iso === 'string' ? new Date(iso) : iso);
}

export function formatTaipeiDateTime(iso: string | Date): string {
  return dateTimeFormatter.format(typeof iso === 'string' ? new Date(iso) : iso);
}
