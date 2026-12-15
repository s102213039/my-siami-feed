export const MUTE_STORAGE_KEY = 'siami-x-mutes';
export const MUTE_EVENT = 'siami-x-mutes';

const LIMIT = 50;

function cleanList(value) {
  if (!Array.isArray(value)) return [];
  const items = [];
  for (const item of value) {
    const text = String(item ?? '').trim().replace(/^@/, '');
    if (!text || items.some((existing) => existing.toLowerCase() === text.toLowerCase())) continue;
    items.push(text);
    if (items.length >= LIMIT) break;
  }
  return items;
}

export function emptyMutes() {
  return { authors: [], keywords: [] };
}

export function parseMutes(raw) {
  try {
    const value = typeof raw === 'string' ? JSON.parse(raw || '{}') : raw;
    return {
      authors: cleanList(value?.authors),
      keywords: cleanList(value?.keywords),
    };
  } catch {
    return emptyMutes();
  }
}

export function addMute(mutes, kind, value) {
  const current = parseMutes(mutes);
  if (kind !== 'authors' && kind !== 'keywords') return current;
  return { ...current, [kind]: cleanList([...current[kind], value]) };
}

export function removeMute(mutes, kind, value) {
  const current = parseMutes(mutes);
  const text = String(value ?? '').trim().replace(/^@/, '').toLowerCase();
  if (kind !== 'authors' && kind !== 'keywords') return current;
  return {
    ...current,
    [kind]: current[kind].filter((item) => item.toLowerCase() !== text),
  };
}

export function isMuted(mutes, post) {
  const rules = parseMutes(mutes);
  const username = String(post?.author_username ?? '').trim().toLowerCase();
  const name = String(post?.author_name ?? '').trim().toLowerCase();
  if (rules.authors.some((author) => {
    const key = author.toLowerCase();
    return key === username || key === name;
  })) return true;
  const text = String(post?.text ?? '').toLowerCase();
  return rules.keywords.some((keyword) => text.includes(keyword.toLowerCase()));
}
