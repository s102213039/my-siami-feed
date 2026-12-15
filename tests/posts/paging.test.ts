import { describe, expect, it } from 'vitest';
import {
  POST_PAGE_SIZE,
  morePostsRemain,
  postRange,
  readEmbeddedCommentCount,
} from '@/lib/posts/paging';

describe('post paging', () => {
  it('pages 20 rows at a time', () => {
    expect(POST_PAGE_SIZE).toBe(20);
    expect(postRange(0)).toEqual({ from: 0, to: 19 });
    expect(postRange(20)).toEqual({ from: 20, to: 39 });
    expect(postRange(-4)).toEqual({ from: 0, to: 19 });
  });

  it('uses the exact total when Supabase returns one', () => {
    expect(morePostsRemain(0, 20, 21)).toBe(true);
    expect(morePostsRemain(20, 1, 21)).toBe(false);
    expect(morePostsRemain(0, 20, null)).toBe(true);
    expect(morePostsRemain(0, 2, null)).toBe(false);
  });

  it('reads an embedded comment count', () => {
    expect(readEmbeddedCommentCount({ comments: [{ count: 3 }] })).toBe(3);
    expect(readEmbeddedCommentCount({ comments: { count: 1 } })).toBe(1);
    expect(readEmbeddedCommentCount({ comments: [{ count: -1 }] })).toBe(0);
    expect(readEmbeddedCommentCount({})).toBe(0);
    expect(readEmbeddedCommentCount(null)).toBe(0);
  });
});
