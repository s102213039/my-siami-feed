import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resetCommentPostLimit } from '@/lib/comments/rateLimit';

const { from, fetchMarketQuote } = vi.hoisted(() => ({
  from: vi.fn(),
  fetchMarketQuote: vi.fn(async () => undefined),
}));

vi.mock('@/lib/supabase-server', () => ({
  createServerSupabaseClient: () => ({ from }),
}));

vi.mock('@/lib/ai/commentReply', () => ({
  fetchMarketQuote,
  generateCommentReply: vi.fn(async () => '測試回覆'),
}));

const { GET, POST, dynamic } = await import('@/app/api/comments/route');

const postId = '3f1bd4fe-4149-4096-8031-510b32932d1e';

function comment(id = '11111111-1111-4111-8111-111111111111') {
  return {
    id,
    post_id: postId,
    author_name: '訪客',
    body: '你好',
    ai_reply: '回覆',
    created_at: '2026-12-15T02:00:00Z',
  };
}

function postRow() {
  return {
    id: postId,
    title: '台積電',
    summary: '摘要',
    type: 'news',
    created_at: '2026-12-15T01:00:00Z',
    categories: { name: '金融', color_code: '#ff7447' },
  };
}

function commentsQuery(result: { data: unknown; error: unknown }) {
  return {
    select: () => ({
      eq: () => ({
        order: () => ({
          range: async () => result,
        }),
      }),
    }),
    insert: () => ({
      select: () => ({
        single: async () => result,
      }),
    }),
  };
}

describe('comments route', () => {
  beforeEach(() => {
    resetCommentPostLimit();
    from.mockReset();
  });

  it('rejects a missing post id and a short comment', async () => {
    const missing = await GET(new Request('http://localhost/api/comments'));
    expect(missing.status).toBe(400);

    const short = await POST(new Request('http://localhost/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ postId, body: 'a' }),
    }));
    expect(short.status).toBe(400);
  });

  it('returns a page of comments and drops malformed rows', async () => {
    from.mockImplementation(() => commentsQuery({
      data: [comment(), { id: 'bad' }, ...Array.from({ length: 50 }, (_, index) => comment(
        `22222222-2222-4222-8222-${String(index).padStart(12, '0')}`,
      ))],
      error: null,
    }));

    const response = await GET(new Request(`http://localhost/api/comments?postId=${postId}&offset=0`));
    const body = await response.json() as { comments: unknown[]; hasMore: boolean };

    expect(dynamic).toBe('force-dynamic');
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(body.comments).toHaveLength(50);
    expect(body.hasMore).toBe(true);
  });

  it('hides database errors on the list', async () => {
    from.mockImplementation(() => commentsQuery({ data: null, error: { message: 'db down' } }));

    const response = await GET(new Request(`http://localhost/api/comments?postId=${postId}`));
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({
      error: { code: 'COMMENT_LIST_FAILED', message: 'Failed to load comments' },
    });
  });

  it('saves a comment and reports a missing post', async () => {
    from.mockImplementation((table: string) => {
      if (table === 'posts') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: postRow(), error: null }),
            }),
          }),
        };
      }

      return commentsQuery({ data: comment(), error: null });
    });

    const saved = await POST(new Request('http://localhost/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.10' },
      body: JSON.stringify({ postId, authorName: 'Yan', body: '這則新聞呢' }),
    }));
    expect(saved.status).toBe(201);

    from.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          single: async () => ({ data: null, error: { code: 'PGRST116', message: '0 rows' } }),
        }),
      }),
    }));

    const missing = await POST(new Request('http://localhost/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.11' },
      body: JSON.stringify({ postId, body: '找不到文章' }),
    }));
    expect(missing.status).toBe(404);
  });

  it('returns 500 when insert fails and 429 after the limit', async () => {
    from.mockImplementation((table: string) => {
      if (table === 'posts') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: postRow(), error: null }),
            }),
          }),
        };
      }

      return commentsQuery({ data: null, error: { message: 'insert failed' } });
    });

    const failed = await POST(new Request('http://localhost/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.12' },
      body: JSON.stringify({ postId, body: '寫入失敗' }),
    }));
    expect(failed.status).toBe(500);

    from.mockImplementation((table: string) => {
      if (table === 'posts') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: postRow(), error: null }),
            }),
          }),
        };
      }

      return commentsQuery({ data: comment(), error: null });
    });

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const response = await POST(new Request('http://localhost/api/comments', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.13' },
        body: JSON.stringify({ postId, body: `留言 ${attempt}` }),
      }));
      expect(response.status).toBe(201);
    }

    const limited = await POST(new Request('http://localhost/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.13' },
      body: JSON.stringify({ postId, body: '太多了' }),
    }));
    expect(limited.status).toBe(429);
  });

  it('returns 404 when the stored post cannot be formatted', async () => {
    from.mockImplementation((table: string) => {
      if (table === 'posts') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: { id: postId }, error: null }),
            }),
          }),
        };
      }

      return commentsQuery({ data: comment(), error: null });
    });

    const response = await POST(new Request('http://localhost/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.40' },
      body: JSON.stringify({ postId, body: '格式不對' }),
    }));
    expect(response.status).toBe(404);
  });

  it('covers empty lists, bad JSON, address headers, and a failed quote lookup', async () => {
    from.mockImplementation(() => commentsQuery({ data: null, error: null }));
    const empty = await GET(new Request(`http://localhost/api/comments?postId=${postId}`));
    expect(empty.status).toBe(200);
    expect(await empty.json()).toEqual({ comments: [], hasMore: false });

    const broken = await POST(new Request('http://localhost/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{',
    }));
    expect(broken.status).toBe(400);

    const plain = await POST(new Request('http://localhost/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: JSON.stringify({ postId, body: '這則新聞呢' }),
    }));
    expect(plain.status).toBe(415);

    from.mockImplementation((table: string) => {
      if (table === 'posts') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: postRow(), error: null }),
            }),
          }),
        };
      }
      return commentsQuery({ data: comment(), error: null });
    });

    const byRealIp = await POST(new Request('http://localhost/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-real-ip': '203.0.113.20' },
      body: JSON.stringify({ postId, body: '這則新聞呢' }),
    }));
    expect(byRealIp.status).toBe(201);

    const unknownCaller = await POST(new Request('http://localhost/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ postId, body: '這則新聞呢' }),
    }));
    expect(unknownCaller.status).toBe(201);

    from.mockImplementation(() => ({
      select: () => ({
        eq: () => ({
          single: async () => ({ data: null, error: { code: 'XX', message: 'db' } }),
        }),
      }),
    }));
    const lookupFailed = await POST(new Request('http://localhost/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.77' },
      body: JSON.stringify({ postId, body: '寫入前失敗' }),
    }));
    expect(lookupFailed.status).toBe(500);

    fetchMarketQuote.mockRejectedValueOnce(new Error('yahoo down'));
    from.mockImplementation((table: string) => {
      if (table === 'posts') {
        return {
          select: () => ({
            eq: () => ({
              single: async () => ({ data: postRow(), error: null }),
            }),
          }),
        };
      }
      return commentsQuery({ data: comment(), error: null });
    });
    const savedAnyway = await POST(new Request('http://localhost/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-forwarded-for': '203.0.113.78' },
      body: JSON.stringify({ postId, body: '台積電股價多少' }),
    }));
    expect(savedAnyway.status).toBe(201);
  });
});
