import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { resetCommentPostLimit } from '@/lib/comments/rateLimit';

vi.mock('@supabase/supabase-js', () => ({
  createClient: vi.fn(() => ({
    rpc: vi.fn(async () => ({ data: false, error: null })),
  })),
}));
import {
  allowRateLimit,
  consumeSharedRateLimit,
  rateLimitRpcArgs,
  readRateLimitResult,
  sharedRateLimitEnabled,
} from '@/lib/comments/sharedRateLimit';

describe('shared rate limit', () => {
  beforeEach(() => {
    resetCommentPostLimit();
  });

  it('stays on the local limiter until a service role is configured', async () => {
    expect(sharedRateLimitEnabled({
      SUPABASE_SERVICE_ROLE_KEY: '  ',
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    })).toBe(false);

    const now = 20_000;
    for (let attempt = 0; attempt < 5; attempt += 1) {
      expect(await allowRateLimit({
        bucket: 'comment',
        key: '203.0.113.8',
        limit: 5,
        now,
        env: {},
      })).toBe(true);
    }
    expect(await allowRateLimit({
      bucket: 'comment',
      key: '203.0.113.8',
      limit: 5,
      now,
      env: {},
    })).toBe(false);
  });

  it('uses the database result when the shared function answers', async () => {
    const env = {
      SUPABASE_SERVICE_ROLE_KEY: 'service-role',
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    };
    const query = vi.fn(async () => false);

    expect(await allowRateLimit({
      bucket: 'quote',
      key: '203.0.113.9',
      limit: 60,
      env,
      query,
    })).toBe(false);
    expect(query).toHaveBeenCalledWith('quote', '203.0.113.9', 60);
  });

  it('falls back to the local limiter when the shared call fails', async () => {
    const env = {
      SUPABASE_SERVICE_ROLE_KEY: 'service-role',
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    };

    expect(await allowRateLimit({
      bucket: 'quote',
      key: 'reader',
      limit: 60,
      now: 9_000,
      env,
      query: async () => null,
    })).toBe(true);

    expect(await allowRateLimit({
      bucket: 'comment',
      key: 'reader',
      limit: 5,
      now: 9_000,
      env,
      query: async () => {
        throw new Error('missing function');
      },
    })).toBe(true);
  });

  it('reads a boolean from the rpc payload and shortens the subject', async () => {
    expect(readRateLimitResult({ data: true, error: null })).toBe(true);
    expect(readRateLimitResult({ data: false, error: null })).toBe(false);
    expect(readRateLimitResult({ data: 1, error: null })).toBeNull();
    expect(readRateLimitResult({ data: true, error: { message: 'no' } })).toBeNull();

    const subject = 'x'.repeat(250);
    expect(rateLimitRpcArgs('comment', subject, 5).p_subject).toHaveLength(200);

    const rpc = vi.fn(async () => ({ data: true, error: null }));
    expect(await consumeSharedRateLimit(rpc, 'comment', subject, 5)).toBe(true);
    expect(rpc).toHaveBeenCalledWith('consume_rate_limit', rateLimitRpcArgs('comment', subject, 5));
  });

  it('calls the service role client and falls back when the rpc errors', async () => {
    const env = {
      SUPABASE_SERVICE_ROLE_KEY: 'service-role',
      NEXT_PUBLIC_SUPABASE_URL: 'https://example.supabase.co',
    };
    const rpc = vi.fn(async () => ({ data: null, error: { message: 'missing function' } }));
    vi.mocked(createClient).mockReturnValue({ rpc } as never);

    expect(await allowRateLimit({
      bucket: 'quote',
      key: '203.0.113.10',
      limit: 60,
      now: 11_000,
      env,
    })).toBe(true);
    expect(createClient).toHaveBeenCalledWith(
      'https://example.supabase.co',
      'service-role',
      expect.objectContaining({ auth: expect.any(Object) }),
    );
    expect(rpc).toHaveBeenCalledWith(
      'consume_rate_limit',
      rateLimitRpcArgs('quote', '203.0.113.10', 60),
    );
  });
});
