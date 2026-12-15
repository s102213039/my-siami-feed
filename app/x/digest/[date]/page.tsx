import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import { taipeiDayRange } from '@/lib/x/digestDate.mjs';

const COLUMNS = 'id, author_username, author_name, text, created_at, hot_score';

type DigestRow = {
  id: string;
  author_username: string | null;
  author_name: string | null;
  text: string | null;
  created_at: string | null;
  hot_score: number | null;
};

type PageProps = { params: Promise<{ date: string }> };

async function loadDay(date: string) {
  const range = taipeiDayRange(date);
  if (!range) return { range: null, posts: [] as DigestRow[], error: false };
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase
    .from('x_posts')
    .select(COLUMNS)
    .eq('kind', 'post')
    .gte('created_at', range.start)
    .lt('created_at', range.end)
    .order('hot_score', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false })
    .limit(20);
  return { range, posts: (data ?? []) as DigestRow[], error: Boolean(error) };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { date } = await params;
  const day = decodeURIComponent(date);
  if (!taipeiDayRange(day)) return { title: '找不到摘要 | Siami Feed' };
  return {
    title: `${day} 每日摘要 | Siami Feed`,
    description: `台北時間 ${day} 熱度前 20 則即時 X`,
  };
}

export default async function DigestPage({ params }: PageProps) {
  const { date } = await params;
  const day = decodeURIComponent(date);
  const { range, posts, error } = await loadDay(day);
  if (!range) notFound();

  return (
    <main className="min-h-screen bg-[#080604] px-4 py-10 text-zinc-100">
      <article className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm font-medium text-[#ff7447]">回到即時 X</Link>
        <h1 className="mt-6 text-2xl font-bold text-zinc-50">{day} 每日摘要</h1>
        <p className="mt-2 text-sm text-zinc-500">台北時間這一天，依熱度取前 20 則。</p>
        {error ? (
          <p className="mt-8 text-sm text-zinc-400">暫時讀不到這一天的摘要。</p>
        ) : posts.length === 0 ? (
          <p className="mt-8 text-sm text-zinc-400">這一天還沒有貼文。</p>
        ) : (
          <ol className="mt-8 space-y-4">
            {posts.map((post, index) => {
              const name = post.author_name || post.author_username || '未知作者';
              return (
                <li key={post.id} className="rounded-2xl border border-[#2a201c] bg-[#1b1715] p-4">
                  <p className="text-xs text-zinc-500">{index + 1}. {name}</p>
                  <Link href={`/x/${encodeURIComponent(post.id)}`} className="mt-2 block text-sm leading-6 text-zinc-100">
                    {post.text || '沒有內文'}
                  </Link>
                </li>
              );
            })}
          </ol>
        )}
      </article>
    </main>
  );
}
