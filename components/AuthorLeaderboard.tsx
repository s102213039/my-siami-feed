'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { getSupabase } from '@/lib/supabase';
import { rankAuthors } from '@/lib/x/authorRank.mjs';

type AuthorRank = {
  username: string;
  name: string | null;
  avatar: string | null;
  postCount: number;
  hotSum: number;
  likeSum: number;
};

const COLUMNS = 'id, author_username, author_name, author_avatar_url, hot_score, like_count, kind';

function formatNumber(value: number) {
  return value.toLocaleString('zh-Hant-TW', { maximumFractionDigits: 2 });
}

function safeImageUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

function AuthorAvatar({ name, url }: { name: string; url: string | null }) {
  const imageUrl = safeImageUrl(url);
  if (!imageUrl) {
    const initial = name.trim().slice(0, 1) || '?';
    return (
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#2b2420] text-sm font-semibold text-[#ffb199]">
        {initial}
      </span>
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageUrl}
      alt=""
      className="h-9 w-9 shrink-0 rounded-full object-cover"
    />
  );
}

function SkeletonRows() {
  return (
    <div className="overflow-hidden rounded-2xl border border-[#2a201c] bg-[#1b1715]" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((row) => (
        <div key={row} className="flex items-center gap-4 border-b border-[#2a201c] px-4 py-3 last:border-b-0">
          <div className="h-3 w-6 animate-pulse rounded bg-[#2b2420]" />
          <div className="h-9 w-9 animate-pulse rounded-full bg-[#2b2420]" />
          <div className="h-3 flex-1 animate-pulse rounded bg-[#2b2420]" />
          <div className="h-3 w-10 animate-pulse rounded bg-[#2b2420]" />
        </div>
      ))}
    </div>
  );
}

export default function AuthorLeaderboard() {
  const [authors, setAuthors] = useState<AuthorRank[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const supabase = getSupabase();
        const { data, error: queryError } = await supabase
          .from('x_posts')
          .select(COLUMNS)
          .eq('kind', 'post')
          .order('created_at', { ascending: false })
          .limit(500);

        if (!active) return;
        if (queryError) throw queryError;
        setAuthors(rankAuthors(data ?? []) as AuthorRank[]);
      } catch (caught) {
        if (!active) return;
        console.error('Error fetching author ranks:', caught);
        setAuthors([]);
        setError('暫時讀不到作者排行。');
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <main className="min-h-screen bg-[#080604] px-4 py-10 text-zinc-100 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-50">作者排行</h1>
          <Link
            href="/"
            className="text-sm font-medium text-[#ff7447] transition hover:text-[#ff8b63]"
          >
            回到即時 X
          </Link>
        </header>

        {loading ? (
          <SkeletonRows />
        ) : error ? (
          <p className="text-sm text-zinc-400">{error}</p>
        ) : authors.length === 0 ? (
          <p className="text-sm text-zinc-400">還沒有可排名的作者。</p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#2a201c] bg-[#1b1715]">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="text-xs text-zinc-500">
                <tr className="border-b border-[#2a201c]">
                  <th scope="col" className="px-4 py-3 font-medium">名次</th>
                  <th scope="col" className="px-4 py-3 font-medium">作者</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">貼文數</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">熱度合計</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">喜歡合計</th>
                </tr>
              </thead>
              <tbody>
                {authors.map((author, index) => {
                  const label = author.name || `@${author.username}`;
                  return (
                    <tr key={author.username.toLowerCase()} className="border-b border-[#2a201c] last:border-b-0">
                      <td className="px-4 py-3 tabular-nums text-[#ff7447]">{index + 1}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <AuthorAvatar name={label} url={author.avatar} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-zinc-50">{label}</p>
                            <p className="truncate text-xs text-zinc-500">@{author.username}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatNumber(author.postCount)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatNumber(author.hotSum)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatNumber(author.likeSum)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
