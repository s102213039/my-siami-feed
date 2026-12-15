function filterLines(filters) {
  const topic = !filters?.topic || filters.topic === 'all' ? '全部' : filters.topic;
  const rangeLabel = { all: '全部時間', '24h': '24 小時', '7d': '7 天' }[filters?.range] ?? filters?.range ?? '全部時間';
  return [
    `- 主題：${topic}`,
    `- 時間：${rangeLabel}`,
    `- 關鍵字：${String(filters?.query ?? '').trim() || '無'}`,
    `- 只看追蹤：${filters?.followedOnly ? '是' : '否'}`,
  ];
}

export function postsToMarkdown(posts, filters = {}) {
  const blocks = posts.map((post) => {
    const name = post.author_name || '未知作者';
    const user = post.author_username ? ` (@${post.author_username})` : '';
    const when = post.created_at ? `\n\n${post.created_at}` : '';
    const link = post.url ? `\n\n[原文](${post.url})` : '';
    return `## ${name}${user}${when}\n\n${post.text ?? ''}${link}`;
  });

  return ['# 即時 X', '', ...filterLines(filters), '', blocks.join('\n\n'), ''].join('\n');
}
