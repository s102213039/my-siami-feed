const TOPICS = new Set(['ai-latest', 'ai-trending']);

export function readShareQuery(search = '') {
  const params = new URLSearchParams(String(search).replace(/^\?/, ''));
  const topic = params.get('topic') ?? '';
  return {
    topic: TOPICS.has(topic) ? topic : 'all',
    query: (params.get('q') ?? '').slice(0, 200),
  };
}

export function writeShareQuery(search = '', { topic = 'all', query = '' } = {}) {
  const params = new URLSearchParams(String(search).replace(/^\?/, ''));
  if (!topic || topic === 'all') params.delete('topic');
  else params.set('topic', topic);

  const trimmed = String(query).trim().slice(0, 200);
  if (!trimmed) params.delete('q');
  else params.set('q', trimmed);

  const qs = params.toString();
  return qs ? `?${qs}` : '';
}
