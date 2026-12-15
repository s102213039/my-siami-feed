import { NextResponse } from 'next/server';
import { cronQuerySchema } from '@/lib/api/schemas';
import { isCronRequestAuthorized } from '@/lib/cron/authorize';
import { runTaiwanStockNewsDigest } from '@/lib/news/taiwanStockNews';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

function isAuthorized(request: Request) {
  return isCronRequestAuthorized(request.headers);
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json(
      { error: 'Unauthorized cron request or missing CRON_SECRET.' },
      { status: 401 }
    );
  }

  const parsedQuery = cronQuerySchema.safeParse({
    dryRun: new URL(request.url).searchParams.get('dryRun'),
  });
  if (!parsedQuery.success) {
    return NextResponse.json({ error: 'Invalid cron query' }, { status: 400 });
  }
  const { dryRun } = parsedQuery.data;

  try {
    const result = await runTaiwanStockNewsDigest(dryRun);
    return NextResponse.json(result);
  } catch (error) {
    console.error('Taiwan stock news cron failed:', error);
    return NextResponse.json(
      { error: 'Cron failed' },
      { status: 500 }
    );
  }
}
