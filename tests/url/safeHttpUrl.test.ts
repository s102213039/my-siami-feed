import { describe, expect, it } from 'vitest';
import { safeHttpUrl } from '@/lib/url/safeHttpUrl';

describe('safeHttpUrl', () => {
  it('keeps http and https urls', () => {
    expect(safeHttpUrl('https://example.com/news?id=1')).toBe('https://example.com/news?id=1');
    expect(safeHttpUrl('http://example.com')).toBe('http://example.com/');
  });

  it('drops javascript and empty values', () => {
    expect(safeHttpUrl('javascript:alert(1)')).toBeUndefined();
    expect(safeHttpUrl('http://[')).toBeUndefined();
    expect(safeHttpUrl('')).toBeUndefined();
    expect(safeHttpUrl(undefined)).toBeUndefined();
  });
});
