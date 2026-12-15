import { NextResponse } from 'next/server';
import { createEmptyDigestSummary } from '@/lib/x-ai-digest/aggregate.mjs';
import { loadXAiDigest } from '@/lib/x-ai-digest/loadDigest';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const result = await loadXAiDigest({
      window: searchParams.get('window'),
      date: searchParams.get('date'),
      topic: searchParams.get('topic'),
      limit: searchParams.get('limit'),
    });

    return NextResponse.json(result, {
      status: result.httpStatus,
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        status: 'error',
        httpStatus: 502,
        window: null,
        topics: [],
        availableTopics: [],
        summary: createEmptyDigestSummary(),
        error: {
          code: 'FETCH_FAILED',
          message: '讀取 X 上 AI 討論重點時發生非預期錯誤，請稍後再試。',
        },
        generatedAt: new Date().toISOString(),
      },
      {
        status: 502,
        headers: {
          'Cache-Control': 'no-store',
        },
      },
    );
  }
}
