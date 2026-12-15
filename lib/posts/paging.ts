export const POST_PAGE_SIZE = 20;

export function postRange(offset: number) {
  const from = Math.max(0, offset);
  return { from, to: from + POST_PAGE_SIZE - 1 };
}

export function morePostsRemain(
  offset: number,
  received: number,
  total: number | null,
  pageSize = POST_PAGE_SIZE,
) {
  if (typeof total === 'number') return offset + received < total;
  return received === pageSize;
}

export function readEmbeddedCommentCount(row: unknown) {
  if (!row || typeof row !== 'object') return 0;

  const comments = (row as { comments?: unknown }).comments;
  const entry = Array.isArray(comments) ? comments[0] : comments;
  if (!entry || typeof entry !== 'object') return 0;

  const count = (entry as { count?: unknown }).count;
  return typeof count === 'number' && Number.isFinite(count) && count >= 0 ? count : 0;
}
