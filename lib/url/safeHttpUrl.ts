export function safeHttpUrl(value: string | undefined | null) {
  if (!value) return undefined;

  try {
    const url = new URL(value);
    if (url.protocol === 'https:' || url.protocol === 'http:') {
      return url.toString();
    }
  } catch {
    return undefined;
  }

  return undefined;
}
