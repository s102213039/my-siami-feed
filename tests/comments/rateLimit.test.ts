import { beforeEach, describe, expect, it } from 'vitest';
import { allowCommentPost, resetCommentPostLimit } from '@/lib/comments/rateLimit';

describe('allowCommentPost', () => {
  beforeEach(() => {
    resetCommentPostLimit();
  });

  it('allows five posts per minute and then waits', () => {
    const now = 1_000_000;

    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(allowCommentPost('203.0.113.8', now)).toBe(true);
    }

    expect(allowCommentPost('203.0.113.8', now)).toBe(false);
    expect(allowCommentPost('203.0.113.9', now)).toBe(true);
    expect(allowCommentPost('203.0.113.8', now + 60_000)).toBe(true);
  });
});
