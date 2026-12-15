import { describe, expect, it } from 'vitest';
import { clientAddress } from '@/lib/http/clientAddress';

function headers(values: Record<string, string>) {
  return {
    get(name: string) {
      return values[name.toLowerCase()] ?? null;
    },
  };
}

describe('clientAddress', () => {
  it('prefers the platform address over a client-supplied forwarded list', () => {
    expect(clientAddress(headers({
      'x-forwarded-for': '203.0.113.1, 198.51.100.2',
      'x-real-ip': '198.51.100.2',
    }))).toBe('198.51.100.2');

    expect(clientAddress(headers({
      'x-forwarded-for': '203.0.113.1',
      'x-vercel-forwarded-for': '198.51.100.8',
    }))).toBe('198.51.100.8');

    expect(clientAddress(headers({
      'x-forwarded-for': '203.0.113.1, 198.51.100.9',
    }))).toBe('198.51.100.9');

    expect(clientAddress(headers({}))).toBe('unknown');
  });
});