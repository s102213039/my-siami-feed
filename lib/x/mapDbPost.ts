import type { XPost } from '@/lib/types';

function asCount(value: unknown) {
  const number = Number(value ?? 0);
  return Number.isFinite(number) ? number : 0;
}

function asOptionalNumber(value: unknown) {
  if (value == null || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function mapDbPost(row: Record<string, unknown>): XPost {
  return {
    id: String(row.id ?? ''),
    kind: row.kind === 'reply' ? 'reply' : 'post',
    parent_id: row.parent_id ? String(row.parent_id) : null,
    author_username: row.author_username ? String(row.author_username) : null,
    author_name: row.author_name ? String(row.author_name) : null,
    author_avatar_url: row.author_avatar_url ? String(row.author_avatar_url) : null,
    text: String(row.text ?? ''),
    url: row.url ? String(row.url) : null,
    created_at: row.created_at ? String(row.created_at) : null,
    like_count: asCount(row.like_count),
    repost_count: asCount(row.repost_count),
    reply_count: asCount(row.reply_count),
    quote_count: asCount(row.quote_count),
    view_count: asOptionalNumber(row.view_count),
    topic: row.topic ? String(row.topic) : null,
    hot_score: asOptionalNumber(row.hot_score),
    fetched_at: row.fetched_at ? String(row.fetched_at) : null,
  };
}

export function dedupePosts(posts: XPost[]) {
  const seen = new Set<string>();
  return posts.filter((post) => {
    if (seen.has(post.id)) return false;
    seen.add(post.id);
    return true;
  });
}
