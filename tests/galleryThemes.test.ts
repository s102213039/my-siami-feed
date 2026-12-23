import { describe, expect, it } from 'vitest';
import { GALLERY_THEMES } from '@/lib/galleryThemes';

describe('gallery themes', () => {
  it('lists the public theme ids used by the gallery', () => {
    expect(GALLERY_THEMES).toContain('dark');
    expect(GALLERY_THEMES).toContain('contrast');
    expect(new Set(GALLERY_THEMES).size).toBe(GALLERY_THEMES.length);
  });
});
