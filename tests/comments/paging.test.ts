import { describe, expect, it } from 'vitest';
import { COMMENT_PAGE_SIZE, readCommentOffset } from '@/lib/comments/paging';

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
});
