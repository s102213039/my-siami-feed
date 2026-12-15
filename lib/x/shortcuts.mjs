const ACTIONS = {
  j: 'next',
  k: 'prev',
  o: 'open',
  s: 'save',
  '?': 'help',
};

export function isTypingTarget(target) {
  if (!target || typeof target !== 'object') return false;
  const tag = String(target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  return Boolean(target.isContentEditable);
}

export function feedShortcut(key, { typing = false } = {}) {
  if (typing) return null;
  return ACTIONS[key] ?? null;
}
