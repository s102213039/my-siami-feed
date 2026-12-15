import { createServerSupabaseClient } from '@/lib/supabase-server';
import { buildXRss, rssTopic } from '@/lib/x/rss.mjs';

export async function GET(request: Request) {
  const supabase = createServerSupabaseClient();
  const url = new URL(request.url);
  const topic = rssTopic(url.search);
  let query = supabase.from('x_posts').select('id, text, url, created_at, kind').eq('kind', 'post');
  if (topic) query = query.eq('topic', topic);
  const { data, error } = await query.order('created_at', { ascending: false }).limit(50);
  const siteUrl = url.origin;

  const xml = buildXRss(error ? [] : data ?? [], { siteUrl });
  return new Response(xml, {
    status: error ? 503 : 200,
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
}
