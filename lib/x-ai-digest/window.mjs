export const TAIPEI_TIME_ZONE = 'Asia/Taipei';
export const DAY_MS = 24 * 60 * 60 * 1000;

const taipeiDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: TAIPEI_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const taipeiDateTimeFormatter = new Intl.DateTimeFormat('zh-TW', {
  timeZone: TAIPEI_TIME_ZONE,
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

/**
 * @param {string | number | Date | null | undefined} value
 * @returns {Date | null}
 */
export function parseValidDate(value) {
  if (value == null || value === '') return null;
  const date = value instanceof Date ? new Date(value.getTime()) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * @param {string | number | Date} [input]
 * @returns {string | null}
 */
export function getTaipeiDateKey(input = new Date()) {
  const date = parseValidDate(input);
  if (!date) return null;
  return taipeiDateFormatter.format(date);
}

/**
 * Validates YYYY-MM-DD and checks calendar round-trip in Asia/Taipei.
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidDateKey(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return false;

  const probe = new Date(`${trimmed}T12:00:00+08:00`);
  if (Number.isNaN(probe.getTime())) return false;
  return getTaipeiDateKey(probe) === trimmed;
}

/**
 * @param {string} dateKey
 * @param {number} deltaDays
 * @returns {string | null}
 */
export function shiftTaipeiDateKey(dateKey, deltaDays) {
  if (!isValidDateKey(dateKey) || !Number.isInteger(deltaDays)) return null;
  const base = new Date(`${dateKey}T12:00:00+08:00`);
  return getTaipeiDateKey(new Date(base.getTime() + deltaDays * DAY_MS));
}

/**
 * @typedef {Object} ResolvedDigestWindow
 * @property {'today' | '24h'} mode
 * @property {string} dateKey
 * @property {string} todayDateKey
 * @property {string} label
 * @property {string} startIso
 * @property {string} endIso
 * @property {boolean} endInclusive
 * @property {string | null} prevDateKey
 * @property {string | null} nextDateKey
 * @property {boolean} isToday
 */

/**
 * Resolves either a Taipei calendar day window ('today') or rolling 24h window ('24h').
 * @param {{ window?: string | null; date?: string | null; now?: string | number | Date }} [options]
 * @returns {{ ok: true; window: ResolvedDigestWindow } | { ok: false; error: string }}
 */
export function resolveDigestWindow({ window = 'today', date = null, now = new Date() } = {}) {
  const nowDate = parseValidDate(now);
  if (!nowDate) {
    return { ok: false, error: '無效的基準時間。' };
  }

  const todayDateKey = getTaipeiDateKey(nowDate);
  if (!todayDateKey) {
    return { ok: false, error: '無法計算台北時間日期。' };
  }

  const rawWindow = window == null ? '' : String(window).trim();
  const mode = rawWindow === '' ? 'today' : rawWindow;

  if (mode !== 'today' && mode !== '24h') {
    return { ok: false, error: 'window 參數只支援 today 或 24h。' };
  }

  const rawDate = date == null ? '' : String(date).trim();

  if (mode === '24h') {
    if (rawDate !== '' && !isValidDateKey(rawDate)) {
      return { ok: false, error: 'date 參數格式須為 YYYY-MM-DD 的有效日期。' };
    }

    const startDate = new Date(nowDate.getTime() - DAY_MS);
    return {
      ok: true,
      window: {
        mode: '24h',
        dateKey: todayDateKey,
        todayDateKey,
        label: '最近 24 小時',
        startIso: startDate.toISOString(),
        endIso: nowDate.toISOString(),
        endInclusive: true,
        prevDateKey: shiftTaipeiDateKey(todayDateKey, -1),
        nextDateKey: null,
        isToday: true,
      },
    };
  }

  const targetDateKey = rawDate === '' ? todayDateKey : rawDate;
  if (!isValidDateKey(targetDateKey)) {
    return { ok: false, error: 'date 參數格式須為 YYYY-MM-DD 的有效日期。' };
  }

  const startDate = new Date(`${targetDateKey}T00:00:00+08:00`);
  const endDate = new Date(startDate.getTime() + DAY_MS);
  const prevDateKey = shiftTaipeiDateKey(targetDateKey, -1);
  const candidateNext = shiftTaipeiDateKey(targetDateKey, 1);
  const nextDateKey = candidateNext && candidateNext <= todayDateKey ? candidateNext : null;
  const isToday = targetDateKey === todayDateKey;

  return {
    ok: true,
    window: {
      mode: 'today',
      dateKey: targetDateKey,
      todayDateKey,
      label: isToday
        ? `今日（台北時間 ${targetDateKey}）`
        : `台北時間 ${targetDateKey}`,
      startIso: startDate.toISOString(),
      endIso: endDate.toISOString(),
      endInclusive: false,
      prevDateKey,
      nextDateKey,
      isToday,
    },
  };
}

/**
 * Formats an ISO timestamp for display in Asia/Taipei.
 * @param {string | number | Date | null | undefined} input
 * @returns {string}
 */
export function formatTaipeiDateTime(input) {
  const date = parseValidDate(input);
  if (!date) return '';
  const parts = taipeiDateTimeFormatter.formatToParts(date);
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.month}/${values.day} ${values.hour}:${values.minute}`;
}
