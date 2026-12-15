import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const raw = process.env.NEXT_PUBLIC_SITE_URL;
  if (!raw) return [];

  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return [];

    return [{
      url: url.origin,
      changeFrequency: 'daily',
      priority: 1,
    }];
  } catch {
    return [];
  }
}
