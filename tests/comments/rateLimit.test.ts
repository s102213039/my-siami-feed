import { beforeEach, describe, expect, it } from 'vitest';
import { allowCommentPost, allowPublicRead, resetCommentPostLimit } from '@/lib/comments/rateLimit';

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

  it('drops the oldest key after the map ceiling and limits public reads', () => {
    for (let index = 0; index < 501; index += 1) {
      expect(allowCommentPost(`key-${index}`, 5_000)).toBe(true);
    }
    expect(allowCommentPost('key-0', 5_000)).toBe(true);

    for (let attempt = 0; attempt < 60; attempt += 1) {
      expect(allowPublicRead('reader', 5_000)).toBe(true);
    }
    expect(allowPublicRead('reader', 5_000)).toBe(false);
  });

  it('does not evict an empty key that cannot be deleted', () => {
    const now = 8_000;
    expect(allowCommentPost('', now)).toBe(true);

    for (let index = 0; index < 500; index += 1) {
      allowCommentPost(`fresh-${index}`, now);
    }

    for (let attempt = 0; attempt < 4; attempt += 1) {
      expect(allowCommentPost('', now)).toBe(true);
    }
    expect(allowCommentPost('', now)).toBe(false);
  });
});
