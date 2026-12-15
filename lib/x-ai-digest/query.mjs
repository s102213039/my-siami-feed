import { aggregateXAiDigest, createEmptyDigestSummary } from './aggregate.mjs';
import { ALL_TOPIC_IDS } from './topics.mjs';
import { isValidDateKey, resolveDigestWindow } from './window.mjs';

export const X_POSTS_SELECT_COLUMNS =
  'id, kind, parent_id, author_username, author_name, author_avatar_url, text, url, created_at, like_count, repost_count, reply_count, quote_count, view_count, topic, hot_score, fetched_at';

export const DEFAULT_FETCH_LIMIT = 300;
export const DEFAULT_MAX_POSTS_PER_TOPIC = 5;

function readRawParam(source, key) {
  if (!source) return '';
  if (typeof source.get === 'function') {
    const val = source.get(key);
    return val == null ? '' : String(val).trim();
  }

  const raw = source[key];
  if (Array.isArray(raw)) {
    return raw[0] == null ? '' : String(raw[0]).trim();
  }
  if (raw == null) return '';
  return String(raw).trim();
}

/**
 * Parses and validates digest query parameters from URLSearchParams or plain object.
 * @param {URLSearchParams | Record<string, unknown> | null | undefined} searchParams
 * @returns {{
 *   ok: true;
 *   params: {
 *     window: 'today' | '24h';
 *     date: string | null;
 *     topic: string | null;
 *     limit: number;
 *   };
 * } | { ok: false; error: string }}
 */
export function parseDigestParams(searchParams) {
  const rawWindow = readRawParam(searchParams, 'window');
  const window = rawWindow === '' ? 'today' : rawWindow;
  if (window !== 'today' && window !== '24h') {
    return { ok: false, error: 'window 參數只支援 today 或 24h。' };
  }

  const rawDate = readRawParam(searchParams, 'date');
  if (rawDate !== '' && !isValidDateKey(rawDate)) {
    return { ok: false, error: 'date 參數格式須為 YYYY-MM-DD 的有效日期。' };
  }

  const rawTopic = readRawParam(searchParams, 'topic');
  if (rawTopic !== '' && !ALL_TOPIC_IDS.has(rawTopic)) {
    return { ok: false, error: 'topic 參數不是支援的 AI 主題識別碼。' };
  }

  const rawLimit = readRawParam(searchParams, 'limit');
  let limit = DEFAULT_MAX_POSTS_PER_TOPIC;
  if (rawLimit !== '') {
    if (!/^\d+$/.test(rawLimit)) {
      return { ok: false, error: 'limit 參數須為 1 到 20 之間的整數。' };
    }
    const parsedLimit = Number(rawLimit);
    if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 20) {
      return { ok: false, error: 'limit 參數須為 1 到 20 之間的整數。' };
    }
    limit = parsedLimit;
  }

  return {
    ok: true,
    params: {
      window: /** @type {'today' | '24h'} */ (window),
      date: rawDate === '' ? null : rawDate,
      topic: rawTopic === '' ? null : rawTopic,
      limit,
    },
  };
}

/**
 * Maps Supabase/PostgREST errors to safe, user-facing messages without leaking secrets.
 * @param {unknown} error
 * @returns {{ code: 'TABLE_NOT_READY' | 'PERMISSION_DENIED' | 'FETCH_FAILED'; message: string }}
 */
export function classifySupabaseError(error) {
  const errObj = /** @type {{ code?: unknown; message?: unknown; details?: unknown } | null} */ (
    error && typeof error === 'object' ? error : null
  );
  const code = errObj?.code == null ? '' : String(errObj.code);
  const message = errObj?.message == null ? '' : String(errObj.message);
  const details = errObj?.details == null ? '' : String(errObj.details);
  const combined = `${code} ${message} ${details}`;

  if (
    code === '42P01'
    || code === 'PGRST205'
    || /relation .*x_posts.* does not exist|could not find the table .*x_posts/i.test(combined)
  ) {
    return {
      code: 'TABLE_NOT_READY',
      message: '目前尚未建立 X 貼文資料表（public.x_posts），暫時無法顯示每日 AI 討論重點。',
    };
  }

  if (
    code === '42501'
    || /permission denied|row-level security/i.test(combined)
  ) {
    return {
      code: 'PERMISSION_DENIED',
      message: '目前沒有讀取 X 貼文資料的權限，請確認資料表唯讀權限設定後再試。',
    };
  }

  return {
    code: 'FETCH_FAILED',
    message: '讀取 X 貼文資料時發生錯誤，請稍後再試。',
  };
}

