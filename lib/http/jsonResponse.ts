import { NextResponse } from 'next/server';

export function logApi(entry: {
  level: 'error' | 'warn';
  route: string;
  code: string;
  status: number;
  detail?: unknown;
}) {
  const detail = entry.detail instanceof Error ? entry.detail.message : entry.detail;
  const line = JSON.stringify({
    time: new Date().toISOString(),
    level: entry.level,
    route: entry.route,
    code: entry.code,
    status: entry.status,
    ...(detail === undefined ? {} : { detail }),
  });

  if (entry.level === 'error') console.error(line);
  else console.warn(line);
}

export function apiError(
  route: string,
  code: string,
  message: string,
  status: number,
  options?: { headers?: Record<string, string>; detail?: unknown },
) {
  logApi({
    level: status >= 500 ? 'error' : 'warn',
    route,
    code,
    status,
    detail: options?.detail,
  });

  return privateJson(
    { error: { code, message } },
    status,
    options?.headers,
  );
}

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
