import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import { getSupabase, resetSupabaseClient } from '@/lib/supabase';

describe('supabase clients', () => {
  beforeEach(() => {
    resetSupabaseClient();
    vi.unstubAllEnvs();
  });

  it('refuses to build a client without the public env', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', '');

    expect(() => getSupabase()).toThrow(/Missing NEXT_PUBLIC_SUPABASE_URL/);
    expect(() => createServerSupabaseClient()).toThrow(/Missing NEXT_PUBLIC_SUPABASE_URL/);
  });

  it('reuses the browser client and can build a server client', () => {
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_ANON_KEY', 'anon-key');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-key');

    const browser = getSupabase();
    expect(getSupabase()).toBe(browser);
    expect(createServerSupabaseClient()).toHaveProperty('from');
  });
});
