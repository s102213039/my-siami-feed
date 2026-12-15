import { supabase } from '@/lib/supabase';
import { fetchXAiDigest } from './query.mjs';
import type { DigestQueryInput, XAiDigestResult } from './types';

export async function loadXAiDigest(
  input: DigestQueryInput = {},
): Promise<XAiDigestResult> {
  return (await fetchXAiDigest(supabase, input)) as XAiDigestResult;
}
