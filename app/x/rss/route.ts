import { supabase } from '@/lib/supabase';
import { buildXRss } from '@/lib/x/rss.mjs';

export async function GET(request: Request) {
  const siteUrl = new URL(request.url).origin;
  const { data, error } = await supabase
    .from('x_posts')
    .select('id, text, url, created_at, kind')
    .eq('kind', 'post')
    .order('created_at', { ascending: false })
    .limit(50);

  const xml = buildXRss(error ? [] : data ?? [], { siteUrl });
  return new Response(xml, {
    status: error ? 503 : 200,
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
