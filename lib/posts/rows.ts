import type { Category, Comment, Post } from '@/lib/types';

function readCategory(value: unknown) {
  const entry = Array.isArray(value) ? value[0] : value;

  if (!entry || typeof entry !== 'object') {
    return { name: '未分類', color: '#94a3b8' };
  }

  const row = entry as Record<string, unknown>;

  return {
    name: typeof row.name === 'string' && row.name ? row.name : '未分類',
    slug: typeof row.slug === 'string' && row.slug ? row.slug : undefined,
    color: typeof row.color_code === 'string' && row.color_code ? row.color_code : '#94a3b8',
  };
}

export function formatPostRow(value: unknown): Post | undefined {
  if (!value || typeof value !== 'object') return undefined;

  const row = value as Record<string, unknown>;

  if (typeof row.id !== 'string' || typeof row.title !== 'string' || typeof row.created_at !== 'string') {
    return undefined;
  }

  if (Number.isNaN(Date.parse(row.created_at))) {
    return undefined;
  }

  if (row.type !== 'news' && row.type !== 'message') return undefined;

  const category = readCategory(row.categories);

  return {
    id: row.id,
    category_id: typeof row.category_id === 'string' ? row.category_id : undefined,
    category_slug: category.slug,
    title: row.title,
    summary: typeof row.summary === 'string' ? row.summary : '',
    content: typeof row.content === 'string' ? row.content : undefined,
    detail: typeof row.detail === 'string' ? row.detail : undefined,
    type: row.type,
    category_name: category.name,
    category_color: category.color,
    created_at: row.created_at,
    source_url: typeof row.source_url === 'string' ? row.source_url : undefined,
    image_url: typeof row.image_url === 'string' ? row.image_url : undefined,
  };
}

export function formatCategoryRow(value: unknown): Category | undefined {
  if (!value || typeof value !== 'object') return undefined;

  const row = value as Record<string, unknown>;

  if (typeof row.id !== 'string' || typeof row.name !== 'string' || typeof row.slug !== 'string') {
    return undefined;
  }

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    color_code: typeof row.color_code === 'string' ? row.color_code : '#94a3b8',
  };
}

export function isComment(value: unknown): value is Comment {
  if (!value || typeof value !== 'object') return false;

  const row = value as Record<string, unknown>;

  return typeof row.id === 'string'
    && typeof row.post_id === 'string'
    && typeof row.author_name === 'string'
    && typeof row.body === 'string'
    && typeof row.ai_reply === 'string'
    && typeof row.created_at === 'string';
}
