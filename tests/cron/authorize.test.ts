import { describe, expect, it } from 'vitest';
import { isCronRequestAuthorized } from '@/lib/cron/authorize';

function headers(values: Record<string, string>) {
  return {
    get(name: string) {
      return values[name.toLowerCase()] ?? null;
    },
  };
}

describe('isCronRequestAuthorized', () => {
  it('accepts a bearer secret and a raw secret', () => {
    const env = { cronSecret: 'top-secret', nodeEnv: 'production' };

    expect(isCronRequestAuthorized(headers({ authorization: 'Bearer top-secret' }), env)).toBe(true);
    expect(isCronRequestAuthorized(headers({ authorization: 'top-secret' }), env)).toBe(true);
  });

  it('does not let x-vercel-cron bypass a configured secret', () => {
    const env = { cronSecret: 'top-secret', nodeEnv: 'production' };

    expect(isCronRequestAuthorized(headers({ 'x-vercel-cron': '1' }), env)).toBe(false);
    expect(isCronRequestAuthorized(headers({
      'x-vercel-cron': '1',
      authorization: 'Bearer wrong',
    }), env)).toBe(false);
  });

  it('rejects production when the secret is missing, even with the cron header', () => {
    const env = { nodeEnv: 'production' };

    expect(isCronRequestAuthorized(headers({}), env)).toBe(false);
    expect(isCronRequestAuthorized(headers({ 'x-vercel-cron': '1' }), env)).toBe(false);
  });

  it('allows local runs without a secret', () => {
    expect(isCronRequestAuthorized(headers({}), { nodeEnv: 'development' })).toBe(true);
  });

  it('trims the configured secret', () => {
    expect(isCronRequestAuthorized(
      headers({ authorization: 'Bearer top-secret' }),
      { cronSecret: '  top-secret  ', nodeEnv: 'production' },
    )).toBe(true);
  });
});
