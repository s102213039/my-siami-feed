import { describe, expect, it } from 'vitest';
import {
  COMMENT_PAGE_SIZE,
  displayCommentCount,
  readCommentOffset,
  resolveCommentCount,
} from '@/lib/comments/paging';

describe('readCommentOffset', () => {
  it('defaults blank or junk offsets to zero and caps the rest', () => {
    expect(COMMENT_PAGE_SIZE).toBe(50);
    expect(readCommentOffset(null)).toBe(0);
    expect(readCommentOffset('')).toBe(0);
    expect(readCommentOffset('nope')).toBe(0);
    expect(readCommentOffset('12')).toBe(12);
    expect(readCommentOffset('999999')).toBe(10_000);
    expect(readCommentOffset('9'.repeat(20))).toBe(0);
  });

  it('keeps the stored total when a comment page still has more rows', () => {
    expect(resolveCommentCount({ stored: 80, loaded: 50, hasMore: true })).toBe(80);
    expect(resolveCommentCount({ stored: 12, loaded: 50, hasMore: true })).toBe(50);
    expect(resolveCommentCount({ stored: 80, loaded: 50, hasMore: false })).toBe(50);
    expect(resolveCommentCount({ loaded: 3, hasMore: false })).toBe(3);
    expect(resolveCommentCount({ stored: -1, loaded: Number.NaN, hasMore: true })).toBe(0);
  });

  it('shows the larger of the stored total and the loaded rows', () => {
    expect(displayCommentCount(80, 50)).toBe(80);
    expect(displayCommentCount(undefined, 4)).toBe(4);
    expect(displayCommentCount(2, undefined)).toBe(2);
  });
});
