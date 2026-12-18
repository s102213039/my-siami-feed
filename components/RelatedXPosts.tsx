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

  if (keywords.length === 0 || posts.length === 0) return null;

  return (
    <section
      className="mt-2.5 rounded-r-lg border-l-2 border-accent/60 bg-elevated/45 py-2 pl-3.5 pr-3"
      aria-label="相關 X 討論"
    >
      <h4 className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-accent">
        相關 X 討論（{posts.length}）
      </h4>
      <ul className="space-y-1.5">
        {posts.map((post) => {
          const href = httpUrl(post.url);
          const who = post.author_name || (post.author_username ? `@${post.author_username}` : '未知作者');
          return (
            <li key={post.id} className="border-t border-line/40 pt-1.5 first:border-t-0 first:pt-0">
              <p className="text-[11px] text-muted">{who}</p>
              {href ? (
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="line-clamp-2 rounded break-words text-xs text-ink transition hover:text-accent hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  {post.text}
                </a>
              ) : (
                <p className="line-clamp-2 break-words text-xs text-ink">{post.text}</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
