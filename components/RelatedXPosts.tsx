'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { pickRelatedPosts, relatedOrFilter, titleKeywords } from '@/lib/x/relatedPosts.mjs';

type RelatedPost = {
  id: string;
  text: string;
  url: string | null;
  author_name: string | null;
  author_username: string | null;
  created_at: string | null;
  kind?: string | null;
};

function httpUrl(value: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return null;
    return url.toString();
  } catch {
    return null;
  }
}

export default function RelatedXPosts({ title }: { title: string }) {
  const keywords = useMemo(() => titleKeywords(title), [title]);
  const [posts, setPosts] = useState<RelatedPost[]>([]);

  useEffect(() => {
    let cancelled = false;
    if (keywords.length === 0) {
      const timer = window.setTimeout(() => {
        if (!cancelled) setPosts([]);
      }, 0);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }
    const filter = relatedOrFilter(keywords);
    const timer = window.setTimeout(() => {
      void (async () => {
        try {
          const { getSupabase } = await import('@/lib/supabase');
          const supabase = getSupabase();
          const { data } = await supabase
            .from('x_posts')
            .select('id, text, url, created_at, author_name, author_username, kind')
            .eq('kind', 'post')
            .or(filter)
            .order('created_at', { ascending: false })
            .limit(30);
          if (!cancelled) {
            setPosts(pickRelatedPosts(Array.isArray(data) ? data : [], title, 5) as RelatedPost[]);
          }
        } catch {
          // 忽略靜態預覽或離線情境的載入失敗
        }
      })();
    }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [keywords, title]);

  if (keywords.length === 0) return null;

  return (
    <section className="mb-4" aria-label="相關 X 討論">
      <h4 className="mb-2 text-sm font-semibold text-ink">相關 X 討論</h4>
      {posts.length === 0 ? (
        <p className="text-sm text-muted">目前沒有對得上的 X 討論。</p>
      ) : (
        <ul className="space-y-2">
          {posts.map((post) => {
            const href = httpUrl(post.url);
            const who = post.author_name || (post.author_username ? `@${post.author_username}` : '未知作者');
            return (
              <li key={post.id} className="rounded-xl bg-elevated px-3 py-2">
                <p className="text-xs text-muted">{who}</p>
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="rounded break-words text-sm text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                    {post.text}
                  </a>
                ) : (
                  <p className="break-words text-sm text-ink">{post.text}</p>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
