export const COMMENT_PAGE_SIZE = 50;

export function readCommentOffset(value: string | null) {
  if (!value || !/^\d+$/.test(value)) return 0;

  const offset = Number(value);
  if (!Number.isSafeInteger(offset)) return 0;

  return Math.min(offset, 10_000);
}

function asCount(value: number | undefined) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : 0;
}

export function resolveCommentCount(input: {
  stored?: number;
  loaded: number;
  hasMore: boolean;
}) {
  const loaded = asCount(input.loaded);
  if (!input.hasMore) return loaded;
  return Math.max(asCount(input.stored), loaded);
}

export function displayCommentCount(stored: number | undefined, loaded: number | undefined) {
  return Math.max(asCount(stored), asCount(loaded));
}
