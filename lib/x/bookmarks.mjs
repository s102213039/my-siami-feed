export const BOOKMARK_STORAGE_KEY = 'siami-x-bookmarks';

export function parseBookmarks(raw) {
  try {
    const value = JSON.parse(String(raw ?? ''));
    if (!Array.isArray(value)) return [];
    const ids = [];
    for (const item of value) {
      const id = String(item ?? '').trim();
      if (!id || ids.includes(id)) continue;
      ids.push(id);
    }
    return ids;
  } catch {
    return [];
  }
}

export function toggleBookmark(list, id) {
  const key = String(id ?? '').trim();
  if (!key) return [...list];
  if (list.includes(key)) return list.filter((item) => item !== key);
  return [...list, key];
}

export function isBookmarked(list, id) {
  const key = String(id ?? '').trim();
  if (!key) return false;
  return list.includes(key);
}
