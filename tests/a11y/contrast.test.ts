import { describe, expect, it } from 'vitest';
import { getContrastingTextColor } from '@/lib/a11y/contrast';

describe('getContrastingTextColor', () => {
  it('returns dark or white text based on 6-digit hex background contrast', () => {
    expect(getContrastingTextColor('#080604')).toBe('#ffffff');
    expect(getContrastingTextColor('#ffffff')).toBe('#080604');
    expect(getContrastingTextColor('#ff7447')).toBe('#080604');
    expect(getContrastingTextColor('#1e3a8a')).toBe('#ffffff');
  });

  it('supports 3-digit shorthand hex colors', () => {
    expect(getContrastingTextColor('#fff')).toBe('#080604');
    expect(getContrastingTextColor('#000')).toBe('#ffffff');
  });

  it('handles surrounding whitespace and missing # prefix', () => {
    expect(getContrastingTextColor('  ff7447  ')).toBe('#080604');
  });

  it('falls back to slate background for empty or invalid colors', () => {
    expect(getContrastingTextColor('')).toBe('#080604');
    expect(getContrastingTextColor('#zzzzzz')).toBe('#080604');
  });
});