/**
 * Fetches X posts using a read-only Supabase select query and aggregates by AI topic.
 * @param {{ from?: (table: string) => any } | null | undefined} supabaseClient
 * @param {{
 *   window?: string | null;
 *   date?: string | null;
 *   topic?: string | null;
 *   limit?: number | string | null;
 *   fetchLimit?: number;
 *   now?: string | number | Date;
 * }} [options]
 */
export async function fetchXAiDigest(supabaseClient, options = {}) {
  const generatedAt = new Date().toISOString();
  const parsed = parseDigestParams(options);

  if (!parsed.ok) {
    return {
      ok: false,
      status: /** @type {const} */ ('invalid_params'),
      httpStatus: 400,
      window: null,
      topics: [],
      availableTopics: [],
      summary: createEmptyDigestSummary(),
      error: {
        code: 'INVALID_PARAMS',
        message: parsed.error,
      },
      generatedAt,
    };
  }

  const windowResult = resolveDigestWindow({
    window: parsed.params.window,
    date: parsed.params.date,
    now: options?.now ?? new Date(),
  });

  if (!windowResult.ok) {
    return {
      ok: false,
      status: /** @type {const} */ ('invalid_params'),
      httpStatus: 400,
      window: null,
      topics: [],
      availableTopics: [],
      summary: createEmptyDigestSummary(),
      error: {
        code: 'INVALID_PARAMS',
        message: windowResult.error,
      },
      generatedAt,
    };
  }

  const resolvedWindow = windowResult.window;

  if (!supabaseClient || typeof supabaseClient.from !== 'function') {
    return {
      ok: false,
      status: /** @type {const} */ ('error'),
      httpStatus: 502,
      window: resolvedWindow,
      topics: [],
      availableTopics: [],
      summary: createEmptyDigestSummary(),
      error: {
        code: 'CLIENT_UNAVAILABLE',
        message: 'Supabase 讀取端尚未就緒，暫時無法讀取 X 討論資料。',
      },
      generatedAt,
    };
  }

  const fetchLimit = Number.isInteger(options?.fetchLimit) && Number(options.fetchLimit) > 0
    ? Math.min(Number(options.fetchLimit), 1000)
    : DEFAULT_FETCH_LIMIT;

  try {
    let query = supabaseClient
      .from('x_posts')
      .select(X_POSTS_SELECT_COLUMNS)
      .eq('kind', 'post')
      .gte('created_at', resolvedWindow.startIso);

    query = resolvedWindow.endInclusive
      ? query.lte('created_at', resolvedWindow.endIso)
      : query.lt('created_at', resolvedWindow.endIso);

    const { data, error } = await query
      .order('hot_score', { ascending: false, nullsFirst: false })
      .order('like_count', { ascending: false })
      .order('created_at', { ascending: false })
      .limit(fetchLimit);

    if (error) {
      return {
        ok: false,
        status: /** @type {const} */ ('error'),
        httpStatus: 502,
        window: resolvedWindow,
        topics: [],
        availableTopics: [],
        summary: createEmptyDigestSummary(),
        error: classifySupabaseError(error),
        generatedAt,
      };
    }

    const aggregated = aggregateXAiDigest(Array.isArray(data) ? data : [], {
      window: resolvedWindow,
      maxPostsPerTopic: parsed.params.limit,
      topicFilter: parsed.params.topic,
    });

    const status = aggregated.summary.totalPosts === 0 ? 'empty' : 'ok';

    return {
      ok: true,
      status: /** @type {'ok' | 'empty'} */ (status),
      httpStatus: 200,
      window: resolvedWindow,
      topics: aggregated.topics,
      availableTopics: aggregated.availableTopics,
      summary: aggregated.summary,
      error: null,
      generatedAt,
    };
  } catch (err) {
    return {
      ok: false,
      status: /** @type {const} */ ('error'),
      httpStatus: 502,
      window: resolvedWindow,
      topics: [],
      availableTopics: [],
      summary: createEmptyDigestSummary(),
      error: classifySupabaseError(err),
      generatedAt,
    };
  }
}
