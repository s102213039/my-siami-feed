import { afterEach, describe, expect, it, vi } from 'vitest';

const { createServerSupabaseClient } = vi.hoisted(() => ({
  createServerSupabaseClient: vi.fn(),
}));

vi.mock('@/lib/supabase-server', () => ({
  createServerSupabaseClient: () => createServerSupabaseClient(),
}));

const { loadXAiDigest } = await import('@/lib/x-ai-digest/loadDigest');

afterEach(() => {
  createServerSupabaseClient.mockReset();
});

describe('loadXAiDigest', () => {
  it('returns a client-unavailable error when the server client cannot be created', async () => {
    createServerSupabaseClient.mockImplementation(() => {
      throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY');
    });

    const result = await loadXAiDigest({ window: 'today' });

    expect(result.ok).toBe(false);
    expect(result.httpStatus).toBe(502);
    expect(result.error?.code).toBe('CLIENT_UNAVAILABLE');
  });

  it('reads posts through the server client and aggregates an empty window', async () => {
    const limit = vi.fn(async () => ({ data: [], error: null }));
    const builder: {
      select: () => typeof builder;
      eq: () => typeof builder;
      gte: () => typeof builder;
      lt: () => typeof builder;
      lte: () => typeof builder;
      order: () => typeof builder;
      limit: typeof limit;
    } = {
      select: () => builder,
      eq: () => builder,
      gte: () => builder,
      lt: () => builder,
      lte: () => builder,
      order: () => builder,
      limit,
    };
    createServerSupabaseClient.mockReturnValue({
      from: () => builder,
    });

    const result = await loadXAiDigest({ window: 'today' });

    expect(createServerSupabaseClient).toHaveBeenCalled();
    expect(limit).toHaveBeenCalled();
    expect(result.httpStatus).toBe(200);
    expect(result.summary.totalPosts).toBe(0);
  });
});
