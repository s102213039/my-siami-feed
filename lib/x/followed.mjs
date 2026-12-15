export const FOLLOW_STORAGE_KEY = 'siami-x-followed-authors';

export function normalizeUsername(value) {
  return String(value ?? '').trim().replace(/^@/, '');
}

export function parseFollowed(raw) {
  try {
    const value = JSON.parse(String(raw ?? ''));
    if (!Array.isArray(value)) return [];
    const names = [];
    for (const item of value.map(normalizeUsername).filter(Boolean)) {
      if (names.some((existing) => existing.toLowerCase() === item.toLowerCase())) continue;
      names.push(item);
    }
    return names;
  } catch {
    return [];
  }
}

export function toggleFollowed(list, username) {
  const name = normalizeUsername(username);
  if (!name) return [...list];
  const exists = list.some((item) => item.toLowerCase() === name.toLowerCase());
  if (exists) return list.filter((item) => item.toLowerCase() !== name.toLowerCase());
  return [...list, name];
}

export function isFollowed(list, username) {
  const name = normalizeUsername(username).toLowerCase();
  if (!name) return false;
  return list.some((item) => item.toLowerCase() === name);
}
