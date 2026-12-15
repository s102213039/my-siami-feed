import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { allowCommentPost, allowPublicRead } from '@/lib/comments/rateLimit';

type Bucket = 'comment' | 'quote';

type RateLimitEnv = Record<string, string | undefined>;

type RpcResult = {
  data: unknown;
  error: { message: string } | null;
};

export function sharedRateLimitEnabled(env: RateLimitEnv = process.env) {
  return Boolean(env.SUPABASE_SERVICE_ROLE_KEY?.trim() && env.NEXT_PUBLIC_SUPABASE_URL?.trim());
}

export function rateLimitRpcArgs(bucket: string, key: string, limit: number) {
  return {
    p_bucket: bucket.slice(0, 40),
    p_subject: key.slice(0, 200),
    p_limit: limit,
  };
}

export function readRateLimitResult(result: RpcResult) {
  if (result.error || typeof result.data !== 'boolean') return null;
  return result.data;
}

export async function consumeSharedRateLimit(
  rpc: (name: string, args: Record<string, unknown>) => Promise<RpcResult>,
  bucket: string,
  key: string,
  limit: number,
) {
  const result = await rpc('consume_rate_limit', rateLimitRpcArgs(bucket, key, limit));
  return readRateLimitResult(result);
}

function serviceRoleClient(env: RateLimitEnv): SupabaseClient | null {
  const url = env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;

  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

async function querySharedLimit(
  bucket: string,
  key: string,
  limit: number,
  env: RateLimitEnv,
) {
  const client = serviceRoleClient(env);
  if (!client) return null;

  const result = await client.rpc('consume_rate_limit', rateLimitRpcArgs(bucket, key, limit));
  return readRateLimitResult(result);
}

export async function allowRateLimit(input: {
  bucket: Bucket;
  key: string;
  limit: number;
  now?: number;
  env?: RateLimitEnv;
  query?: (bucket: string, key: string, limit: number) => Promise<boolean | null>;
}) {
  const now = input.now ?? Date.now();
  const env = input.env ?? process.env;
  const local = input.bucket === 'comment' ? allowCommentPost : allowPublicRead;

  if (!sharedRateLimitEnabled(env)) return local(input.key, now);

  try {
    const query = input.query ?? ((bucket, key, limit) => querySharedLimit(bucket, key, limit, env));
    const allowed = await query(input.bucket, input.key, input.limit);
    if (allowed === null) return local(input.key, now);
    return allowed;
  } catch {
    return local(input.key, now);
  }
}
