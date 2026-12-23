import { describe, expect, it } from 'vitest';
import { formatCategoryRow, formatPostRow, isComment } from '@/lib/posts/rows';

describe('row guards', () => {
  it('formats a post and reads the first joined category', () => {
    const post = formatPostRow({
      id: 'p1',
      title: '台積電',
      summary: null,
      type: 'news',
      created_at: '2026-12-15T00:00:00Z',
      categories: [{ name: '金融', slug: 'finance', color_code: '#ff7447' }],
      source_url: 'https://example.com',
    });

    expect(post).toMatchObject({
      id: 'p1',
      summary: '',
      category_name: '金融',
      category_slug: 'finance',
      category_color: '#ff7447',
      source_url: 'https://example.com',
    });
  });

  it('drops rows that are not posts', () => {
    expect(formatPostRow({ id: 'p1', title: '缺欄位' })).toBeUndefined();
    expect(formatPostRow(null)).toBeUndefined();
    expect(formatPostRow({
      id: 'p1',
      title: '壞時間',
      type: 'news',
      created_at: 'not-a-date',
    })).toBeUndefined();
  });

  it('uses the uncategorized fallback', () => {
    const post = formatPostRow({
      id: 'p2',
      title: '無分類',
      type: 'message',
      created_at: '2026-12-15T00:00:00Z',
      categories: null,
    });

    expect(post?.category_name).toBe('未分類');
    expect(post?.category_color).toBe('#94a3b8');
  });

  it('formats a category and checks comments', () => {
    expect(formatCategoryRow({
      id: 'c1',
      name: '金融',
      slug: 'finance',
      color_code: '#fff',
    })).toMatchObject({ slug: 'finance' });
    expect(formatCategoryRow({ id: 'c1' })).toBeUndefined();
    expect(formatCategoryRow({
      id: 'c2',
      name: '金融',
      slug: 'finance',
    })?.color_code).toBe('#94a3b8');
    expect(formatPostRow({
      id: 'p3',
      title: '有圖',
      type: 'news',
      created_at: '2026-12-15T00:00:00Z',
      content: '內文',
      image_url: 'https://example.com/a.png',
      categories: [{ name: '', slug: '', color_code: '' }],
    })).toMatchObject({
      content: '內文',
      image_url: 'https://example.com/a.png',
      category_name: '未分類',
      category_slug: undefined,
    });

    expect(isComment({
      id: 'c',
      post_id: 'p',
      author_name: '匿名訪客',
      body: '請問',
      ai_reply: '好的',
      created_at: '2026-12-15T00:00:00Z',
    })).toBe(true);
    expect(isComment({ id: 'c', body: '缺欄位' })).toBe(false);
    expect(isComment(null)).toBe(false);
    expect(formatCategoryRow(null)).toBeUndefined();
    expect(formatPostRow({
      id: 'p4',
      title: '壞型別',
      type: 'other',
      created_at: '2026-12-15T00:00:00Z',
    })).toBeUndefined();
  });
});
