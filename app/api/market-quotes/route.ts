import { NextResponse } from 'next/server';
import { marketQuoteQuerySchema } from '@/lib/api/schemas';
import { apiError } from '@/lib/http/jsonResponse';
import { PUBLIC_READ_LIMIT } from '@/lib/comments/rateLimit';
import { allowRateLimit } from '@/lib/comments/sharedRateLimit';
import { clientAddress } from '@/lib/http/clientAddress';
import { fetchStockQuotes } from '@/lib/market/stockQuotes';

// Always execute dynamically on the server; freshness is controlled by
// fetchStockQuotes and Cache-Control headers.
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = marketQuoteQuerySchema.safeParse(params);
  if (!parsed.success) {
    return apiError('GET /api/market-quotes', 'VALIDATION', 'Invalid query', 400);
  }

  const caller = clientAddress(request.headers);
  if (!await allowRateLimit({ bucket: 'quote', key: caller, limit: PUBLIC_READ_LIMIT })) {
    return apiError('GET /api/market-quotes', 'RATE_LIMITED', 'Too many requests', 429, {
      headers: { 'Retry-After': '60' },
    });
  }

  const force = parsed.data.refresh === '1';

  try {
    const quotes = await fetchStockQuotes(Date.now(), { force });

    return NextResponse.json(
      {
        quotes,
        updatedAt: new Date().toISOString(),
      },
      {
        headers: {
          'Cache-Control': force
            ? 'no-store'
            : 'public, max-age=0, s-maxage=15, stale-while-revalidate=15',
        },
      },
    );
  } catch (error) {
    return apiError('GET /api/market-quotes', 'QUOTE_FAILED', '股價讀取失敗', 500, {
      detail: error,
    });
  }
}
