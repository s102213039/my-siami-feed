import { describe, expect, it } from 'vitest';
import { isUuid } from '@/lib/text/isUuid';

describe('isUuid', () => {
  it('accepts a canonical uuid and rejects other ids', () => {
    expect(isUuid('3f1bd4fe-4149-4096-8031-510b32932d1e')).toBe(true);
    expect(isUuid('3F1BD4FE-4149-4096-8031-510B32932D1E')).toBe(true);
    expect(isUuid('not-a-uuid')).toBe(false);
    expect(isUuid('')).toBe(false);
  });
});
