import packageJson from '../../../package.json';
import { supabaseReachability } from '@/lib/health/status';
import { privateJson } from '@/lib/http/jsonResponse';

export const dynamic = 'force-dynamic';

const failure = {
  unconfigured: {
    code: 'SUPABASE_UNCONFIGURED',
    message: 'Supabase is not configured',
  },
  down: {
    code: 'SUPABASE_UNREACHABLE',
    message: 'Supabase is unreachable',
  },
} as const;

export async function GET() {
  const supabase = await supabaseReachability();
  const ok = supabase === 'up';

  return privateJson({
    ok,
    version: packageJson.version,
    buildTime: process.env.APP_BUILD_TIME || null,
    supabase,
    ...(ok ? {} : { error: failure[supabase] }),
  }, ok ? 200 : 503);
}
