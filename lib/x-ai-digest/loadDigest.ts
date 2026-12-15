import { createServerSupabaseClient } from '@/lib/supabase-server';
import { fetchXAiDigest } from './query.mjs';
import type { DigestQueryInput, XAiDigestResult } from './types';

export async function loadXAiDigest(
  input: DigestQueryInput = {},
): Promise<XAiDigestResult> {
  let client: ReturnType<typeof createServerSupabaseClient> | null = null;
  try {
    client = createServerSupabaseClient();
  } catch {
    client = null;
  }
  return (await fetchXAiDigest(client, input)) as XAiDigestResult;
}
