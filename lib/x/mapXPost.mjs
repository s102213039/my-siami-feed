import { hotScore } from './hotScore.mjs';

function metric(metrics, key) {
  if (!metrics || metrics[key] == null || metrics[key] === '') return null;
  const number = Number(metrics[key]);
  if (!Number.isFinite(number) || number < 0) return null;
  return Math.trunc(number);
}

function storedCount(value) {
  return value ?? 0;
}

export function readTweetBatch(payload) {
  if (Array.isArray(payload)) {
    const users = [];
    for (const tweet of payload) {
      if (tweet?.author?.id) users.push(tweet.author);
      if (Array.isArray(tweet?.includes?.users)) users.push(...tweet.includes.users);
    }
    return { tweets: payload, users };
  }

  if (payload && typeof payload === 'object' && Array.isArray(payload.data)) {
    const users = Array.isArray(payload.includes?.users) ? payload.includes.users : [];
    return { tweets: payload.data, users };
  }

  throw new Error('需要 JSON 陣列，或含 data 與 includes.users 的 X API v2 回應');
}

export function isReplyTweet(tweet) {
  if (!tweet || typeof tweet !== 'object') return false;
  if (tweet.in_reply_to_user_id) return true;
  if (Array.isArray(tweet.referenced_tweets)
    && tweet.referenced_tweets.some((item) => item?.type === 'replied_to')) {
    return true;
  }
  if (tweet.conversation_id && tweet.id
    && String(tweet.conversation_id) !== String(tweet.id)) {
    return true;
  }
  return false;
}

function tweetText(tweet) {
  const note = tweet?.note_tweet?.text;
  if (typeof note === 'string' && note.trim()) return note;
  if (typeof tweet?.text === 'string') return tweet.text;
  return '';
}

function statusUrl(id, username) {
  if (username) return `https://x.com/${username}/status/${id}`;
  return `https://x.com/i/status/${id}`;
}

export function mapTweet(tweet, usersById, topic, now = new Date()) {
  const id = tweet?.id == null ? '' : String(tweet.id).trim();
  const text = tweetText(tweet);
  if (!id || !text.trim()) return null;

  const author = usersById.get(String(tweet.author_id ?? '')) ?? tweet.author ?? null;
  const username = author?.username ? String(author.username) : null;
  const reply = isReplyTweet(tweet);
  const metrics = tweet.public_metrics ?? {};
  const like = storedCount(metric(metrics, 'like_count'));
  const repost = storedCount(metric(metrics, 'retweet_count'));
  const replyCount = storedCount(metric(metrics, 'reply_count'));
  const quote = storedCount(metric(metrics, 'quote_count'));
  const view = metric(metrics, 'impression_count');
  const parentFromReply = Array.isArray(tweet.referenced_tweets)
    ? tweet.referenced_tweets.find((item) => item?.type === 'replied_to')?.id
    : null;

  return {
    id,
    kind: reply ? 'reply' : 'post',
    parent_id: reply ? (tweet.conversation_id ? String(tweet.conversation_id) : (parentFromReply ? String(parentFromReply) : null)) : null,
    author_username: username,
    author_name: author?.name ? String(author.name) : null,
    author_avatar_url: author?.profile_image_url ? String(author.profile_image_url) : null,
    text,
    url: statusUrl(id, username),
    created_at: tweet.created_at ? String(tweet.created_at) : null,
    like_count: like,
    repost_count: repost,
    reply_count: replyCount,
    quote_count: quote,
    view_count: view,
    topic,
    hot_score: hotScore(
      { like, repost, reply: replyCount, quote, view: view ?? 0 },
      tweet.created_at,
      now,
    ),
    fetched_at: now.toISOString(),
  };
}

export function mapTweetBatch(payload, { topic, now = new Date() } = {}) {
  if (!topic || !String(topic).trim()) {
    throw new Error('缺少 topic');
  }

  const { tweets, users } = readTweetBatch(payload);
  const usersById = new Map();
  for (const user of users) {
    if (user?.id != null) usersById.set(String(user.id), user);
  }

  const byId = new Map();
  const skipped = [];
  for (const tweet of tweets) {
    const row = mapTweet(tweet, usersById, String(topic).trim(), now);
    if (!row) {
      skipped.push(tweet?.id == null ? null : String(tweet.id));
      continue;
    }
    byId.set(row.id, row);
  }

  return { rows: [...byId.values()], skipped };
}
