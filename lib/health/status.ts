export type SupabaseReachability = 'up' | 'down' | 'unconfigured';

export async function supabaseReachability(
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch,
): Promise<SupabaseReachability> {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return 'unconfigured';

  try {
    const response = await fetchImpl(new URL('/auth/v1/health', url), {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
      },
      cache: 'no-store',
      signal: AbortSignal.timeout(2000),
    });
    return response.status < 500 ? 'up' : 'down';
  } catch {
    return 'down';
  }
}
