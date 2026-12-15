import { NextResponse } from 'next/server';
import { fetchStockQuotes } from '@/lib/market/stockQuotes';

export const dynamic = 'force-dynamic';

export async function GET() {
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
