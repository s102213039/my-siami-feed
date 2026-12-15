function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

export function rssTopic(search = '') {
  const topic = new URLSearchParams(String(search).replace(/^\?/, '')).get('topic') ?? '';
  return topic === 'ai-latest' || topic === 'ai-trending' ? topic : null;
}

function itemTitle(text) {
  const flat = String(text ?? '').replace(/\s+/g, ' ').trim();
  if (!flat) return '即時 X';
  return flat.length > 80 ? `${flat.slice(0, 80)}...` : flat;
}

export function buildXRss(posts, { siteUrl = 'https://my-siami-feed.vercel.app' } = {}) {
  const items = (Array.isArray(posts) ? posts : []).slice(0, 50).map((post) => {
    const link = post?.url || `${siteUrl}/`;
    const when = post?.created_at ? new Date(post.created_at) : new Date();
    const pubDate = Number.isNaN(when.getTime()) ? new Date().toUTCString() : when.toUTCString();
    return [
      '<item>',
      `<title>${escapeXml(itemTitle(post?.text))}</title>`,
      `<link>${escapeXml(link)}</link>`,
      `<guid isPermaLink="false">${escapeXml(post?.id)}</guid>`,
      `<pubDate>${escapeXml(pubDate)}</pubDate>`,
      `<description>${escapeXml(post?.text)}</description>`,
      '</item>',
    ].join('');
  });

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    '<channel>',
    '<title>Siami Feed 即時 X</title>',
    `<link>${escapeXml(siteUrl)}</link>`,
    '<description>最新 50 則即時 X 貼文</description>',
    items.join(''),
    '</channel>',
    '</rss>',
  ].join('');
}
