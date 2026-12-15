import {
  FALLBACK_TOPIC,
  classifyPostTopic,
  computeHeatScore,
} from './topics.mjs';
import {
  formatTaipeiDateTime,
  parseValidDate,
} from './window.mjs';

/**
 * @param {unknown} value
 * @returns {string | null}
 */
export function sanitizeHttpUrl(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return trimmed;
  } catch {
    return null;
  }
}

function normalizeCount(value) {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.trunc(num);
}

function normalizeOptionalNumber(value) {
  if (value === null || value === undefined || String(value).trim() === '') {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function normalizeOptionalString(value) {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed === '' ? null : trimmed;
}

/**
 * Normalizes a raw row from public.x_posts into a sanitized post object.
 * @param {Record<string, unknown>} row
 */
export function normalizeXPost(row) {
  const createdDate = parseValidDate(row?.created_at);
  const fetchedDate = parseValidDate(row?.fetched_at);

  return {
    id: row?.id == null ? '' : String(row.id).trim(),
    kind: row?.kind === 'reply'
      ? 'reply'
      : row?.kind == null || String(row.kind).trim() === ''
        ? 'post'
        : String(row.kind).trim(),
    parent_id: normalizeOptionalString(row?.parent_id),
    author_username: normalizeOptionalString(row?.author_username),
    author_name: normalizeOptionalString(row?.author_name),
    author_avatar_url: sanitizeHttpUrl(row?.author_avatar_url),
    text: typeof row?.text === 'string' ? row.text.trim() : '',
    url: sanitizeHttpUrl(row?.url),
    created_at: createdDate ? createdDate.toISOString() : null,
    like_count: normalizeCount(row?.like_count),
    repost_count: normalizeCount(row?.repost_count),
    reply_count: normalizeCount(row?.reply_count),
    quote_count: normalizeCount(row?.quote_count),
    view_count: normalizeOptionalNumber(row?.view_count),
    topic: normalizeOptionalString(row?.topic),
    hot_score: normalizeOptionalNumber(row?.hot_score),
    fetched_at: fetchedDate ? fetchedDate.toISOString() : null,
  };
}

function timeMsOrZero(iso) {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isFinite(ms) ? ms : 0;
}

function isWithinWindow(createdIso, window) {
  if (!window) return true;
  if (!createdIso) return false;

  const createdMs = Date.parse(createdIso);
  const startMs = Date.parse(window.startIso);
  const endMs = Date.parse(window.endIso);

  if (!Number.isFinite(createdMs) || !Number.isFinite(startMs) || !Number.isFinite(endMs)) {
    return false;
  }

  if (createdMs < startMs) return false;
  return window.endInclusive ? createdMs <= endMs : createdMs < endMs;
}

function compareRankedPosts(left, right) {
  return (
    right.heatScore - left.heatScore
    || right.engagementScore - left.engagementScore
    || timeMsOrZero(right.created_at) - timeMsOrZero(left.created_at)
    || left.id.localeCompare(right.id)
  );
}

function clampMaxPostsPerTopic(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1) return 5;
  return Math.min(num, 20);
}

function roundTwoDecimals(value) {
  return Math.round(value * 100) / 100;
}

export function createEmptyDigestSummary() {
  return {
    totalPosts: 0,
    topicCount: 0,
    totalLikes: 0,
    totalReposts: 0,
    totalReplies: 0,
    totalQuotes: 0,
    topTopic: null,
    latestPostAt: null,
  };
}

/**
 * Aggregates x_posts rows into topic-grouped ranked digest collections.
 * @param {unknown[]} rows
 * @param {{
 *   window?: import('./window.mjs').ResolvedDigestWindow | null;
 *   maxPostsPerTopic?: number;
 *   topicFilter?: string | null;
 * }} [options]
 */
export function aggregateXAiDigest(
  rows,
  { window = null, maxPostsPerTopic = 5, topicFilter = null } = {},
) {
  const limitPerTopic = clampMaxPostsPerTopic(maxPostsPerTopic);
  const normalizedTopicFilter = typeof topicFilter === 'string' && topicFilter.trim() !== ''
    ? topicFilter.trim()
    : null;

  if (!Array.isArray(rows) || rows.length === 0) {
    return {
      topics: [],
      availableTopics: [],
      summary: createEmptyDigestSummary(),
    };
  }

  /** @type {Map<string, any>} */
  const dedupedById = new Map();

  for (const rawRow of rows) {
    if (!rawRow || typeof rawRow !== 'object') continue;
    const post = normalizeXPost(/** @type {Record<string, unknown>} */ (rawRow));

    if (!post.id || !post.text) continue;
    if (post.kind !== 'post') continue;
    if (!isWithinWindow(post.created_at, window)) continue;

    const heat = computeHeatScore(post);
    const classification = classifyPostTopic(post);
    const candidate = {
      ...post,
      topicId: classification.topicId,
      topicLabel: classification.topicLabel,
      topicDescription: classification.topicDescription,
      matchedKeywords: classification.matchedKeywords,
      heatScore: heat.score,
      scoreSource: heat.scoreSource,
      engagementScore: heat.engagementScore,
      createdAtTaipei: formatTaipeiDateTime(post.created_at),
    };

    const existing = dedupedById.get(candidate.id);
    if (!existing || compareRankedPosts(candidate, existing) < 0) {
      dedupedById.set(candidate.id, candidate);
    }
  }

  const allPosts = [...dedupedById.values()];
  if (allPosts.length === 0) {
    return {
      topics: [],
      availableTopics: [],
      summary: createEmptyDigestSummary(),
    };
  }

  /** @type {Map<string, {
   *   id: string;
   *   label: string;
   *   description: string;
   *   posts: any[];
   * }>} */
  const grouped = new Map();

  for (const post of allPosts) {
    let bucket = grouped.get(post.topicId);
    if (!bucket) {
      bucket = {
        id: post.topicId,
        label: post.topicLabel,
        description: post.topicDescription,
        posts: [],
      };
      grouped.set(post.topicId, bucket);
    }
    bucket.posts.push(post);
  }

  const topicGroups = [...grouped.values()].map((group) => {
    const sortedPosts = [...group.posts].sort(compareRankedPosts);

    let totalHeat = 0;
    let totalLikes = 0;
    let totalReposts = 0;
    let totalReplies = 0;
    let totalQuotes = 0;
    /** @type {Map<string, number>} */
    const keywordFreq = new Map();

    for (const post of sortedPosts) {
      totalHeat += post.heatScore;
      totalLikes += post.like_count;
      totalReposts += post.repost_count;
      totalReplies += post.reply_count;
      totalQuotes += post.quote_count;

      for (const kw of post.matchedKeywords) {
        keywordFreq.set(kw, (keywordFreq.get(kw) ?? 0) + 1);
      }
    }

    const topKeywords = [...keywordFreq.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 5)
      .map(([kw]) => kw);

    return {
      id: group.id,
      label: group.label,
      description: group.description,
      postCount: sortedPosts.length,
      totalHeat: roundTwoDecimals(totalHeat),
      topHeat: sortedPosts[0]?.heatScore ?? 0,
      totalLikes,
      totalReposts,
      totalReplies,
      totalQuotes,
      topKeywords,
      posts: sortedPosts.slice(0, limitPerTopic),
    };
  });

  topicGroups.sort((left, right) => {
    const leftFallback = left.id === FALLBACK_TOPIC.id ? 1 : 0;
    const rightFallback = right.id === FALLBACK_TOPIC.id ? 1 : 0;
    if (leftFallback !== rightFallback) return leftFallback - rightFallback;

    return (
      right.totalHeat - left.totalHeat
      || right.postCount - left.postCount
      || right.topHeat - left.topHeat
      || left.id.localeCompare(right.id)
    );
  });

  const availableTopics = topicGroups.map((group) => ({
    id: group.id,
    label: group.label,
    description: group.description,
    postCount: group.postCount,
    totalHeat: group.totalHeat,
  }));

  let totalLikes = 0;
  let totalReposts = 0;
  let totalReplies = 0;
  let totalQuotes = 0;
  let latestPostMs = 0;
  let latestPostAt = null;

  for (const post of allPosts) {
    totalLikes += post.like_count;
    totalReposts += post.repost_count;
    totalReplies += post.reply_count;
    totalQuotes += post.quote_count;

    const ms = timeMsOrZero(post.created_at);
    if (ms > latestPostMs) {
      latestPostMs = ms;
      latestPostAt = post.created_at;
    }
  }

  const filteredTopics = normalizedTopicFilter
    ? topicGroups.filter((group) => group.id === normalizedTopicFilter)
    : topicGroups;

  const firstTopic = topicGroups[0];

  return {
    topics: filteredTopics,
    availableTopics,
    summary: {
      totalPosts: allPosts.length,
      topicCount: topicGroups.length,
      totalLikes,
      totalReposts,
      totalReplies,
      totalQuotes,
      topTopic: firstTopic ? { id: firstTopic.id, label: firstTopic.label } : null,
      latestPostAt,
    },
  };
}
