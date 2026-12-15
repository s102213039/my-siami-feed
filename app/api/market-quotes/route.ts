import { NextResponse } from 'next/server';
import { marketQuoteQuerySchema } from '@/lib/api/schemas';
import { allowPublicRead } from '@/lib/comments/rateLimit';
import { clientAddress } from '@/lib/http/clientAddress';
import { fetchStockQuotes } from '@/lib/market/stockQuotes';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  if (!marketQuoteQuerySchema.safeParse(params).success) {
    return NextResponse.json({ error: 'Invalid query' }, { status: 400 });
  }

  const caller = clientAddress(request.headers);
  if (!allowPublicRead(caller)) {
    return NextResponse.json(
      { error: 'Too many requests' },
      { status: 429, headers: { 'Retry-After': '60' } },
    );
  }

  try {
    const quotes = await fetchStockQuotes();

    return NextResponse.json(
      {
        quotes,
        updatedAt: new Date().toISOString(),
      },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120',
        },
      },
    );
  } catch (error) {
    console.error('Market quote API failed:', error);

    return NextResponse.json(
      { error: '股價讀取失敗' },
      { status: 500 }
    );
  }
}
