import { NextResponse } from 'next/server';
import { marketQuoteQuerySchema } from '@/lib/api/schemas';
import { apiError } from '@/lib/http/jsonResponse';
import { PUBLIC_READ_LIMIT } from '@/lib/comments/rateLimit';
import { allowRateLimit } from '@/lib/comments/sharedRateLimit';
import { clientAddress } from '@/lib/http/clientAddress';
import { fetchStockQuotes } from '@/lib/market/stockQuotes';

// Same payload for every caller. The handler still runs for rate limits;
// a CDN that honors s-maxage can skip it for 60 seconds.
export const revalidate = 60;

export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  if (!marketQuoteQuerySchema.safeParse(params).success) {
    return apiError('GET /api/market-quotes', 'VALIDATION', 'Invalid query', 400);
  }

  const caller = clientAddress(request.headers);
  if (!await allowRateLimit({ bucket: 'quote', key: caller, limit: PUBLIC_READ_LIMIT })) {
    return apiError('GET /api/market-quotes', 'RATE_LIMITED', 'Too many requests', 429, {
      headers: { 'Retry-After': '60' },
    });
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
    return apiError('GET /api/market-quotes', 'QUOTE_FAILED', '股價讀取失敗', 500, {
      detail: error,
    });
  }
}
