import { cronQuerySchema } from '@/lib/api/schemas';
import { privateJson } from '@/lib/http/jsonResponse';
import { isCronRequestAuthorized } from '@/lib/cron/authorize';
import { runTaiwanStockNewsDigest } from '@/lib/news/taiwanStockNews';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function isAuthorized(request: Request) {
  return isCronRequestAuthorized(request.headers);
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return privateJson(
      { error: 'Unauthorized cron request or missing CRON_SECRET.' },
      401,
    );
  }

  const parsedQuery = cronQuerySchema.safeParse({
    dryRun: new URL(request.url).searchParams.get('dryRun'),
  });
  if (!parsedQuery.success) {
    return privateJson({ error: 'Invalid cron query' }, 400);
  }
  const { dryRun } = parsedQuery.data;

  try {
    const result = await runTaiwanStockNewsDigest(dryRun);
    return privateJson(result);
  } catch (error) {
    console.error('Taiwan stock news cron failed:', error);
    return privateJson({ error: 'Cron failed' }, 500);
  }
}
