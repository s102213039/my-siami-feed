import { cronQuerySchema } from '@/lib/api/schemas';
import { apiError, privateJson } from '@/lib/http/jsonResponse';
import { isCronRequestAuthorized } from '@/lib/cron/authorize';
import { runTaiwanStockNewsDigest } from '@/lib/news/taiwanStockNews';

// Writes posts. A cached response would skip the digest or replay it.
export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function isAuthorized(request: Request) {
  return isCronRequestAuthorized(request.headers);
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return apiError(
      'GET /api/cron/taiwan-stock-news',
      'UNAUTHORIZED',
      'Unauthorized cron request or missing CRON_SECRET.',
      401,
    );
  }

  const parsedQuery = cronQuerySchema.safeParse({
    dryRun: new URL(request.url).searchParams.get('dryRun'),
  });
  if (!parsedQuery.success) {
    return apiError('GET /api/cron/taiwan-stock-news', 'VALIDATION', 'Invalid cron query', 400);
  }
  const { dryRun } = parsedQuery.data;

  try {
    const result = await runTaiwanStockNewsDigest(dryRun);
    return privateJson(result);
  } catch (error) {
    return apiError('GET /api/cron/taiwan-stock-news', 'CRON_FAILED', 'Cron failed', 500, {
      detail: error,
    });
  }
}
