export const COMMENT_PAGE_SIZE = 50;

export function readCommentOffset(value: string | null) {
  if (!value || !/^\d+$/.test(value)) return 0;

  const offset = Number(value);
  if (!Number.isSafeInteger(offset)) return 0;

  return Math.min(offset, 10_000);
}
