import { NextResponse } from 'next/server';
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

  const { searchParams } = new URL(request.url);
  const dryRun = searchParams.get('dryRun') === '1';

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
