import { describe, expect, it } from 'vitest';
import { dedupePosts, mapDbPost } from '@/lib/x/mapDbPost';

describe('mapDbPost', () => {
  it('maps a database x_posts row and normalizes fields', () => {
    const post = mapDbPost({
      id: '123',
      kind: 'post',
      parent_id: null,
      author_username: 'alice',
      author_name: 'Alice',
      author_avatar_url: 'https://example.com/a.png',
      text: 'hello x',
      url: 'https://x.com/alice/status/123',
      created_at: '2026-12-15T01:00:00Z',
      like_count: '12',
      repost_count: 3,
      reply_count: 1,
      quote_count: 0,
      view_count: '456',
      topic: 'ai-latest',
      hot_score: 9.5,
      fetched_at: '2026-12-15T01:05:00Z',
    });

    expect(post).toEqual({
      id: '123',
      kind: 'post',
      parent_id: null,
      author_username: 'alice',
      author_name: 'Alice',
      author_avatar_url: 'https://example.com/a.png',
      text: 'hello x',
      url: 'https://x.com/alice/status/123',
      created_at: '2026-12-15T01:00:00Z',
      like_count: 12,
      repost_count: 3,
      reply_count: 1,
      quote_count: 0,
      view_count: 456,
      topic: 'ai-latest',
      hot_score: 9.5,
      fetched_at: '2026-12-15T01:05:00Z',
    });
  });

  it('handles reply rows, missing optional strings, and invalid numbers', () => {
    const reply = mapDbPost({
      kind: 'reply',
      parent_id: 'parent-1',
      like_count: 'not-a-number',
      repost_count: undefined,
      view_count: '',
      hot_score: Number.NaN,
    });

    expect(reply).toEqual({
      id: '',
      kind: 'reply',
      parent_id: 'parent-1',
      author_username: null,
      author_name: null,
      author_avatar_url: null,
      text: '',
      url: null,
      created_at: null,
      like_count: 0,
      repost_count: 0,
      reply_count: 0,
      quote_count: 0,
      view_count: null,
      topic: null,
      hot_score: null,
      fetched_at: null,
    });
  });
});

describe('dedupePosts', () => {
  it('removes duplicate posts by id while preserving order', () => {
    const first = mapDbPost({ id: 'a', text: 'first' });
    const dup = mapDbPost({ id: 'a', text: 'second' });
    const third = mapDbPost({ id: 'b', text: 'third' });

    expect(dedupePosts([first, dup, third])).toEqual([first, third]);
  });
});
