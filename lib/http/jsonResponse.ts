import { NextResponse } from 'next/server';

export function privateJson(
  body: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
) {
  return NextResponse.json(body, {
    status,
    headers: {
      'Cache-Control': 'private, no-store',
      ...extraHeaders,
    },
  });
}
