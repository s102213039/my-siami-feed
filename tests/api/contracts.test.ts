import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET as getComments, POST as postComment } from '@/app/api/comments/route';
import { GET as getFetchNews } from '@/app/api/cron/fetch-news/route';
import { GET as getTaiwanNews } from '@/app/api/cron/taiwan-stock-news/route';
import { GET as getHealth } from '@/app/api/health/route';
import { GET as getQuotes } from '@/app/api/market-quotes/route';

function expectErrorEnvelope(body: unknown) {
  expect(body).toMatchObject({
    error: {
      code: expect.any(String),
      message: expect.any(String),
    },
  });
  const error = (body as { error: { code: string; message: string } }).error;
  expect(Object.keys(error).sort()).toEqual(['code', 'message']);
  expect(error.code.length).toBeGreaterThan(0);
  expect(error.message.length).toBeGreaterThan(0);
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('API error contracts', () => {
  it('rejects a comment list without postId', async () => {
    const response = await getComments(new Request('http://localhost/api/comments'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body).toEqual({
      error: { code: 'VALIDATION', message: 'postId is required' },
    });
    expectErrorEnvelope(body);
  });

  it('rejects a comment post that is not JSON', async () => {
    const response = await postComment(new Request('http://localhost/api/comments', {
      method: 'POST',
      headers: { 'content-type': 'text/plain' },
      body: 'hello',
    }));
    const body = await response.json();

    expect(response.status).toBe(415);
    expectErrorEnvelope(body);
  });

  it('rejects unknown market quote parameters', async () => {
    const response = await getQuotes(new Request('http://localhost/api/market-quotes?symbol=2330'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expectErrorEnvelope(body);
  });

  it('rejects cron calls that do not present the secret', async () => {
    vi.stubEnv('CRON_SECRET', 'top-secret');

    for (const getCron of [getTaiwanNews, getFetchNews]) {
      const response = await getCron(new Request('http://localhost/api/cron/taiwan-stock-news'));
      const body = await response.json();

      expect(response.status).toBe(401);
      expectErrorEnvelope(body);
      expect(response.headers.get('cache-control')).toContain('no-store');
    }
  });

  it('uses the same error object when health cannot reach Supabase', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');

    const response = await getHealth();
    const body = await response.json();

    expect(response.status).toBe(503);
    expectErrorEnvelope(body);
    expect(body).toMatchObject({
      ok: false,
      supabase: 'unconfigured',
    });
  });

  it('returns 200 without an error object when Supabase answers', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'public-anon-placeholder');
    vi.stubGlobal('fetch', vi.fn(async () => new Response(null, { status: 200 })));

    const response = await getHealth();
    const body = await response.json() as { ok: boolean; error?: unknown };

    expect(response.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.error).toBeUndefined();
    expect(JSON.stringify(body)).not.toContain('public-anon-placeholder');
  });
});
