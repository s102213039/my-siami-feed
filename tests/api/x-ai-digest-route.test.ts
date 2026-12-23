import { afterEach, describe, expect, it, vi } from 'vitest';

const { loadXAiDigest } = vi.hoisted(() => ({
  loadXAiDigest: vi.fn(),
}));

vi.mock('@/lib/x-ai-digest/loadDigest', () => ({
  loadXAiDigest: (input: unknown) => loadXAiDigest(input),
}));

const { GET, dynamic } = await import('@/app/api/x/ai-digest/route');

afterEach(() => {
  loadXAiDigest.mockReset();
});

describe('GET /api/x/ai-digest', () => {
  it('stays dynamic and forwards query params', async () => {
    expect(dynamic).toBe('force-dynamic');
    loadXAiDigest.mockResolvedValueOnce({
      ok: true,
      status: 'empty',
      httpStatus: 200,
      window: { mode: 'today' },
      topics: [],
      availableTopics: [],
      summary: { totalPosts: 0 },
      generatedAt: '2026-12-23T00:00:00.000Z',
    });

    const response = await GET(new Request('http://localhost/api/x/ai-digest?window=24h&topic=agents-coding&limit=3'));
    const body = await response.json();

    expect(loadXAiDigest).toHaveBeenCalledWith({
      window: '24h',
      date: null,
      topic: 'agents-coding',
      limit: '3',
    });
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(body.ok).toBe(true);
  });

  it('returns the loader status for invalid params', async () => {
    loadXAiDigest.mockResolvedValueOnce({
      ok: false,
      status: 'invalid_params',
      httpStatus: 400,
      window: null,
      topics: [],
      availableTopics: [],
      summary: { totalPosts: 0 },
      error: { code: 'INVALID_PARAMS', message: 'window 參數只支援 today 或 24h。' },
      generatedAt: '2026-12-23T00:00:00.000Z',
    });

    const response = await GET(new Request('http://localhost/api/x/ai-digest?window=weekly'));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error.code).toBe('INVALID_PARAMS');
  });

  it('returns a generic 502 envelope when the loader throws', async () => {
    loadXAiDigest.mockRejectedValueOnce(new Error('secret_token=should-not-leak'));

    const response = await GET(new Request('http://localhost/api/x/ai-digest'));
    const body = await response.json();

    expect(response.status).toBe(502);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(body.error).toEqual({
      code: 'FETCH_FAILED',
      message: '讀取 X 上 AI 討論重點時發生非預期錯誤，請稍後再試。',
    });
    expect(JSON.stringify(body)).not.toContain('should-not-leak');
  });
});
