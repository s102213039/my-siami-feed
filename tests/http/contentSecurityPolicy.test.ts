import { describe, expect, it } from 'vitest';
import { buildContentSecurityPolicy } from '@/lib/http/contentSecurityPolicy';

describe('content security policy', () => {
  it('uses a nonce instead of unsafe-inline for scripts', () => {
    const policy = buildContentSecurityPolicy({
      nonce: 'abc123',
      isProduction: true,
    });

    expect(policy).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(policy.split(';').find((part) => part.trim().startsWith('script-src'))).not.toContain('unsafe-inline');
    expect(policy).not.toContain('unsafe-eval');
    expect(policy).not.toContain('127.0.0.1');
    expect(policy).toContain('wss://*.supabase.co');
    expect(policy).toContain("style-src 'self' 'nonce-abc123'");
    expect(policy).not.toContain('unsafe-inline');
  });

  it('keeps eval and local sockets for the dev server', () => {
    const policy = buildContentSecurityPolicy({
      nonce: 'dev',
      isProduction: false,
    });

    expect(policy).toContain("'unsafe-eval'");
    expect(policy).toContain('ws://127.0.0.1:*');
    expect(policy.split(';').find((part) => part.trim().startsWith('script-src'))).not.toContain('unsafe-inline');
    const styleSrc = policy.split(';').find((part) => part.trim().startsWith('style-src'));
    expect(styleSrc?.trim()).toBe("style-src 'self' 'unsafe-inline'");
  });
});
