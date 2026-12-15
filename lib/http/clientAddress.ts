function firstAddress(value: string | null) {
  const address = value?.split(',')[0]?.trim();
  return address || undefined;
}

function lastAddress(value: string | null) {
  const parts = value?.split(',').map((part) => part.trim()).filter(Boolean) ?? [];
  return parts[parts.length - 1];
}

export function clientAddress(headers: Pick<Headers, 'get'>) {
  return firstAddress(headers.get('x-vercel-forwarded-for'))
    || firstAddress(headers.get('x-real-ip'))
    || lastAddress(headers.get('x-forwarded-for'))
    || 'unknown';
}
