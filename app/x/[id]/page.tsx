import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { createServerSupabaseClient } from '@/lib/supabase-server';
import { safeHttpUrl } from '@/lib/url/safeHttpUrl';

const COLUMNS = 'id, author_username, author_name, text, url, created_at, like_count, repost_count, reply_count';

type XPostRow = {
  id: string;
  author_username: string | null;
  author_name: string | null;
  text: string | null;
  url: string | null;
  created_at: string | null;
  like_count: number | null;
  repost_count: number | null;
  reply_count: number | null;
};

async function loadPost(id: string) {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase.from('x_posts').select(COLUMNS).eq('id', id).maybeSingle();
  if (error || !data) return null;
  return data as XPostRow;
}

function headline(text: string | null) {
  const flat = String(text ?? '').replace(/\s+/g, ' ').trim();
  return (flat || '即時 X').slice(0, 80);
}

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const post = await loadPost(decodeURIComponent(id));
  const title = post ? headline(post.text) : '找不到貼文';
  const description = post ? String(post.text ?? '').slice(0, 160) : '這則貼文不在即時 X。';
  return {
    title: `${title} | Siami Feed`,
    description,
    openGraph: {
      title,
      description,
      images: [{ url: `/og/post?title=${encodeURIComponent(title)}`, width: 1200, height: 630 }],
    },
  };
}

export default async function XPostPage({ params }: PageProps) {
  const { id } = await params;
  const post = await loadPost(decodeURIComponent(id));
  if (!post) notFound();

  const name = post.author_name || post.author_username || '未知作者';
  const createdAt = post.created_at ? new Date(post.created_at) : null;
  const when = createdAt && !Number.isNaN(createdAt.getTime())
    ? createdAt.toLocaleString('zh-Hant-TW')
    : '';
  const originalUrl = safeHttpUrl(post.url);

  return (
    <main className="min-h-screen bg-[#080604] px-4 py-10 text-zinc-100">
      <article className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm font-medium text-[#ff7447]">
          回到即時 X
        </Link>
        <h1 className="mt-6 text-2xl font-bold text-zinc-50">{name}</h1>
        {post.author_username && <p className="mt-1 text-sm text-zinc-500">@{post.author_username}</p>}
        {when && <p className="mt-1 text-xs text-zinc-500">{when}</p>}
        <p className="mt-6 whitespace-pre-wrap text-base leading-7 text-zinc-100">{post.text}</p>
        <p className="mt-6 text-sm text-zinc-400">
          喜歡 {post.like_count ?? 0} · 轉貼 {post.repost_count ?? 0} · 回覆 {post.reply_count ?? 0}
        </p>
        {originalUrl && (
          <a href={originalUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm font-medium text-[#ff7447]">
            原文
          </a>
        )}
      </article>
    </main>
  );
}
