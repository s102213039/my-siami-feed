const WINDOW_MS = 60_000;
const LIMIT = 5;
const MAX_KEYS = 500;

const hits = new Map<string, number[]>();
const reads = new Map<string, number[]>();
const READ_LIMIT = 60;

export function allowCommentPost(key: string, now = Date.now()) {
  const recent = (hits.get(key) ?? []).filter((timestamp) => now - timestamp < WINDOW_MS);

  if (recent.length >= LIMIT) {
    hits.set(key, recent);
    return false;
  }

  recent.push(now);
  hits.set(key, recent);

  if (hits.size > MAX_KEYS) {
    const oldest = hits.keys().next().value;
    if (oldest) hits.delete(oldest);
  }

  return true;
}

export function allowPublicRead(key: string, now = Date.now()) {
  const recent = (reads.get(key) ?? []).filter((timestamp) => now - timestamp < WINDOW_MS);

  if (recent.length >= READ_LIMIT) {
    reads.set(key, recent);
    return false;
  }

  recent.push(now);
  reads.set(key, recent);
  return true;
}

export function resetCommentPostLimit() {
  hits.clear();
  reads.clear();
}
