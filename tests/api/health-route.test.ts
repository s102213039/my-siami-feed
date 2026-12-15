import { afterEach, describe, expect, it, vi } from 'vitest';
import { GET } from '@/app/api/health/route';

const key = 'anon-key-should-stay-private';
const url = 'https://example.supabase.co';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('GET /api/health', () => {
  it('reports an unconfigured database without the secret', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
    vi.stubEnv('APP_BUILD_TIME', '2026-12-15T00:00:00.000Z');

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(response.headers.get('cache-control')).toContain('no-store');
    expect(body).toEqual({
      ok: false,
      version: '0.1.0',
      buildTime: '2026-12-15T00:00:00.000Z',
      supabase: 'unconfigured',
      error: { code: 'SUPABASE_UNCONFIGURED', message: 'Supabase is not configured' },
    });
    expect(JSON.stringify(body)).not.toContain(key);

    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', url);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');
    const missingKey = await GET();
    expect((await missingKey.json()).supabase).toBe('unconfigured');
  });

  it('says up when Supabase answers, including a non-500 status', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', url);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', key);
    vi.stubEnv('APP_BUILD_TIME', '');
    const fetchImpl = vi.fn(async () => new Response(null, { status: 401 }));
    vi.stubGlobal('fetch', fetchImpl);

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.ok).toBe(true);
    expect(body.supabase).toBe('up');
    expect(body.buildTime).toBeNull();
    expect(body.error).toBeUndefined();
    expect(JSON.stringify(body)).not.toContain(key);
    expect(JSON.stringify(body)).not.toContain(url);
    expect(fetchImpl).toHaveBeenCalledWith(
      new URL('/auth/v1/health', url),
      expect.objectContaining({ cache: 'no-store' }),
    );
  });

  it('says down when the health request fails or returns 500', async () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', url);
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', key);
    vi.stubGlobal('fetch', vi.fn(async () => {
      throw new Error(`connect ${url} with ${key}`);
    }));

    const failed = await GET();
    const failedBody = await failed.json();
    expect(failed.status).toBe(503);
    expect(failedBody).toMatchObject({
      ok: false,
      supabase: 'down',
      error: { code: 'SUPABASE_UNREACHABLE', message: 'Supabase is unreachable' },
    });
    expect(JSON.stringify(failedBody)).not.toContain(key);

    vi.stubGlobal('fetch', vi.fn(async () => new Response('nope', { status: 500 })));
    const serverError = await GET();
    expect((await serverError.json()).supabase).toBe('down');

    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'not a url');
    const badUrl = await GET();
    expect((await badUrl.json()).supabase).toBe('down');
  });
});
