import { describe, expect, it } from 'vitest';
import { cleanText } from '@/lib/text/cleanText';

describe('cleanText', () => {
  it('rejects non-strings', () => {
    expect(cleanText(null, 10)).toBe('');
    expect(cleanText(12, 10)).toBe('');
  });

  it('collapses whitespace and trims to the limit', () => {
    expect(cleanText('  hello   world \n news  ', 8)).toBe('hello wo');
  });
});
