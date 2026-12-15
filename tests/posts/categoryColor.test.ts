import { describe, expect, it } from 'vitest';
import { categoryBorderClass } from '@/lib/posts/categoryColor';

describe('categoryBorderClass', () => {
  it('maps the known palette and ignores unknown colors', () => {
    expect(categoryBorderClass(' #FF7447 ')).toBe('border-[#ff7447]');
    expect(categoryBorderClass('#88c0d0')).toBe('border-[#88c0d0]');
    expect(categoryBorderClass('#94a3b8')).toBe('border-[#94a3b8]');
    expect(categoryBorderClass('#123456')).toBe('border-[#94a3b8]');
    expect(categoryBorderClass('')).toBe('border-[#94a3b8]');
  });
});
